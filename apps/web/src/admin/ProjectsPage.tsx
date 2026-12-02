import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Branch, Company, Device, Loan, Project } from '@domain/types';
import { useData } from '../shared/DataContext';
import { manageHref } from '../shared/links';

export function AdminProjectsPage() {
  const data = useData();
  const [q, setQ] = useState('');
  const [companies, setCompanies] = useState<Company[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [companyId, setCompanyId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [name, setName] = useState('');
  const [siteName, setSiteName] = useState('');
  const [msg, setMsg] = useState('');

  async function reload() {
    const nextCompanies = await data.listCompanies();
    const nextBranches = await data.listBranches();
    setCompanies(nextCompanies);
    setBranches(nextBranches);
    setProjects(await data.listProjects());
    setDevices(await data.listDevices());
    setLoans(await data.listLoans());
    setCompanyId((current) => current || nextCompanies[0]?.id || '');
    setBranchId((current) => current || nextBranches[0]?.id || '');
  }

  useEffect(() => {
    void reload();
  }, [data]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return projects.filter((project) => {
      const company = companies.find((c) => c.id === project.companyId);
      const branch = branches.find((b) => b.id === project.branchId);
      const text = [project.code, project.name, project.siteName, company?.name, branch?.name].join(' ').toLowerCase();
      return !needle || text.includes(needle);
    });
  }, [q, projects, companies, branches]);

  return (
    <main className="page">
      <h1 style={{ marginTop: 0 }}>案件管理</h1>
      <p className="muted">番号は再利用しません。顧客URLは案件を作ったときに発行し、終了すると失効します。このページの確認はブラウザ内だけです。</p>
      <div className="card">
        <div className="row">
          <div className="field">
            <label>会社</label>
            <select
              value={companyId}
              onChange={(e) => {
                setCompanyId(e.target.value);
                const first = branches.find((b) => b.companyId === e.target.value);
                if (first) setBranchId(first.id);
              }}
            >
              {companies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>営業所</label>
            <select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              {branches
                .filter((branch) => branch.companyId === companyId)
                .map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
            </select>
          </div>
          <div className="field">
            <label>案件名</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field">
            <label>現場</label>
            <input value={siteName} onChange={(e) => setSiteName(e.target.value)} />
          </div>
          <button
            type="button"
            className="btn primary"
            disabled={!companyId || !branchId || !name.trim() || !siteName.trim()}
            onClick={async () => {
              const created = await data.createProject({
                companyId,
                branchId,
                name: name.trim(),
                siteName: siteName.trim(),
              });
              setName('');
              setSiteName('');
              setMsg(`${created.code} の顧客URLを発行しました`);
              await reload();
            }}
          >
            案件を作ってURLを発行
          </button>
        </div>
        {msg && <p className="muted">{msg}</p>}
      </div>
      <div className="field" style={{ maxWidth: 360, marginBottom: 12 }}>
        <label>検索</label>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="会社・現場・PJ番号" />
      </div>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>案件</th>
              <th>会社 / 営業所</th>
              <th>現場</th>
              <th>貸出機器</th>
              <th>編集</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((project) => {
              const company = companies.find((c) => c.id === project.companyId);
              const branch = branches.find((b) => b.id === project.branchId);
              const deviceIds = loans.filter((l) => l.projectId === project.id && l.active).map((l) => l.deviceId);
              const codes = devices.filter((d) => deviceIds.includes(d.id)).map((d) => d.code);
              return (
                <tr key={project.id}>
                  <td>
                    {project.code}
                    <div className="muted">{project.name}</div>
                  </td>
                  <td>
                    {company?.name}
                    <div className="muted">{branch?.name}</div>
                  </td>
                  <td>{project.siteName}</td>
                  <td>{codes.join(', ') || 'なし'}</td>
                  <td>
                    {manageHref(project) ? <Link to={manageHref(project)}>編集</Link> : <span className="muted">失効</span>}
                    <div>
                      <button
                        type="button"
                        className="btn"
                        onClick={async () => {
                          const created = await data.duplicateProject(project.id);
                          setMsg(`${project.code} を ${created.code} に複製し、別のURLを発行しました`);
                          await reload();
                        }}
                      >
                        複製
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={async () => {
                          const result = await data.endProject(project.id);
                          setMsg(result.message);
                          await reload();
                        }}
                      >
                        終了
                      </button>
                    </div>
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
