import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { OBSERVATION_ELEMENTS, isEnabled, normalizeObservationIds, type ObservationElementId } from '@domain/contents';
import type { ContentItem, Device, DraftPlaylist, Project } from '@domain/types';
import { useData } from '../shared/DataContext';
import { WeekBoard } from './WeekBoard';
import { LedPreview } from '../shared/LedPreview';

export function ManagePage() {
  const { projectCode = '' } = useParams();
  const [search] = useSearchParams();
  const key = search.get('k') ?? '';
  const data = useData();
  const [project, setProject] = useState<Project | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [deviceId, setDeviceId] = useState('');
  const [draft, setDraft] = useState<DraftPlaylist | null>(null);
  const [selectedId, setSelectedId] = useState('wbgt');
  const [msg, setMsg] = useState('');
  const [showGuides, setShowGuides] = useState(true);
  const [undoCount, setUndoCount] = useState(0);
  const [lift, setLift] = useState<{ id: string; index: number; dy: number; stride: number } | null>(null);
  const history = useRef<DraftPlaylist[]>([]);
  const future = useRef<DraftPlaylist[]>([]);
  const [redoCount, setRedoCount] = useState(0);
  const [folderName, setFolderName] = useState('');
  const [specialDate, setSpecialDate] = useState('');
  const [specialFolder, setSpecialFolder] = useState('f_holiday');
  const listRef = useRef<HTMLDivElement>(null);
  const liftRef = useRef<{ id: string; index: number; dy: number; stride: number; pointerY: number; origin: string[] } | null>(null);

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
      future.current = [];
      setUndoCount(0);
      setRedoCount(0);
      setDraft(await data.getDraft(project.id, deviceId));
    })();
  }, [data, project, deviceId]);

  function commit(next: DraftPlaylist, note: string) {
    if (draft) {
      history.current = [...history.current, structuredClone(draft)].slice(-30);
      future.current = [];
      setUndoCount(history.current.length);
      setRedoCount(0);
    }
    setDraft(next);
    setMsg(note);
  }

  function toggleObservation(id: ObservationElementId) {
    if (!draft) return;
    const current = normalizeObservationIds(draft.observationIds);
    const nextIds = current.includes(id)
      ? current.filter((item) => item !== id)
      : OBSERVATION_ELEMENTS.map((element) => element.id).filter((item) => item === id || current.includes(item));
    const next = structuredClone(draft);
    next.observationIds = nextIds;
    commit(next, current.includes(id) ? '気象観測の項目を外しました' : '気象観測の項目を足しました');
  }

  function patchItem(id: string, patch: Partial<ContentItem>) {
    if (!draft) return;
    const next = structuredClone(draft);
    const item = next.items.find((i) => i.id === id);
    if (!item) return;
    Object.assign(item, patch);
    commit(next, '下書きを更新しました（未公開）');
  }

  function applyQueueOrder(order: string[]) {
    if (!draft) return;
    const next = structuredClone(draft);
    const byId = new Map(next.items.map((item) => [item.id, item]));
    let cursor = 0;
    next.items = next.items.map((item) => {
      if (!isEnabled(item)) return item;
      const id = order[cursor++];
      return byId.get(id) ?? item;
    });
    commit(next, '表示順を変更しました');
  }

  function placeOnDay(folderId: string, weekday: number) {
    if (!draft) return;
    const exists = draft.schedule.some(
      (b) => b.layer !== 'day' && b.folderId === folderId && b.weekdays?.includes(weekday),
    );
    if (exists) {
      setMsg('その曜日には、すでに同じフォルダーがあります');
      return;
    }
    const next = structuredClone(draft);
    next.schedule.push({
      id: `sch_${Date.now()}`,
      folderId,
      priority: 4,
      kind: 'weekday',
      weekdays: [weekday],
      startHm: '07:00',
      endHm: '18:00',
      layer: 'week',
    });
    commit(next, 'フォルダーを曜日に配置しました');
  }

  if (project && (project.lifecycle === 'ended' || !project.manageTokenHint || key !== project.manageTokenHint)) {
    return (
      <main className="page">
        <div className="banner-warn">
          この顧客URLは使えません。案件が終了しているか、秘密の部分が違います。マスターに新しいURLを発行してもらってください。
        </div>
      </main>
    );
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
  function onQueuePointerDown(event: React.PointerEvent<HTMLDivElement>, id: string, index: number) {
    if (event.button !== 0 || playing.length < 2) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const row = event.currentTarget.getBoundingClientRect();
    const rows = listRef.current?.querySelectorAll<HTMLElement>('[data-queue-id]');
    const below = rows?.[index + 1]?.getBoundingClientRect().top;
    const stride = below ? below - row.top : row.height + 8;
    const next = {
      id,
      index,
      dy: 0,
      stride,
      pointerY: event.clientY,
      origin: playing.map((item) => item.id),
    };
    liftRef.current = next;
    setLift({ id, index, dy: 0, stride });
  }

  function onQueuePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const current = liftRef.current;
    if (!current) return;
    current.dy = event.clientY - current.pointerY;
    setLift({ id: current.id, index: current.index, dy: current.dy, stride: current.stride });
  }

  function onQueuePointerUp() {
    const current = liftRef.current;
    liftRef.current = null;
    setLift(null);
    if (!current || current.stride <= 0) return;
    const shift = Math.round(current.dy / current.stride);
    const to = Math.max(0, Math.min(current.origin.length - 1, current.index + shift));
    if (to === current.index) return;
    const order = [...current.origin];
    const [moved] = order.splice(current.index, 1);
    order.splice(to, 0, moved);
    applyQueueOrder(order);
  }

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
        <div className="switch-row" style={{ width: 'auto', marginBottom: 0 }}>
          <span>面境界</span>
          <button
            type="button"
            className={showGuides ? 'switch on' : 'switch'}
            aria-pressed={showGuides}
            aria-label="面境界の表示"
            onClick={() => setShowGuides((value) => !value)}
          >
            <span className="knob" />
          </button>
        </div>
        <button
          type="button"
          className="btn"
          disabled={undoCount === 0}
          onClick={() => {
            const prev = history.current.pop();
            setUndoCount(history.current.length);
            if (draft) {
              future.current = [...future.current, structuredClone(draft)].slice(-30);
              setRedoCount(future.current.length);
            }
            if (prev) setDraft(prev);
            setMsg('元に戻しました');
          }}
        >
          元に戻す
        </button>
        <button
          type="button"
          className="btn"
          disabled={redoCount === 0}
          onClick={() => {
            const next = future.current.pop();
            setRedoCount(future.current.length);
            if (!next || !draft) return;
            history.current = [...history.current, structuredClone(draft)].slice(-30);
            setUndoCount(history.current.length);
            setDraft(next);
            setMsg('やり直しました');
          }}
        >
          やり直す
        </button>
        {device && (
          <Link className="btn" to={device.playerPath}>
            プレイヤー
          </Link>
        )}
      </div>

      <div className="editor">
        <section className="card content-card">
          <h2>コンテンツ</h2>
          <p className="muted">一覧の完成品です。デザインと判定閾値は変更できません。</p>
          <div className="content-scroll">
            {draft?.items.map((item, index) => {
              const on = isEnabled(item);
              const previous = draft.items[index - 1];
              const heading = item.group && item.group !== previous?.group ? item.group : null;
              return (
                <div key={item.id}>
                  {heading && <div className="group-label">{heading}</div>}
                  <div className={selectedId === item.id ? 'state-row selected' : 'state-row'}>
                    <button type="button" className="switch-name" onClick={() => setSelectedId(item.id)}>
                      {item.label}
                    </button>
                    <button
                      type="button"
                      className={on ? 'switch on' : 'switch'}
                      aria-pressed={on}
                      aria-label={`${item.label}を${on ? 'オフ' : 'オン'}にする`}
                      onClick={() => patchItem(item.id, { enabled: !on })}
                    >
                      <span className="knob" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card">
          <h2>プレビュー</h2>
          {selected ? (
            <LedPreview
              contentId={selected.id}
              faces={faces}
              showGuides={showGuides}
              observationIds={draft?.observationIds}
            />
          ) : (
            <p className="muted">項目がありません。</p>
          )}
          <p className="muted">実表示 {width}×128。枠に合わせて拡大。WBGT色は稼働中キューブと同じ段階色です。数値は架空です。</p>
          <h3>公開キュー</h3>
          <p className="muted">行をつかんでドラッグすると、順番が入れ替わります。</p>
          <div
            className="queue-list"
            ref={listRef}
            onPointerMove={onQueuePointerMove}
            onPointerUp={onQueuePointerUp}
            onPointerCancel={onQueuePointerUp}
          >
            {playing.map((item, index) => {
              const target = lift
                ? Math.max(0, Math.min(playing.length - 1, lift.index + Math.round(lift.dy / lift.stride)))
                : index;
              let offset = 0;
              if (lift && item.id === lift.id) offset = lift.dy;
              else if (lift && lift.index < target && index > lift.index && index <= target) offset = -lift.stride;
              else if (lift && target < lift.index && index < lift.index && index >= target) offset = lift.stride;
              return (
                <div
                  key={item.id}
                  className={lift?.id === item.id ? 'queue-row dragging' : 'queue-row'}
                  role="button"
                  aria-label={`${index + 1} ${item.label} をドラッグ`}
                  data-queue-id={item.id}
                  style={{
                    transform: `translateY(${offset}px)`,
                    zIndex: lift?.id === item.id ? 3 : 1,
                    transition: lift?.id === item.id ? 'none' : 'transform 140ms ease',
                  }}
                  onPointerDown={(event) => onQueuePointerDown(event, item.id, index)}
                >
                  <span className="queue-grip" aria-hidden="true" />
                  <span className="queue-label">
                    {index + 1}. {item.label}（{item.seconds}秒）
                  </span>
                </div>
              );
            })}
          </div>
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
              {selected.id === 'observation' && (
                <>
                  <h3>気象観測の項目</h3>
                  <p className="muted">
                    標準は9項目です。スイッチで減らせます。オフにした項目は、オンにすると戻ります。
                  </p>
                  {OBSERVATION_ELEMENTS.map((element) => {
                    const on = normalizeObservationIds(draft?.observationIds).includes(element.id);
                    return (
                      <div key={element.id} className="state-row">
                        <span>{element.label}</span>
                        <button
                          type="button"
                          className={on ? 'switch on' : 'switch'}
                          aria-pressed={on}
                          aria-label={`${element.label}を${on ? '外す' : '足す'}`}
                          onClick={() => toggleObservation(element.id)}
                        >
                          <span className="knob" />
                        </button>
                      </div>
                    );
                  })}
                </>
              )}
            </>
          ) : (
            <p className="muted">項目がありません。</p>
          )}
          <p className="muted">版 r{draft?.revision ?? '—'} / 公開 r{draft?.publishedRevision ?? 'なし'}</p>
        </section>
      </div>

      <section className="card week-card" style={{ marginTop: 12 }}>
        <h2>週間配信</h2>
        <p className="muted">フォルダー単位で曜日に置きます。中身を1件ずつ登録し直す必要はありません。</p>
        {draft && (
          <>
            <div className="row">
              <div className="field">
                <label>新しいフォルダー</label>
                <input value={folderName} onChange={(e) => setFolderName(e.target.value)} placeholder="例: 安全大会" />
              </div>
              <button
                type="button"
                className="btn"
                disabled={!folderName.trim()}
                onClick={() => {
                  const next = structuredClone(draft);
                  const id = `f_${Date.now()}`;
                  next.folders.push({
                    id,
                    name: folderName.trim(),
                    parentId: null,
                    itemIds: [],
                    color: '#5b6b8a',
                  });
                  setFolderName('');
                  setSpecialFolder(id);
                  commit(next, 'フォルダーを追加しました');
                }}
              >
                フォルダーを追加
              </button>
            </div>
            <WeekBoard draft={draft} onPlace={placeOnDay} />
            <div className="row" style={{ marginTop: 12 }}>
              <div className="field">
                <label>特別日</label>
                <input type="date" value={specialDate} onChange={(e) => setSpecialDate(e.target.value)} />
              </div>
              <div className="field">
                <label>その日のフォルダー</label>
                <select value={specialFolder} onChange={(e) => setSpecialFolder(e.target.value)}>
                  {draft.folders.map((folder) => (
                    <option key={folder.id} value={folder.id}>
                      {folder.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className="btn"
                disabled={!specialDate || !specialFolder}
                onClick={() => {
                  const next = structuredClone(draft);
                  next.schedule.push({
                    id: `sp_${Date.now()}`,
                    folderId: specialFolder,
                    priority: 3,
                    kind: 'special',
                    startHm: '00:00',
                    endHm: '24:00',
                    dateFrom: specialDate,
                    dateTo: specialDate,
                    layer: 'week',
                  });
                  commit(next, `${specialDate} を特別日にしました`);
                }}
              >
                特別日を追加
              </button>
            </div>
            <ul className="muted">
              {draft.schedule
                .filter((block) => block.kind === 'special')
                .map((block) => (
                  <li key={block.id}>
                    {block.dateFrom} {draft.folders.find((folder) => folder.id === block.folderId)?.name ?? block.folderId}
                  </li>
                ))}
            </ul>
          </>
        )}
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
