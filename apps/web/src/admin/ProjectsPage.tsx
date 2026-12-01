import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Branch, Company, Device, Loan, Project } from '@domain/types';
import { useData } from '../shared/DataContext';

export function AdminProjectsPage() {
  const data = useData();
  const [q, setQ] = useState('');
  const [companies, setCompanies] = useState<Company[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);

  useEffect(() => {
    void (async () => {
      setCompanies(await data.listCompanies());
      setBranches(await data.listBranches());
      setProjects(await data.listProjects());
      setDevices(await data.listDevices());
      setLoans(await data.listLoans());
    })();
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
      <p className="muted">架空の取引先だけです。番号は再利用しません。顧客URLは案件ごとに別です。</p>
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
                    <Link to={`/manage/${project.code}`}>編集</Link>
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
