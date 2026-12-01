import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { AdminBillingPage } from './admin/BillingPage';
import { AdminDashboardPage } from './admin/DashboardPage';
import { AdminProjectsPage } from './admin/ProjectsPage';
import { AdminShipPage } from './admin/ShipPage';
import { ManagePage } from './manage/ManagePage';
import { PlayerPage } from './player/PlayerPage';
import { DataProvider } from './shared/DataContext';
import { HomePage } from './shared/HomePage';

function TopNav() {
  return (
    <header className="topbar">
      <div className="row">
        <div className="brand">ALERT CUBE V2</div>
        <span className="badge">PHASE 01 / 架空データ / mock</span>
      </div>
      <nav className="nav">
        <NavLink to="/" end>
          入口
        </NavLink>
        <NavLink to="/admin">マスター</NavLink>
        <NavLink to="/admin/projects">案件</NavLink>
        <NavLink to="/admin/ship">発送・返却</NavLink>
        <NavLink to="/admin/billing">請求</NavLink>
        <NavLink to="/manage/PJ-9001">顧客編集</NavLink>
        <NavLink to="/player/AC-9001">プレイヤー</NavLink>
      </nav>
    </header>
  );
}

export function App() {
  return (
    <DataProvider>
      <div className="app-shell">
        <TopNav />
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
