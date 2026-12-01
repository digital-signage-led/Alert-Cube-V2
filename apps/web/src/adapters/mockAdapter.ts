import seed from '@fixtures/fictional/seed.json';
import { prorate } from '@domain/billing';
import {
  canReturn,
  canShip,
  statusAfterInspectComplete,
  statusAfterReturn,
  statusAfterShip,
} from '@domain/loan';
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

const STORAGE_KEY = 'acv2.phase01.mock.v1';

interface Store {
  companies: Company[];
  branches: Branch[];
  projects: Project[];
  devices: Device[];
  loans: Loan[];
  billingRules: BillingRule[];
  drafts: Record<string, DraftPlaylist>;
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
    items: [
      { id: 'c_clock', label: '時刻', seconds: 8, kind: 'standard' },
      { id: 'c_wbgt', label: 'WBGT（標準・デザイン固定）', seconds: 12, kind: 'standard' },
      { id: 'c_forecast', label: '予報', seconds: 10, kind: 'standard' },
      { id: 'c_custom', label: '現場お知らせ（架空）', seconds: 10, kind: 'custom' },
    ],
    folders: [
      { id: 'f_root', name: '通常配信', parentId: null, itemIds: ['c_clock', 'c_wbgt', 'c_forecast', 'c_custom'] },
      { id: 'f_am', name: '朝帯', parentId: 'f_root', itemIds: ['c_wbgt', 'c_clock'] },
    ],
    schedule: [
      {
        id: 'sch_default',
        folderId: 'f_root',
        priority: 6,
        kind: 'default',
        startHm: '00:00',
        endHm: '24:00',
      },
      {
        id: 'sch_morning',
        folderId: 'f_am',
        priority: 5,
        kind: 'daily',
        startHm: '07:00',
        endHm: '09:00',
      },
    ],
  };
}

function loadStore(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Store;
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
      const pad = String(month).padStart(2, '0');
      const periodStart = `${year}-${pad}-01`;
      const lastDay = new Date(year, month, 0).getDate();
      const periodEnd = `${year}-${pad}-${String(lastDay).padStart(2, '0')}`;
      const lines: InvoiceLineDraft[] = [];

      for (const loan of s.loans) {
        if (!loan.shippedAt) continue;
        const project = s.projects.find((p) => p.id === loan.projectId);
        const device = s.devices.find((d) => d.id === loan.deviceId);
        if (!project || !device) continue;
        const rule = s.billingRules.find((r) => r.companyId === project.companyId);
        const start = loan.billingStartAt || loan.shippedAt;
        const end = loan.billingEndAt || periodEnd;
        const clipStart = start > periodStart ? start : periodStart;
        const clipEnd = end < periodEnd ? end : periodEnd;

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
      return structuredClone(s.drafts[key]);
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
      return structuredClone(draft);
    },
  };
}

