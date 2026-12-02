import seed from '@fixtures/fictional/seed.json';
import { billingWindow, prorate, type CloseDay } from '@domain/billing';
import {
  canReturn,
  canShip,
  statusAfterInspectComplete,
  statusAfterReturn,
  statusAfterShip,
} from '@domain/loan';
import { STANDARD_CONTENTS, alignCatalog, normalizeObservationIds } from '@domain/contents';
import type {
  BillingRule,
  Branch,
  Company,
  Device,
  DraftPlaylist,
  InvoiceLineDraft,
  Loan,
  Project,
} from '@domain/types';
import type { DashboardStats, DataPort } from './types';

const STORAGE_KEY = 'acv2.phase01.mock.v2';

interface Store {
  companies: Company[];
  branches: Branch[];
  projects: Project[];
  devices: Device[];
  loans: Loan[];
  billingRules: BillingRule[];
  drafts: Record<string, DraftPlaylist>;
}

function nextCode(prefix: string, codes: string[]): string {
  let max = 9000;
  for (const code of codes) {
    const n = Number(code.slice(prefix.length + 1));
    if (Number.isInteger(n) && n > max) max = n;
  }
  return `${prefix}-${max + 1}`;
}

function newToken(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function asCloseDay(value: BillingRule['closeDay']): CloseDay {
  return value == null ? 'eom' : value;
}

function todayYmd(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function draftKey(projectId: string, deviceId: string): string {
  return `${projectId}::${deviceId}`;
}

function defaultDraft(projectId: string, deviceId: string): DraftPlaylist {
  return {
    projectId,
    deviceId,
    revision: 1,
    publishedRevision: null,
    items: STANDARD_CONTENTS.map((item) => ({ ...item })),
    observationIds: normalizeObservationIds(undefined),
    folders: [
      { id: 'f_normal', name: '通常配信', parentId: null, color: '#3d7ee0', itemIds: ['clock', 'observation', 'wbgt', 'forecast'] },
      { id: 'f_tue', name: '火曜日専用', parentId: null, color: '#c9893a', itemIds: ['wbgt', 'clock'] },
      { id: 'f_holiday', name: '休日配信', parentId: null, color: '#2f9e6b', itemIds: ['clock', 'forecast'] },
      { id: 'f_safety', name: '安全大会', parentId: null, color: '#e0b15a', itemIds: ['safety-first'] },
      { id: 'f_night', name: '夜間の配信', parentId: null, color: '#6e7c99', itemIds: ['clock'] },
      { id: 'f_morning', name: '朝の配信', parentId: null, color: '#3d8ebf', itemIds: ['wbgt', 'clock'] },
      { id: 'f_am', name: '午前の配信', parentId: null, color: '#2f8f78', itemIds: ['observation', 'forecast'] },
      { id: 'f_lunch', name: '昼休憩', parentId: null, color: '#c4a15a', itemIds: ['clock'] },
      { id: 'f_pm', name: '午後の配信', parentId: null, color: '#2f8f78', itemIds: ['observation', 'wbgt'] },
      { id: 'f_evening', name: '夕方の配信', parentId: null, color: '#c47b4a', itemIds: ['forecast', 'clock'] },
    ],
    schedule: [
      { id: 'w1', folderId: 'f_normal', priority: 4, kind: 'weekday', weekdays: [1], startHm: '07:00', endHm: '18:00', layer: 'week' },
      { id: 'w2', folderId: 'f_tue', priority: 4, kind: 'weekday', weekdays: [2], startHm: '07:00', endHm: '18:00', layer: 'week' },
      { id: 'w3', folderId: 'f_normal', priority: 4, kind: 'weekday', weekdays: [3], startHm: '07:00', endHm: '18:00', layer: 'week' },
      { id: 'w4', folderId: 'f_normal', priority: 4, kind: 'weekday', weekdays: [4], startHm: '07:00', endHm: '18:00', layer: 'week' },
      { id: 'w5', folderId: 'f_normal', priority: 4, kind: 'weekday', weekdays: [5], startHm: '07:00', endHm: '18:00', layer: 'week' },
      { id: 'w6', folderId: 'f_holiday', priority: 4, kind: 'weekday', weekdays: [6], startHm: '07:00', endHm: '18:00', layer: 'week' },
      { id: 'w0', folderId: 'f_holiday', priority: 4, kind: 'weekday', weekdays: [0], startHm: '07:00', endHm: '18:00', layer: 'week' },
      { id: 't1', folderId: 'f_night', priority: 4, kind: 'weekday', weekdays: [2], startHm: '00:00', endHm: '06:00', layer: 'day' },
      { id: 't2', folderId: 'f_morning', priority: 4, kind: 'weekday', weekdays: [2], startHm: '06:00', endHm: '08:00', layer: 'day' },
      { id: 't3', folderId: 'f_am', priority: 4, kind: 'weekday', weekdays: [2], startHm: '08:00', endHm: '12:00', layer: 'day' },
      { id: 't4', folderId: 'f_lunch', priority: 4, kind: 'weekday', weekdays: [2], startHm: '12:00', endHm: '13:00', layer: 'day' },
      { id: 't5', folderId: 'f_pm', priority: 4, kind: 'weekday', weekdays: [2], startHm: '13:00', endHm: '17:00', layer: 'day' },
      { id: 't6', folderId: 'f_evening', priority: 4, kind: 'weekday', weekdays: [2], startHm: '17:00', endHm: '18:00', layer: 'day' },
      { id: 't7', folderId: 'f_night', priority: 4, kind: 'weekday', weekdays: [2], startHm: '18:00', endHm: '24:00', layer: 'day' },
    ],
  };
}

function loadStore(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const stored = JSON.parse(raw) as Store;
      for (const rule of stored.billingRules) {
        if (rule.closeDay == null && rule.id === 'bill_rule_demo_01') rule.closeDay = 20;
      }
      const sample = (seed.billingRules as BillingRule[]).find((rule) => rule.id === 'bill_rule_demo_02');
      if (sample && !stored.billingRules.some((rule) => rule.id === sample.id)) {
        stored.billingRules.push(sample);
      }
      return stored;
    }
  } catch {
    /* ignore */
  }
  const base: Store = {
    companies: seed.companies as Company[],
    branches: seed.branches as Branch[],
    projects: seed.projects as Project[],
    devices: seed.devices as Device[],
    loans: seed.loans as Loan[],
    billingRules: seed.billingRules as BillingRule[],
    drafts: {},
  };
  return base;
}

