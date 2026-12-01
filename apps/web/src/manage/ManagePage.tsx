import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Device, DraftPlaylist, Project } from '@domain/types';
import { useData } from '../shared/DataContext';

export function ManagePage() {
  const { projectCode = '' } = useParams();
  const data = useData();
  const [project, setProject] = useState<Project | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [deviceId, setDeviceId] = useState('');
  const [draft, setDraft] = useState<DraftPlaylist | null>(null);
  const [msg, setMsg] = useState('');
  const [showGuides, setShowGuides] = useState(true);

  useEffect(() => {
    void (async () => {
      const projects = await data.listProjects();
      const p = projects.find((x) => x.code === projectCode) ?? null;
      setProject(p);
      const allDevices = await data.listDevices();
      const loans = await data.listLoans();
      if (!p) {
        setDevices([]);
        return;
      }
      const ids = new Set(loans.filter((l) => l.projectId === p.id && l.active).map((l) => l.deviceId));
      const assigned = allDevices.filter((d) => ids.has(d.id));
      setDevices(assigned);
      if (assigned[0]) setDeviceId(assigned[0].id);
    })();
  }, [data, projectCode]);

  useEffect(() => {
    void (async () => {
      if (!project || !deviceId) {
        setDraft(null);
        return;
      }
      setDraft(await data.getDraft(project.id, deviceId));
    })();
  }, [data, project, deviceId]);

  if (!project) {
    return (
      <main className="page">
        <div className="banner-warn">案件 {projectCode} が見つかりません（架空データのみ）。</div>
      </main>
    );
  }

  const device = devices.find((d) => d.id === deviceId) ?? null;
  const faces = device?.faces ?? 4;
  const width = device?.resolution.startsWith('640') ? 640 : 512;

  return (
    <main className="page">
      <h1 style={{ marginTop: 0 }}>顧客編集 · {project.code}</h1>
      <p className="muted">
        {project.siteName} / 秘密情報（表示のみ）: <code>{project.manageTokenHint}</code>
        — サーバー認可は PHASE02。
      </p>

      <div className="row" style={{ marginBottom: 12 }}>
        <div className="field">
          <label>機器</label>
          <select value={deviceId} onChange={(e) => setDeviceId(e.target.value)}>
            {devices.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code} ({d.faces}面)
              </option>
            ))}
          </select>
        </div>
        <label className="row" style={{ fontSize: 13 }}>
          <input type="checkbox" checked={showGuides} onChange={(e) => setShowGuides(e.target.checked)} />
          面境界ガイド（編集時）
        </label>
        {device && (
          <Link className="btn" to={device.playerPath}>
            プレイヤーを開く
          </Link>
        )}
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(200px, 280px) 1fr', alignItems: 'start' }}>
        <div className="card">
          <h2>素材・フォルダー</h2>
          {!draft ? (
            <p className="muted">読込中…</p>
          ) : (
            <>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
                {draft.folders.map((f) => (
                  <li key={f.id} style={{ marginBottom: 6 }}>
                    {f.name}
                    <div className="muted">{f.itemIds.join(', ')}</div>
                  </li>
                ))}
              </ul>
              <h3 style={{ marginTop: 14 }}>アイテム秒数</h3>
              {draft.items.map((item, idx) => (
                <div className="row" key={item.id} style={{ marginBottom: 6 }}>
                  <span style={{ flex: 1, fontSize: 13 }}>{item.label}</span>
                  <input
                    type="number"
                    min={1}
                    value={item.seconds}
                    style={{ width: 70 }}
                    onChange={(e) => {
                      const next = structuredClone(draft);
                      next.items[idx].seconds = Number(e.target.value) || 1;
                      setDraft(next);
                    }}
                  />
                </div>
              ))}
              <button
                type="button"
                className="btn"
                style={{ marginTop: 8 }}
                onClick={async () => {
                  if (!draft) return;
                  const saved = await data.saveDraft(draft);
                  setDraft(saved);
                  setMsg(`下書き保存 r${saved.revision}（自動保存模擬）`);
                }}
              >
                下書き保存
              </button>
            </>
          )}
        </div>

        <div className="card">
          <h2>プレビュー · スケジュール</h2>
          <div className="led-stage" style={{ maxWidth: width }}>
            <div
              className="led-canvas"
              style={{
                gridTemplateColumns: `repeat(${faces}, 1fr)`,
                width,
                outline: showGuides ? '1px solid #456' : undefined,
              }}
            >
              {Array.from({ length: faces }).map((_, i) => (
                <div key={i} className="led-face" style={{ borderRight: showGuides ? undefined : 'none' }}>
                  面{i + 1}
                  <br />
                  128×128
                </div>
              ))}
            </div>
          </div>
          <p className="muted" style={{ marginTop: 8 }}>
            実表示 {width}×128 / 制作基準は4倍。標準コンテンツのデザインは完成品として固定（初期はON/OFF・順序・秒数のみ）。
          </p>
          <div className="timeline" style={{ marginTop: 12 }}>
            {draft?.schedule.map((b) => (
              <div className="block" key={b.id}>
                <strong>P{b.priority}</strong>
                <span>
                  {b.kind} / {b.startHm}–{b.endHm}
                </span>
                <span className="muted">{b.folderId}</span>
              </div>
            ))}
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <button
              type="button"
              className="btn primary"
              disabled={!draft}
              onClick={async () => {
                if (!project || !deviceId) return;
                const r = await data.publishDraft(project.id, deviceId);
                setMsg(r.message);
              }}
            >
              公開（模擬）
            </button>
          </div>
          {msg && <p className="muted">{msg}</p>}
        </div>
      </div>
    </main>
  );
}

