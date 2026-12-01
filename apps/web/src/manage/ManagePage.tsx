import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { isEnabled, wbgtBand } from '@domain/contents';
import type { ContentItem, Device, DraftPlaylist, Project, ScheduleBlock } from '@domain/types';
import { useData } from '../shared/DataContext';

const SAMPLE_WBGT = 29;

export function ManagePage() {
  const { projectCode = '' } = useParams();
  const data = useData();
  const [project, setProject] = useState<Project | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [deviceId, setDeviceId] = useState('');
  const [draft, setDraft] = useState<DraftPlaylist | null>(null);
  const [selectedId, setSelectedId] = useState('wbgt');
  const [msg, setMsg] = useState('');
  const [showGuides, setShowGuides] = useState(true);
  const [undoCount, setUndoCount] = useState(0);
  const history = useRef<DraftPlaylist[]>([]);

  useEffect(() => {
    void (async () => {
      const projects = await data.listProjects();
      const p = projects.find((x) => x.code === projectCode) ?? null;
      setProject(p);
      if (!p) {
        setDevices([]);
        return;
      }
      const allDevices = await data.listDevices();
      const loans = await data.listLoans();
      const ids = new Set(loans.filter((l) => l.projectId === p.id && l.active).map((l) => l.deviceId));
      const assigned = allDevices.filter((d) => ids.has(d.id));
      setDevices(assigned);
      setDeviceId(assigned[0]?.id ?? '');
    })();
  }, [data, projectCode]);

  useEffect(() => {
    void (async () => {
      if (!project || !deviceId) {
        setDraft(null);
        return;
      }
      history.current = [];
      setUndoCount(0);
      setDraft(await data.getDraft(project.id, deviceId));
    })();
  }, [data, project, deviceId]);

  function commit(next: DraftPlaylist, note: string) {
    if (draft) {
      history.current = [...history.current, structuredClone(draft)].slice(-30);
      setUndoCount(history.current.length);
    }
    setDraft(next);
    setMsg(note);
  }

  function patchItem(id: string, patch: Partial<ContentItem>) {
    if (!draft) return;
    const next = structuredClone(draft);
    const item = next.items.find((i) => i.id === id);
    if (!item) return;
    Object.assign(item, patch);
    commit(next, '下書きを更新しました（未公開）');
  }

  function move(id: string, dir: -1 | 1) {
    if (!draft) return;
    const next = structuredClone(draft);
    const enabled = next.items.filter(isEnabled);
    const index = enabled.findIndex((i) => i.id === id);
    const swap = index + dir;
    if (index < 0 || swap < 0 || swap >= enabled.length) return;
    const a = next.items.findIndex((i) => i.id === enabled[index].id);
    const b = next.items.findIndex((i) => i.id === enabled[swap].id);
    const [row] = next.items.splice(a, 1);
    next.items.splice(b, 0, row);
    commit(next, '表示順を変更しました');
  }

  function patchSchedule(id: string, patch: Partial<ScheduleBlock>) {
    if (!draft) return;
    const next = structuredClone(draft);
    const block = next.schedule.find((b) => b.id === id);
    if (!block) return;
    Object.assign(block, patch);
    commit(next, '時間帯を変更しました（終了時刻は含みません）');
  }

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
  const playing = draft?.items.filter(isEnabled) ?? [];
  const selected = draft?.items.find((i) => i.id === selectedId) ?? playing[0] ?? null;
  const band = wbgtBand(SAMPLE_WBGT);

  return (
    <main className="page">
      <h1 style={{ marginTop: 0 }}>顧客編集 · {project.code}</h1>
      <p className="muted">
        {project.siteName}。標準コンテンツは完成品です。ここではON/OFF・順番・秒数・時間帯だけ変更できます。
        秘密リンクのサーバー検証は PHASE 02 です。
      </p>

      <div className="row" style={{ marginBottom: 12 }}>
        <div className="field">
          <label>機器</label>
          <select value={deviceId} onChange={(e) => setDeviceId(e.target.value)}>
            {devices.length === 0 && <option value="">貸出中の機器なし</option>}
            {devices.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code}（{d.faces}面）
              </option>
            ))}
          </select>
        </div>
        <label className="row" style={{ fontSize: 13 }}>
          <input type="checkbox" checked={showGuides} onChange={(e) => setShowGuides(e.target.checked)} />
          面境界
        </label>
        <button
          type="button"
          className="btn"
          disabled={undoCount === 0}
          onClick={() => {
            const prev = history.current.pop();
            setUndoCount(history.current.length);
            if (prev) setDraft(prev);
            setMsg('元に戻しました');
          }}
        >
          元に戻す
        </button>
        {device && (
          <Link className="btn" to={device.playerPath}>
            プレイヤー
          </Link>
        )}
      </div>

      <div className="editor">
        <section className="card">
          <h2>コンテンツ</h2>
          <p className="muted">デザインと判定閾値は変更できません。</p>
          {draft?.items.map((item) => (
            <div className="item-row" key={item.id}>
              <button type="button" className={selectedId === item.id ? 'btn primary' : 'btn'} onClick={() => setSelectedId(item.id)}>
                {item.label}
              </button>
              <label className="muted">
                <input
                  type="checkbox"
                  checked={isEnabled(item)}
                  onChange={(e) => patchItem(item.id, { enabled: e.target.checked })}
                />{' '}
                ON
              </label>
            </div>
          ))}
        </section>

        <section className="card">
          <h2>プレビュー</h2>
          <div className="led-stage" style={{ maxWidth: width }}>
            <div
              className="led-canvas"
              style={{
                gridTemplateColumns: `repeat(${faces}, 1fr)`,
                width,
                outline: showGuides ? '1px dashed rgba(255,255,255,0.35)' : undefined,
              }}
            >
              {Array.from({ length: faces }).map((_, i) => (
                <div
                  key={i}
                  className="led-face"
                  style={{
                    background: selected?.id === 'wbgt' || selected?.id === 'wbgt-i18n' ? band.bg : '#102018',
                    color: selected?.id === 'wbgt' || selected?.id === 'wbgt-i18n' ? band.fg : '#d7efe2',
                    borderRight: showGuides ? undefined : 'none',
                  }}
                >
                  <div style={{ fontSize: 10 }}>面{i + 1}</div>
                  <strong>{selected?.label ?? '未選択'}</strong>
                  {selected?.id.startsWith('wbgt') && (
                    <div style={{ fontSize: 11 }}>
                      架空 {SAMPLE_WBGT} {band.label}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          <p className="muted">実表示 {width}×128。WBGT色は稼働中キューブと同じ段階色です。数値は架空です。</p>
          <h3>公開キュー</h3>
          {playing.map((item, index) => (
            <div className="item-row" key={item.id}>
              <span>
                {index + 1}. {item.label}（{item.seconds}秒）
              </span>
              <button type="button" className="btn" onClick={() => move(item.id, -1)}>
                上へ
              </button>
              <button type="button" className="btn" onClick={() => move(item.id, 1)}>
                下へ
              </button>
            </div>
          ))}
        </section>

        <section className="card">
          <h2>選択中</h2>
          {selected ? (
            <>
              <p>{selected.label}</p>
              <div className="field">
                <label>表示秒数</label>
                <input
                  type="number"
                  min={3}
                  max={60}
                  value={selected.seconds}
                  onChange={(e) => patchItem(selected.id, { seconds: Math.max(3, Number(e.target.value) || 3) })}
                />
              </div>
              <p className="muted">{selected.kind === 'standard' ? '標準（完成品）' : '案件専用'}</p>
            </>
          ) : (
            <p className="muted">項目がありません。</p>
          )}
          <p className="muted">版 r{draft?.revision ?? '—'} / 公開 r{draft?.publishedRevision ?? 'なし'}</p>
        </section>
      </div>

      <section className="card" style={{ marginTop: 12 }}>
        <h2>時間帯</h2>
        <p className="muted">開始を含み、終了は含みません。上位の優先が先に表示されます。</p>
        <div className="timeline">
          {draft?.schedule.map((block) => (
            <div className="block" key={block.id}>
              <strong>優先{block.priority}</strong>
              <span>
                {block.kind} / {block.folderId}
              </span>
              <span className="row">
                <input type="time" value={block.startHm === '24:00' ? '00:00' : block.startHm} onChange={(e) => patchSchedule(block.id, { startHm: e.target.value })} />
                <span>から</span>
                <input type="time" value={block.endHm === '24:00' ? '00:00' : block.endHm} onChange={(e) => patchSchedule(block.id, { endHm: e.target.value || '24:00' })} />
              </span>
            </div>
          ))}
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <button
            type="button"
            className="btn"
            disabled={!draft}
            onClick={async () => {
              if (!draft) return;
              const saved = await data.saveDraft(draft);
              setDraft(saved);
              setMsg(`下書きを保存しました（r${saved.revision}）`);
            }}
          >
            下書き保存
          </button>
          <button
            type="button"
            className="btn primary"
            disabled={!draft || playing.length === 0}
            onClick={async () => {
              if (!project || !deviceId || !draft) return;
              await data.saveDraft(draft);
              const result = await data.publishDraft(project.id, deviceId);
              setDraft(await data.getDraft(project.id, deviceId));
              setMsg(result.message);
            }}
          >
            公開（模擬）
          </button>
        </div>
        {msg && <p className="muted">{msg}</p>}
      </section>
    </main>
  );
}
