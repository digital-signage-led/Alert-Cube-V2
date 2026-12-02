import type {
  BillingRule,
  Company,
  Device,
  DraftPlaylist,
  InvoiceLineDraft,
  Loan,
  Project,
  Branch,
} from '@domain/types';

export interface DashboardStats {
  inStock: number;
  onLoan: number;
  unavailable: number;
  shipThisMonth: number;
  returnThisMonth: number;
  unbilledLoans: number;
}

export interface DataPort {
  mode: 'mock' | 'api';
  listCompanies(): Promise<Company[]>;
  listBranches(): Promise<Branch[]>;
  listProjects(): Promise<Project[]>;
  listDevices(): Promise<Device[]>;
  listLoans(): Promise<Loan[]>;
  listBillingRules(): Promise<BillingRule[]>;
  createCompany(name: string): Promise<Company>;
  createBranch(companyId: string, name: string): Promise<Branch>;
  createProject(input: {
    companyId: string;
    branchId: string;
    name: string;
    siteName: string;
  }): Promise<Project>;
  duplicateProject(projectId: string): Promise<Project>;
  endProject(projectId: string): Promise<{ ok: boolean; message: string }>;
  getDashboard(): Promise<DashboardStats>;
  shipDevice(deviceId: string, projectId: string, shippedAt: string): Promise<{ ok: boolean; message: string }>;
  returnDevice(loanId: string, returnedAt: string): Promise<{ ok: boolean; message: string }>;
  markInspected(deviceId: string): Promise<{ ok: boolean; message: string }>;
  previewInvoiceLines(year: number, month: number): Promise<InvoiceLineDraft[]>;
  confirmInvoices(_year: number, _month: number): Promise<{ ok: boolean; message: string }>;
  getDraft(projectId: string, deviceId: string): Promise<DraftPlaylist>;
  saveDraft(draft: DraftPlaylist): Promise<DraftPlaylist>;
  publishDraft(projectId: string, deviceId: string): Promise<{ ok: boolean; revision: number; message: string }>;
  getPublished(deviceCode: string): Promise<DraftPlaylist | null>;
}

