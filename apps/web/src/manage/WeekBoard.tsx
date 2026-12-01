import { useState } from 'react';
import type { DraftPlaylist, FolderNode } from '@domain/types';

const DAYS = [
  { n: 1, label: '月' },
  { n: 2, label: '火' },
  { n: 3, label: '水' },
  { n: 4, label: '木' },
  { n: 5, label: '金' },
  { n: 6, label: '土' },
  { n: 0, label: '日' },
];

const SOURCES = ['f_normal', 'f_tue', 'f_holiday', 'f_safety'];

function minutes(hm: string) {
  if (hm === '24:00') return 24 * 60;
  const [h, m] = hm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function spanLabel(start: string, end: string) {
  const a = start.slice(0, 2);
  const b = end === '24:00' ? '24' : end.slice(0, 2);
  return `${a}〜${b}`;
}

function folderOf(draft: DraftPlaylist, id: string): FolderNode | undefined {
  return draft.folders.find((f) => f.id === id);
}

export function WeekBoard({
  draft,
  onPlace,
}: {
  draft: DraftPlaylist;
  onPlace: (folderId: string, weekday: number) => void;
}) {
  const [day, setDay] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const weekBlocks = draft.schedule.filter((b) => b.layer !== 'day' && b.weekdays && b.weekdays.length > 0);
  const legendIds = [...new Set(weekBlocks.map((b) => b.folderId))];

  if (day !== null) {
    const label = DAYS.find((d) => d.n === day)?.label ?? '';
    const detailed = draft.schedule.filter((b) => b.layer === 'day' && b.weekdays?.includes(day));
    const blocks = (detailed.length > 0 ? detailed : weekBlocks.filter((b) => b.weekdays?.includes(day))).slice().sort((a, b) => minutes(a.startHm) - minutes(b.startHm));
    return (
      <div className="week-board day-board">
        <div className="day-head">
          <button type="button" className="day-back" onClick={() => setDay(null)}>
            週間
          </button>
          <h3>{label}曜日の配信設定</h3>
        </div>
        <div className="day-grid">
          <div className="day-times">
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i} style={{ top: `${(i / 12) * 100}%` }}>
                {String(i * 2).padStart(2, '0')}:00
              </span>
            ))}
          </div>
          <div className="day-lane">
            {blocks.map((block) => {
              const folder = folderOf(draft, block.folderId);
              const top = (minutes(block.startHm) / 1440) * 100;
              const height = ((minutes(block.endHm) - minutes(block.startHm)) / 1440) * 100;
              return (
                <div
                  key={block.id}
                  className="day-block"
                  style={{ top: `${top}%`, height: `${height}%`, background: folder?.color ?? '#3d7ee0' }}
                >
                  <strong>{folder?.name ?? block.folderId}</strong>
                  <span>
                    {block.startHm}〜{block.endHm}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const sources = draft.folders.filter((f) => SOURCES.includes(f.id));

  return (
    <div className="week-board">
      <h3>週間スケジュール</h3>
      <div className="week-grid">
        <div className="week-times">
          {['00:00', '06:00', '12:00', '18:00', '24:00'].map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        <div className="week-main">
          <div className="week-head">
            {DAYS.map((d) => (
              <button key={d.n} type="button" className="week-day" onClick={() => setDay(d.n)}>
                {d.label}
              </button>
            ))}
          </div>
          <div className="week-cols">
            {DAYS.map((d) => (
              <div
                key={d.n}
                className={`week-col${over === d.n ? ' over' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOver(d.n);
                }}
                onDragLeave={() => setOver((cur) => (cur === d.n ? null : cur))}
                onDrop={(e) => {
                  e.preventDefault();
                  setOver(null);
                  const folderId = e.dataTransfer.getData('text/plain');
                  if (folderId) onPlace(folderId, d.n);
                }}
                onClick={() => setDay(d.n)}
              >
                {weekBlocks
                  .filter((b) => b.weekdays?.includes(d.n))
                  .map((block) => {
                    const folder = folderOf(draft, block.folderId);
                    const top = (minutes(block.startHm) / 1440) * 100;
                    const height = ((minutes(block.endHm) - minutes(block.startHm)) / 1440) * 100;
                    return (
                      <div
                        key={block.id}
                        className="week-block"
                        style={{ top: `${top}%`, height: `${height}%`, background: folder?.color ?? '#3d7ee0' }}
                      >
                        <span>{folder?.name ?? '配信'}</span>
                        <small>{spanLabel(block.startHm, block.endHm)}</small>
                      </div>
                    );
                  })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="week-legend">
        {legendIds.map((id) => {
          const folder = folderOf(draft, id);
          return (
            <span key={id}>
              <i style={{ background: folder?.color ?? '#3d7ee0' }} />
              {folder?.name ?? id}
            </span>
          );
        })}
      </div>
      <h3 className="folder-title">登録済み配信フォルダー</h3>
      <div className="folder-list">
        {sources.map((folder) => (
          <div
            key={folder.id}
            className="folder-row"
            role="button"
            tabIndex={0}
            aria-label={`${folder.name} を曜日へドラッグ`}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData('text/plain', folder.id);
              e.dataTransfer.effectAllowed = 'copy';
            }}
          >
            <span className="queue-grip" />
            <i style={{ background: folder.color ?? '#3d7ee0' }} />
            <span>{folder.name}</span>
          </div>
        ))}
      </div>
      <p className="week-note">フォルダーを曜日の列へドラッグすると 07:00〜18:00 に入ります。列を押すとその曜日の時間帯が開きます。</p>
    </div>
  );
}
