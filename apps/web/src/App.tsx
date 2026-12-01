import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminBillingPage } from './admin/BillingPage';
import { AdminDashboardPage } from './admin/DashboardPage';
import { AdminProjectsPage } from './admin/ProjectsPage';
import { AdminShipPage } from './admin/ShipPage';
import { ManagePage } from './manage/ManagePage';
import { PlayerPage } from './player/PlayerPage';
import { DataProvider } from './shared/DataContext';
import { MasterNav } from './admin/MasterNav';
import { AccountsPage, ContentsAdminPage, CustomersPage, HistoryPage, StatusPage, UrlsPage } from './admin/MasterPages';

function SideNav() {
  return <MasterNav />;
}

export function App() {
  return (
    <DataProvider>
      <div className="app-shell">
        <SideNav />
        <Routes>
          <Route path="/" element={<Navigate to="/admin" replace />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/projects" element={<AdminProjectsPage />} />
          <Route path="/admin/customers" element={<CustomersPage />} />
          <Route path="/admin/devices" element={<AdminShipPage />} />
          <Route path="/admin/ship" element={<Navigate to="/admin/devices" replace />} />
          <Route path="/admin/contents" element={<ContentsAdminPage />} />
          <Route path="/admin/urls" element={<UrlsPage />} />
          <Route path="/admin/status" element={<StatusPage />} />
          <Route path="/admin/accounts" element={<AccountsPage />} />
          <Route path="/admin/history" element={<HistoryPage />} />
          <Route path="/admin/billing" element={<AdminBillingPage />} />
          <Route path="/manage/:projectCode" element={<ManagePage />} />
          <Route path="/player/:deviceCode" element={<PlayerPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </DataProvider>
  );
}