function saveStore(store: Store): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function createMockAdapter(): DataPort {
  return {
    mode: 'mock',

    async listCompanies() {
      return loadStore().companies;
    },
    async listBranches() {
      return loadStore().branches;
    },
    async listProjects() {
      return loadStore().projects;
    },
    async listDevices() {
      return loadStore().devices;
    },
    async listLoans() {
      return loadStore().loans;
    },
    async listBillingRules() {
      return loadStore().billingRules;
    },

    async createCompany(name) {
      const s = loadStore();
      const company: Company = {
        id: `co_${Date.now()}`,
        code: nextCode('CL', s.companies.map((c) => c.code)),
        name: name.trim(),
      };
      s.companies.push(company);
      saveStore(s);
      return company;
    },

    async createBranch(companyId, name) {
      const s = loadStore();
      const branch: Branch = {
        id: `br_${Date.now()}`,
        code: nextCode('BR', s.branches.map((b) => b.code)),
        companyId,
        name: name.trim(),
      };
      s.branches.push(branch);
      saveStore(s);
      return branch;
    },

    async createProject(input) {
      const s = loadStore();
      const project: Project = {
        id: `pj_${Date.now()}`,
        code: nextCode('PJ', s.projects.map((p) => p.code)),
        companyId: input.companyId,
        branchId: input.branchId,
        name: input.name.trim(),
        siteName: input.siteName.trim(),
        address: input.siteName.trim(),
        regionLabel: '',
        lifecycle: 'draft',
        manageTokenHint: newToken(),
      };
      s.projects.push(project);
      saveStore(s);
      return project;
    },

    async duplicateProject(projectId) {
      const s = loadStore();
      const source = s.projects.find((p) => p.id === projectId);
      if (!source) throw new Error('案件が見つかりません');
      const project: Project = {
        ...source,
        id: `pj_${Date.now()}`,
        code: nextCode('PJ', s.projects.map((p) => p.code)),
        name: `${source.name}（複製）`,
        lifecycle: 'draft',
        manageTokenHint: newToken(),
      };
      s.projects.push(project);
      saveStore(s);
      return project;
    },

    async endProject(projectId) {
      const s = loadStore();
      const project = s.projects.find((p) => p.id === projectId);
      if (!project) return { ok: false, message: '案件が見つかりません' };
      const active = s.loans.some((l) => l.projectId === project.id && l.active);
      if (active) {
        return { ok: false, message: '貸出中の機器があるため、顧客URLは維持したまま終了できません' };
      }
      project.lifecycle = 'ended';
      project.manageTokenHint = '';
      saveStore(s);
      return { ok: true, message: `${project.code} を終了し、顧客URLを失効しました` };
    },

    async getDashboard(): Promise<DashboardStats> {
      const s = loadStore();
      const ym = todayYmd().slice(0, 7);
      return {
        inStock: s.devices.filter((d) => d.status === 'in_stock').length,
        onLoan: s.devices.filter((d) => d.status === 'on_loan').length,
        unavailable: s.devices.filter((d) => d.status === 'unavailable').length,
        shipThisMonth: s.loans.filter((l) => l.shippedAt?.startsWith(ym)).length,
        returnThisMonth: s.loans.filter((l) => l.returnedAt?.startsWith(ym)).length,
        unbilledLoans: s.loans.filter((l) => l.shippedAt && !l.returnedAt).length,
      };
    },

    async shipDevice(deviceId, projectId, shippedAt) {
      const s = loadStore();
      const device = s.devices.find((d) => d.id === deviceId);
      if (!device) return { ok: false, message: '機器が見つかりません' };
      const active = s.loans.filter((l) => l.active);
      if (!canShip(device, active)) {
        return { ok: false, message: '発送不可（在庫以外、または有効貸出あり）' };
      }
      const loan: Loan = {
        id: `loan_${Date.now()}`,
        projectId,
        deviceId,
        shippedAt,
        useStartAt: null,
        returnDueAt: null,
        returnedAt: null,
        billingStartAt: shippedAt,
        billingEndAt: null,
        active: true,
      };
      device.status = statusAfterShip();
      s.loans.push(loan);
      saveStore(s);
      return { ok: true, message: `発送登録: ${device.code} → 貸出中（履歴追加）` };
    },

    async returnDevice(loanId, returnedAt) {
      const s = loadStore();
      const loan = s.loans.find((l) => l.id === loanId);
      if (!loan) return { ok: false, message: '貸出が見つかりません' };
      if (!canReturn(loan)) return { ok: false, message: '返却できない状態です' };
      loan.returnedAt = returnedAt;
      loan.billingEndAt = returnedAt;
      loan.active = false;
      const device = s.devices.find((d) => d.id === loan.deviceId);
      if (device) device.status = statusAfterReturn();
      saveStore(s);
      return {
        ok: true,
        message: '返却登録完了。点検・旧素材消去確認まで貸出不可です（模擬）',
      };
    },

    async markInspected(deviceId) {
      const s = loadStore();
      const device = s.devices.find((d) => d.id === deviceId);
      if (!device) return { ok: false, message: '機器が見つかりません' };
      if (device.status !== 'unavailable') {
        return { ok: false, message: '貸出不可状態の機器のみ在庫へ戻せます' };
      }
      device.status = statusAfterInspectComplete();
      saveStore(s);
      return { ok: true, message: `${device.code} を在庫に戻しました（模擬）` };
    },

    async previewInvoiceLines(year, month) {
      const s = loadStore();
      const lines: InvoiceLineDraft[] = [];

      for (const loan of s.loans) {
        if (!loan.shippedAt) continue;
        const project = s.projects.find((p) => p.id === loan.projectId);
        const device = s.devices.find((d) => d.id === loan.deviceId);
        if (!project || !device) continue;
        const rule = s.billingRules.find((r) => r.companyId === project.companyId);
        const window = billingWindow(year, month, asCloseDay(rule?.closeDay));
        const lastDay = new Date(year, month, 0).getDate();
        const start = loan.billingStartAt || loan.shippedAt;
        const end = loan.billingEndAt || window.end;
        const clipStart = start > window.start ? start : window.start;
        const clipEnd = end < window.end ? end : window.end;
        if (clipStart > clipEnd) continue;

        if (!rule || !rule.confirmed) {
          lines.push({
            loanId: loan.id,
            projectId: project.id,
            deviceId: device.id,
            companyId: project.companyId,
            periodStart: clipStart,
            periodEnd: clipEnd,
            days: 0,
            unitYen: rule?.monthlyYen ?? 0,
            amountYen: 0,
            provisional: true,
            blockReason: rule
              ? '契約条件未確定のため確定禁止（仮表示）'
              : 'BillingRule未設定のため確定禁止',
          });
          if (rule) {
            const calc = prorate({
              monthlyYen: rule.monthlyYen,
              periodStart: clipStart,
              periodEnd: clipEnd,
              monthDayCount: lastDay,
              dayCountMode: rule.dayCountMode,
              fixedDays: rule.fixedDays,
              includeStart: rule.includeStart,
              includeEnd: rule.includeEnd,
            });
            const last = lines[lines.length - 1];
            last.days = calc.days;
            last.amountYen = calc.amountYen;
          }
          continue;
        }

        const calc = prorate({
          monthlyYen: rule.monthlyYen,
          periodStart: clipStart,
          periodEnd: clipEnd,
          monthDayCount: lastDay,
          dayCountMode: rule.dayCountMode,
          fixedDays: rule.fixedDays,
          includeStart: rule.includeStart,
          includeEnd: rule.includeEnd,
        });
        lines.push({
          loanId: loan.id,
          projectId: project.id,
          deviceId: device.id,
          companyId: project.companyId,
          periodStart: clipStart,
          periodEnd: clipEnd,
          days: calc.days,
          unitYen: rule.monthlyYen,
          amountYen: calc.amountYen,
          provisional: false,
        });
      }
      return lines;
    },

    async confirmInvoices() {
      return {
        ok: false,
        message:
          '正式契約条件が未確定のため請求確定は禁止されています（仕様 BILL-02）。PHASE01では確定しません。',
      };
    },

    async getDraft(projectId, deviceId) {
      const s = loadStore();
      const key = draftKey(projectId, deviceId);
      if (!s.drafts[key]) {
        s.drafts[key] = defaultDraft(projectId, deviceId);
        saveStore(s);
      }
      const draft = structuredClone(s.drafts[key]);
      draft.items = alignCatalog(draft.items);
      draft.observationIds = normalizeObservationIds(draft.observationIds);
      if (!draft.schedule.some((block) => block.weekdays && block.weekdays.length > 0)) {
        const sample = defaultDraft(projectId, deviceId);
        draft.folders = sample.folders;
        draft.schedule = sample.schedule;
      }
      return draft;
    },

    async saveDraft(draft) {
      const s = loadStore();
      const key = draftKey(draft.projectId, draft.deviceId);
      draft.revision += 1;
      s.drafts[key] = draft;
      saveStore(s);
      return structuredClone(draft);
    },

    async publishDraft(projectId, deviceId) {
      const s = loadStore();
      const key = draftKey(projectId, deviceId);
      const draft = s.drafts[key] ?? defaultDraft(projectId, deviceId);
      draft.publishedRevision = draft.revision;
      s.drafts[key] = draft;
      saveStore(s);
      return {
        ok: true,
        revision: draft.revision,
        message: `公開版 r${draft.revision} を模擬生成（端末差分配信はPHASE02）`,
      };
    },

    async getPublished(deviceCode) {
      const s = loadStore();
      const device = s.devices.find((d) => d.code === deviceCode);
      if (!device) return null;
      const loan = s.loans.find((l) => l.deviceId === device.id && l.active);
      if (!loan) return null;
      const key = draftKey(loan.projectId, device.id);
      const draft = s.drafts[key];
      if (!draft || draft.publishedRevision == null) {
        const d = defaultDraft(loan.projectId, device.id);
        d.publishedRevision = d.revision;
        return d;
      }
      const published = structuredClone(draft);
      published.observationIds = normalizeObservationIds(published.observationIds);
      return published;
    },
  };
}

