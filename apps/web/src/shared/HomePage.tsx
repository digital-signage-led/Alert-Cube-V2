import { Link } from 'react-router-dom';

export function HomePage() {
  return (
    <main className="page">
      <h1>今日の作業</h1>
      <p className="muted">貸出の登録と、現場の表示内容をここから開きます。データは架空です。</p>
      <div className="work-list" style={{ marginTop: 18 }}>
        <Link className="work" to="/admin/ship">
          <div className="work-mark">発送</div>
          <div>
            <strong>発送・返却</strong>
            <span className="muted">機器を選んで、日付を確認して登録します。</span>
          </div>
          <span>開く</span>
        </Link>
        <Link className="work" to="/admin/projects">
          <div className="work-mark">案件</div>
          <div>
            <strong>案件を探す</strong>
            <span className="muted">会社名、現場名、PJ番号で探します。</span>
          </div>
          <span>開く</span>
        </Link>
        <Link className="work" to="/manage/PJ-9001?k=demo-token-pj9001-not-secret">
          <div className="work-mark">表示</div>
          <div>
            <strong>現場の表示を直す</strong>
            <span className="muted">架空の案件 PJ-9001。順番・秒数・時間帯だけ変更できます。</span>
          </div>
          <span>開く</span>
        </Link>
        <Link className="work" to="/player/AC-9001">
          <div className="work-mark">4面</div>
          <div>
            <strong>キューブの見え方</strong>
            <span className="muted">AC-9001。4面、512×128。</span>
          </div>
          <span>開く</span>
        </Link>
      </div>
    </main>
  );
}
