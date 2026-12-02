import { useEffect, useState } from 'react';
import { closeDayLabel, specSampleNovember } from '@domain/billing';
import type { BillingRule, Company, Device, InvoiceLineDraft, Project } from '@domain/types';
import { useData } from '../shared/DataContext';

export function AdminBillingPage() {
  const data = useData();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [lines, setLines] = useState<InvoiceLineDraft[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [confirmMsg, setConfirmMsg] = useState('');
  const [rules, setRules] = useState<BillingRule[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const sample = specSampleNovember();

  useEffect(() => {
    void (async () => {
      setLines(await data.previewInvoiceLines(year, month));
      setProjects(await data.listProjects());
      setDevices(await data.listDevices());
      setRules(await data.listBillingRules());
      setCompanies(await data.listCompanies());
    })();
  }, [data, year, month]);

  function nameOf(projectId: string, deviceId: string): string {
    const p = projects.find((x) => x.id === projectId);
    const d = devices.find((x) => x.id === deviceId);
    return `${p?.code ?? projectId} / ${d?.code ?? deviceId}`;
  }

  function exportCsv() {
    const header = ['loanId', 'project', 'device', 'start', 'end', 'days', 'unit', 'amount', 'provisional', 'block'];
    const rows = lines.map((l) => [
      l.loanId,
      projects.find((p) => p.id === l.projectId)?.code ?? l.projectId,
      devices.find((d) => d.id === l.deviceId)?.code ?? l.deviceId,
      l.periodStart,
      l.periodEnd,
      String(l.days),
      String(l.unitYen),
      String(l.amountYen),
      String(l.provisional),
      l.blockReason ?? '',
    ]);
    const csv = [header, ...rows].map((r) => r.map((c) => `"${c.replaceAll('"', '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `billing-preview-${year}-${String(month).padStart(2, '0')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="page">
      <h1 style={{ marginTop: 0 }}>請求（集計プレビュー）</h1>
      <div className="banner-warn">
        締め日で期間を切っています。単価・税・端数は未確定のため、確定はできません。公開ページの会社名は架空です。
        {rules.map((rule) => {
          const company = companies.find((item) => item.id === rule.companyId);
          return ` ${company?.name ?? rule.companyId}は${closeDayLabel(rule.closeDay)}。`;
        })}
        サンプル検証: 30,000円・11/10–25両端含む・除数30日 → {sample.days}日 / {sample.amountYen}円。
      </div>
      <div className="row" style={{ marginBottom: 12 }}>
        <div className="field">
          <label>年</label>
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            style={{ width: 100 }}
          />
        </div>
        <div className="field">
          <label>月</label>
          <input
            type="number"
            min={1}
            max={12}
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            style={{ width: 80 }}
          />
        </div>
        <button type="button" className="btn" onClick={exportCsv}>
          CSV出力
        </button>
        <button
          type="button"
          className="btn danger"
          onClick={async () => {
            const r = await data.confirmInvoices(year, month);
            setConfirmMsg(r.message);
          }}
        >
          請求確定（ガード確認）
        </button>
      </div>
      {confirmMsg && <p className="muted">{confirmMsg}</p>}
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>案件 / 機器</th>
              <th>期間</th>
              <th>日数</th>
              <th>単価</th>
              <th>金額</th>
              <th>状態</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.loanId}>
                <td>{nameOf(l.projectId, l.deviceId)}</td>
                <td>
                  {l.periodStart}〜{l.periodEnd}
                </td>
                <td>{l.days}</td>
                <td>{l.unitYen.toLocaleString()}円</td>
                <td>{l.amountYen.toLocaleString()}円</td>
                <td className="muted">{l.blockReason ?? (l.provisional ? '仮' : '確定可')}</td>
              </tr>
            ))}
            {lines.length === 0 && (
              <tr>
                <td colSpan={6} className="muted">
                  対象なし
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}

