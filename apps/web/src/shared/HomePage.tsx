import { Link } from 'react-router-dom';

export function HomePage() {
  return (
    <main className="page">
      <div className="banner-warn">
        本環境は PHASE 01 の検証用です。実顧客・実請求・秘密鍵は含めません。既存本番アラートキューブ（wbgt-cube
        等）には接続・変更しません。
      </div>
      <div className="card" style={{ marginBottom: 12 }}>
        <h2>ALERT CUBE V2.0 — 開発入口</h2>
        <p className="muted">
          仕様正本: Master Specification Rev.0.11。GitHub Pages で画面と基本操作を確認し、承認後にクラウド検証へ進みます。
        </p>
      </div>
      <div className="grid">
        <Link className="card" to="/admin">
          <h3>マスター管理</h3>
          <p className="muted">在庫・貸出・発送返却・請求（架空）</p>
        </Link>
        <Link className="card" to="/manage/PJ-9001">
          <h3>顧客編集</h3>
          <p className="muted">案件 PJ-9001（架空トークン）</p>
        </Link>
        <Link className="card" to="/player/AC-9001">
          <h3>プレイヤー</h3>
          <p className="muted">AC-9001 / 4面 512×128 プレビュー</p>
        </Link>
        <Link className="card" to="/player/AC-9002">
          <h3>プレイヤー 5面</h3>
          <p className="muted">AC-9002 / 640×128（在庫の架空機）</p>
        </Link>
      </div>
    </main>
  );
}
