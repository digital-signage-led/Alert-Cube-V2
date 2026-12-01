import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Device, DeviceLoanStatus } from '@domain/types';
import type { DashboardStats } from '../adapters/types';
import { useData } from '../shared/DataContext';

export function AdminDashboardPage() {
  const data = useData();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);

  useEffect(() => {
    void (async () => {
      setStats(await data.getDashboard());
      setDevices(await data.listDevices());
    })();
  }, [data]);

  return (
    <main className="page">
      <h1 style={{ marginTop: 0 }}>マスターダッシュボード</h1>
      <p className="muted">スマホ最短: 検索 → 機器 → 発送/返却。日付初期値は当日（発送画面）。</p>
      <div className="grid" style={{ margin: '12px 0' }}>
        <div className="card">
          <h3>在庫</h3>
          <div className="stat">{stats?.inStock ?? '—'}</div>
        </div>
        <div className="card">
          <h3>貸出中</h3>
          <div className="stat">{stats?.onLoan ?? '—'}</div>
        </div>
        <div className="card">
          <h3>貸出不可</h3>
          <div className="stat">{stats?.unavailable ?? '—'}</div>
        </div>
        <div className="card">
          <h3>今月発送</h3>
          <div className="stat">{stats?.shipThisMonth ?? '—'}</div>
        </div>
        <div className="card">
          <h3>今月返却</h3>
          <div className="stat">{stats?.returnThisMonth ?? '—'}</div>
        </div>
        <div className="card">
          <h3>未請求候補</h3>
          <div className="stat">{stats?.unbilledLoans ?? '—'}</div>
        </div>
      </div>
      <div className="row" style={{ marginBottom: 12 }}>
        <Link className="btn" to="/admin/projects">
          案件へ
        </Link>
        <Link className="btn primary" to="/admin/ship">
          発送・返却へ
        </Link>
        <Link className="btn" to="/admin/billing">
          請求へ
        </Link>
      </div>
      <div className="card">
        <h2>機器一覧（架空）</h2>
        <table className="table">
          <thead>
            <tr>
              <th>AC</th>
              <th>型式</th>
              <th>面</th>
              <th>状態</th>
              <th>プレイヤー</th>
            </tr>
          </thead>
          <tbody>
            {devices.map((d) => (
              <tr key={d.id}>
                <td>{d.code}</td>
                <td>{d.model}</td>
                <td>
                  {d.faces}面 / {d.resolution}
                </td>
                <td>
                  <span className={`pill ${d.status}`}>{labelStatus(d.status)}</span>
                </td>
                <td>
                  <Link to={d.playerPath}>{d.playerPath}</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}

function labelStatus(s: DeviceLoanStatus): string {
  if (s === 'in_stock') return '在庫';
  if (s === 'on_loan') return '貸出中';
  return '貸出不可';
}

