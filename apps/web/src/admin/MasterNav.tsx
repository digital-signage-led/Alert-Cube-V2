import { NavLink } from 'react-router-dom';
import type { ReactNode } from 'react';

const items = [
  { to: '/admin', end: true, title: 'ダッシュボード', note: '全体の稼働状況', icon: 'grid' },
  { to: '/admin/projects', end: false, title: '案件管理', note: '新規登録・編集・検索', icon: 'board' },
  { to: '/admin/customers', end: false, title: '顧客管理', note: 'レンタル会社・営業所・ゼネコン', icon: 'building' },
  { to: '/admin/devices', end: false, title: '機器管理', note: 'AC番号・貸出・返却・Wi-Fi', icon: 'device' },
  { to: '/admin/contents', end: false, title: 'コンテンツ管理', note: '共通素材・個別素材', icon: 'layers' },
  { to: '/admin/urls', end: false, title: 'URL管理', note: '編集用・表示用URL', icon: 'link' },
  { to: '/admin/status', end: false, title: '稼働状況', note: '通信・配信・障害確認', icon: 'pulse' },
  { to: '/admin/accounts', end: false, title: 'アカウント管理', note: '権限・ログイン管理', icon: 'user' },
  { to: '/admin/history', end: false, title: '変更履歴', note: '配信履歴・復元', icon: 'clock' },
] as const;

function Icon({ name }: { name: string }) {
  const common = { viewBox: '0 0 24 24', 'aria-hidden': true } as const;
  const paths: Record<string, ReactNode> = {
    grid: (
      <>
        <rect x="4" y="4" width="6" height="6" rx="1" />
        <rect x="14" y="4" width="6" height="6" rx="1" />
        <rect x="4" y="14" width="6" height="6" rx="1" />
        <rect x="14" y="14" width="6" height="6" rx="1" />
      </>
    ),
    board: (
      <>
        <rect x="4" y="5" width="16" height="14" rx="2" />
        <path d="M8 9h8M8 13h5" />
      </>
    ),
    building: (
      <>
        <path d="M5 20V6h8v14M13 10h6v10" />
        <path d="M8 9h2M8 13h2M16 13h2M16 16h2" />
      </>
    ),
    device: (
      <>
        <rect x="7" y="3" width="10" height="18" rx="2" />
        <path d="M11 18h2" />
      </>
    ),
    layers: (
      <>
        <path d="M12 4l8 4-8 4-8-4 8-4z" />
        <path d="M4 12l8 4 8-4M4 16l8 4 8-4" />
      </>
    ),
    link: (
      <>
        <path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1" />
        <path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1" />
      </>
    ),
    pulse: <path d="M3 12h4l2-5 4 10 2-5h6" />,
    user: (
      <>
        <circle cx="12" cy="8" r="3" />
        <path d="M5 19c1.5-3 3.8-4.5 7-4.5S17.5 16 19 19" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8v5l3 2" />
      </>
    ),
  };
  return <svg {...common}>{paths[name]}</svg>;
}

export function MasterNav() {
  return (
    <aside className="side">
      <div className="brand">
        アラートキューブ
        <small>マスター</small>
      </div>
      <nav className="nav">
        {items.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end}>
            <Icon name={item.icon} />
            <span>
              <strong>{item.title}</strong>
              <small>{item.note}</small>
            </span>
          </NavLink>
        ))}
      </nav>
      <p className="side-note">確認用です。顧客情報は架空です。端末の通信監視はしません。</p>
    </aside>
  );
}
