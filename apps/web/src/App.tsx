import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { AdminBillingPage } from './admin/BillingPage';
import { AdminDashboardPage } from './admin/DashboardPage';
import { AdminProjectsPage } from './admin/ProjectsPage';
import { AdminShipPage } from './admin/ShipPage';
import { ManagePage } from './manage/ManagePage';
import { PlayerPage } from './player/PlayerPage';
import { DataProvider } from './shared/DataContext';
import { HomePage } from './shared/HomePage';

function SideNav() {
  return (
    <aside className="side">
      <div className="brand">
        アラートキューブ
        <small>貸出と表示の管理</small>
      </div>
      <nav className="nav">
        <NavLink to="/" end>
          今日の作業
        </NavLink>
        <NavLink to="/admin" end>
          在庫
        </NavLink>
        <NavLink to="/admin/projects">案件</NavLink>
        <NavLink to="/admin/ship">発送・返却</NavLink>
        <NavLink to="/admin/billing">請求</NavLink>
        <NavLink to="/manage/PJ-9001">現場の表示</NavLink>
        <NavLink to="/player/AC-9001">見え方</NavLink>
      </nav>
      <p className="side-note">確認用の画面です。実在の顧客情報は入っていません。</p>
    </aside>
  );
}

export function App() {
  return (
    <DataProvider>
      <div className="app-shell">
        <SideNav />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/projects" element={<AdminProjectsPage />} />
          <Route path="/admin/ship" element={<AdminShipPage />} />
          <Route path="/admin/billing" element={<AdminBillingPage />} />
          <Route path="/manage/:projectCode" element={<ManagePage />} />
          <Route path="/player/:deviceCode" element={<PlayerPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </DataProvider>
  );
}
