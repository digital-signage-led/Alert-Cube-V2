import { useEffect, useMemo, useState } from 'react';
import type { Device, Loan, Project } from '@domain/types';
import { useData } from '../shared/DataContext';

function todayYmd(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function AdminShipPage() {
  const data = useData();
  const [devices, setDevices] = useState<Device[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [q, setQ] = useState('');
  const [deviceId, setDeviceId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [date, setDate] = useState(todayYmd());
  const [msg, setMsg] = useState('');

  async function reload() {
    setDevices(await data.listDevices());
    setProjects(await data.listProjects());
    setLoans(await data.listLoans());
  }

  useEffect(() => {
    void reload();
  }, [data]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return devices;
    return devices.filter(
      (d) =>
        d.code.toLowerCase().includes(s) ||
        d.wifiLabel.toLowerCase().includes(s) ||
        d.model.toLowerCase().includes(s),
    );
  }, [devices, q]);

  const selected = devices.find((d) => d.id === deviceId) ?? null;
  const activeLoan = loans.find((l) => l.deviceId === deviceId && l.active) ?? null;

  return (
    <main className="page">
      <h1 style={{ marginTop: 0 }}>発送・返却</h1>
      <p className="muted">日付は当日初期値。実日付に修正可能。履歴は上書きせず追加（mock）。</p>

      <div className="card" style={{ marginBottom: 12 }}>
        <div className="field">
          <label>機器検索</label>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="AC番号 / Wi-Fi / 型式" />
        </div>
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {filtered.map((d) => (
            <button
              key={d.id}
              type="button"
              className="btn"
              style={{
                textAlign: 'left',
                borderColor: deviceId === d.id ? 'var(--accent)' : undefined,
              }}
              onClick={() => {
                setDeviceId(d.id);
                setMsg('');
              }}
            >
              {d.code} · {labelStatus(d.status)} · {d.faces}面
            </button>
          ))}
        </div>
      </div>

      {selected && (
        <div className="card">
          <h2>
            {selected.code}{' '}
            <span className={`pill ${selected.status}`}>{labelStatus(selected.status)}</span>
          </h2>
          <div className="row" style={{ margin: '10px 0' }}>
            <div className="field">
              <label>日付</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="field">
              <label>案件（発送時）</label>
              <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                <option value="">選択</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="row">
            <button
              type="button"
              className="btn primary"
              disabled={selected.status !== 'in_stock' || !projectId}
              onClick={async () => {
                const r = await data.shipDevice(selected.id, projectId, date);
                setMsg(r.message);
                await reload();
              }}
            >
              発送登録
            </button>
            <button
              type="button"
              className="btn danger"
              disabled={!activeLoan}
              onClick={async () => {
                if (!activeLoan) return;
                const r = await data.returnDevice(activeLoan.id, date);
                setMsg(r.message);
                await reload();
              }}
            >
              返却登録
            </button>
            <button
              type="button"
              className="btn"
              disabled={selected.status !== 'unavailable'}
              onClick={async () => {
                const r = await data.markInspected(selected.id);
                setMsg(r.message);
                await reload();
              }}
            >
              点検完了→在庫
            </button>
          </div>
          {msg && <p className="muted" style={{ marginTop: 10 }}>{msg}</p>}
        </div>
      )}
    </main>
  );
}

function labelStatus(s: Device['status']): string {
  if (s === 'in_stock') return '在庫';
  if (s === 'on_loan') return '貸出中';
  return '貸出不可';
}

