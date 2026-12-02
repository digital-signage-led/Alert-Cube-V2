/** Logical domain types — physical DB names undecided (OPEN). */

export type DeviceLoanStatus = 'in_stock' | 'on_loan' | 'unavailable';
/** Recommended 3 statuses — formal approval still OPEN. */

export type ProjectLifecycle =
  | 'draft'
  | 'active'
  | 'suspended'
  | 'ended'
  | 'archived';

export interface Company {
  id: string;
  code: string; // CL-xxxx
  name: string;
}

export interface Branch {
  id: string;
  code: string; // BR-xxxx
  companyId: string;
  name: string;
}

export interface Project {
  id: string;
  code: string; // PJ-xxxx
  companyId: string;
  branchId: string;
  name: string;
  siteName: string;
  address: string;
  regionLabel: string;
  lifecycle: ProjectLifecycle;
  /** Customer link secret. Empty after the project ends. Browser check only in PHASE01. */
  manageTokenHint: string;
}

export interface Device {
  id: string;
  code: string; // AC-xxxx
  model: string;
  faces: 4 | 5 | 3;
  resolution: '512x128' | '640x128' | string;
  wifiLabel: string;
  status: DeviceLoanStatus;
  playerPath: string;
}

export interface Loan {
  id: string;
  projectId: string;
  deviceId: string;
  shippedAt: string | null; // YYYY-MM-DD actual
  useStartAt: string | null;
  returnDueAt: string | null;
  returnedAt: string | null;
  billingStartAt: string | null;
  billingEndAt: string | null;
  active: boolean;
}

export interface BillingRule {
  id: string;
  companyId: string;
  monthlyYen: number;
  dayCountMode: 'calendar' | 'fixed30';
  /** fixed day count when dayCountMode=fixed30 — OPEN whether formal */
  fixedDays: number;
  includeStart: boolean;
  includeEnd: boolean;
  taxNote: string; // display only; formal tax OPEN
  confirmed: boolean; // false = provisional / do not finalize invoices
  /** Day of month, or end of month. Missing means end of month. */
  closeDay?: number | 'eom';
}

export interface InvoiceLineDraft {
  loanId: string;
  projectId: string;
  deviceId: string;
  companyId: string;
  periodStart: string;
  periodEnd: string;
  days: number;
  unitYen: number;
  amountYen: number;
  provisional: boolean;
  blockReason?: string;
}

export interface ContentItem {
  id: string;
  label: string;
  seconds: number;
  kind: 'standard' | 'custom';
  /** Omitted means on, so older mock drafts stay valid. */
  enabled?: boolean;
  /** Catalog section from the content list. */
  group?: string;
}

export interface FolderNode {
  id: string;
  name: string;
  parentId: string | null;
  itemIds: string[];
  color?: string;
}

export interface ScheduleBlock {
  id: string;
  folderId: string;
  priority: 1 | 2 | 3 | 4 | 5 | 6;
  kind: 'emergency' | 'now' | 'special' | 'weekday' | 'daily' | 'default';
  weekdays?: number[]; // 0=Sun
  startHm: string; // HH:mm inclusive
  endHm: string; // HH:mm exclusive (recommended)
  dateFrom?: string;
  dateTo?: string;
  /** week = 週間の帯。day = その曜日を開いたときの時間帯。 */
  layer?: 'week' | 'day';
}

export interface DraftPlaylist {
  projectId: string;
  deviceId: string;
  revision: number;
  folders: FolderNode[];
  items: ContentItem[];
  schedule: ScheduleBlock[];
  publishedRevision: number | null;
  /** 気象観測で出す面。未設定は9項目すべて。 */
  observationIds?: string[];
}
