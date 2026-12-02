import { useEffect, useState } from 'react';
import { LedPreview } from '../shared/LedPreview';
import { Link } from 'react-router-dom';
import { STANDARD_CONTENTS } from '@domain/contents';
import type { Branch, Company, Device, Loan, Project } from '@domain/types';
import { useData } from '../shared/DataContext';
import { manageHref } from '../shared/links';

export function CustomersPage() {
  const data = useData();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [companyName, setCompanyName] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [branchName, setBranchName] = useState('');
  const [msg, setMsg] = useState('');

  async function reload() {
    const nextCompanies = await data.listCompanies();
    setCompanies(nextCompanies);
    setBranches(await data.listBranches());
    setProjects(await data.listProjects());
    setCompanyId((current) => current || nextCompanies[0]?.id || '');
  }

  useEffect(() => {
    void reload();
  }, [data]);

  return (
    <main className="page">
      <h1>顧客管理</h1>
      <p className="muted">この公開ページの会社名は架空です。番号は一度使ったら再利用しません。</p>
      <div className="card">
        <div className="row">
          <div className="field">
            <label>会社名</label>
            <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="架空の会社名" />
          </div>
          <button
            type="button"
            className="btn primary"
            disabled={!companyName.trim()}
            onClick={async () => {
              const created = await data.createCompany(companyName.trim());
              setCompanyName('');
              setCompanyId(created.id);
              setMsg(`${created.code} を登録しました`);
              await reload();
            }}
          >
            会社を追加
          </button>
        </div>
        <div className="row">
          <div className="field">
            <label>営業所の会社</label>
            <select value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
              {companies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>営業所名</label>
            <input value={branchName} onChange={(e) => setBranchName(e.target.value)} placeholder="架空の営業所" />
          </div>
          <button
            type="button"
            className="btn"
            disabled={!companyId || !branchName.trim()}
            onClick={async () => {
              const created = await data.createBranch(companyId, branchName.trim());
              setBranchName('');
              setMsg(`${created.code} を登録しました`);
              await reload();
            }}
          >
            営業所を追加
          </button>
        </div>
        {msg && <p className="muted">{msg}</p>}
      </div>
      <p>
        <Link to="/admin/billing">請求の集計を開く</Link>
      </p>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>会社</th>
              <th>営業所</th>
              <th>案件</th>
            </tr>
          </thead>
          <tbody>
            {companies.map((company) => {
              const office = branches.filter((branch) => branch.companyId === company.id);
              const jobs = projects.filter((project) => project.companyId === company.id);
              return (
                <tr key={company.id}>
                  <td>
                    {company.name}
                    <div className="muted">{company.code}</div>
                  </td>
                  <td>{office.map((branch) => branch.name).join('、') || '—'}</td>
                  <td>{jobs.map((project) => project.code).join('、') || '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}

export function ContentsAdminPage() {
  const [selected, setSelected] = useState('wbgt');
  let previous = '';
  const current = STANDARD_CONTENTS.find((item) => item.id === selected) ?? STANDARD_CONTENTS[0];
  return (
    <main className="page">
      <h1>コンテンツ管理</h1>
      <p className="muted">共通の完成品です。案件ごとのオンオフは現場の表示で変えます。デザインと閾値はここでは変えません。</p>
      <div className="card preview-dock">
        <h2>読み込みプレビュー</h2>
        <p className="muted">
          {current.label}。実寸 512×128 の4面です。数字は架空です。WBGTの色は稼働中と同じ段階色です。
        </p>
        <LedPreview contentId={current.id} />
      </div>
      <div className="card catalog-scroll">
        <table className="table">
          <thead>
            <tr>
              <th>区分</th>
              <th>コンテンツ</th>
              <th>初期</th>
            </tr>
          </thead>
          <tbody>
            {STANDARD_CONTENTS.map((item) => {
              const showGroup = item.group !== previous;
              previous = item.group ?? '';
              return (
                <tr
                  key={item.id}
                  className={item.id === current.id ? 'pick row-selected' : 'pick'}
                  onClick={() => setSelected(item.id)}
                >
                  <td>{showGroup ? item.group : ''}</td>
                  <td>{item.label}</td>
                  <td>{item.enabled === false ? 'オフ' : 'オン'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}

export function UrlsPage() {
  const data = useData();
  const [projects, setProjects] = useState<Project[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);

  useEffect(() => {
    void (async () => {
      setProjects(await data.listProjects());
      setDevices(await data.listDevices());
      setLoans(await data.listLoans());
    })();
  }, [data]);

  return (
    <main className="page">
      <h1>URL管理</h1>
      <p className="muted">編集用と表示用は別です。この確認環境のURLであり、本番の機器URLではありません。</p>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>対象</th>
              <th>用途</th>
              <th>URL</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => (
              <tr key={project.id}>
                <td>{project.code}</td>
                <td>編集用</td>
                <td>
                  {manageHref(project) ? (
                    <Link to={manageHref(project)}>{manageHref(project)}</Link>
                  ) : (
                    <span className="muted">失効</span>
                  )}
                </td>
              </tr>
            ))}
            {devices.map((device) => {
              const loan = loans.find((item) => item.deviceId === device.id && item.active);
              return (
                <tr key={device.id}>
                  <td>{device.code}</td>
                  <td>{loan ? '表示用' : '表示用（貸出なし）'}</td>
                  <td>
                    <Link to={device.playerPath}>{device.playerPath}</Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}

export function StatusPage() {
  const data = useData();
  const [devices, setDevices] = useState<Device[]>([]);

  useEffect(() => {
    void data.listDevices().then(setDevices);
  }, [data]);

  return (
    <main className="page">
      <h1>稼働状況</h1>
      <div className="banner-warn">
        端末の通信監視、最終通信時刻、切断や復旧の通知は行いません。表示しているのは、サーバー側で公開した版の状態だけです。実機に出たかどうかは、ここでは断定しません。
      </div>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>機器</th>
              <th>貸出状態</th>
              <th>配信</th>
            </tr>
          </thead>
          <tbody>
            {devices.map((device) => (
              <tr key={device.id}>
                <td>{device.code}</td>
                <td>{device.status === 'on_loan' ? '貸出中' : device.status === 'in_stock' ? '在庫' : '貸出不可'}</td>
                <td>{device.status === 'on_loan' ? '公開版を準備できます' : '配信先なし'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}

export function AccountsPage() {
  return (
    <main className="page">
      <h1>アカウント管理</h1>
      <p className="muted">権限の区分だけを置いています。ログインと多要素認証は、クラウド検証の承認後です。</p>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>役割</th>
              <th>できること</th>
              <th>状態</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>マスター</td>
              <td>全案件、機器、貸出、請求、共通素材</td>
              <td>認証方式は未確定</td>
            </tr>
            <tr>
              <td>顧客</td>
              <td>割り当て案件の編集と公開だけ</td>
              <td>秘密リンクの方式は未確定</td>
            </tr>
            <tr>
              <td>表示</td>
              <td>公開版の再生だけ。編集不可</td>
              <td>機器URLは発行後に固定</td>
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  );
}

export function HistoryPage() {
  return (
    <main className="page">
      <h1>変更履歴</h1>
      <p className="muted">配信履歴と復元の置き場です。この確認環境では、下書き保存と公開の模擬だけがブラウザ内に残ります。</p>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>時刻</th>
              <th>操作</th>
              <th>結果</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>確認データ</td>
              <td>架空案件 PJ-9001 を作成</td>
              <td>履歴の起点。実顧客ではありません。</td>
            </tr>
            <tr>
              <td>公開時</td>
              <td>公開版を1つ増やす</td>
              <td>失敗しても直前の公開版を残す想定です。復元の実機確認は未実施です。</td>
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  );
}
