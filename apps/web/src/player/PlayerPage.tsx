import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { isEnabled, wbgtBand } from '@domain/contents';
import type { Device, DraftPlaylist } from '@domain/types';
import { useData } from '../shared/DataContext';

export function PlayerPage() {
  const { deviceCode = '' } = useParams();
  const data = useData();
  const [device, setDevice] = useState<Device | null>(null);
  const [playlist, setPlaylist] = useState<DraftPlaylist | null>(null);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    void (async () => {
      const devices = await data.listDevices();
      const d = devices.find((x) => x.code === deviceCode) ?? null;
      setDevice(d);
      setPlaylist(await data.getPublished(deviceCode));
      setIdx(0);
    })();
  }, [data, deviceCode]);

  const items = (playlist?.items ?? []).filter(isEnabled);
  const band = wbgtBand(29);
  const current = items[idx] ?? null;

  useEffect(() => {
    if (!current) return;
    const t = window.setTimeout(() => {
      setIdx((v) => (items.length ? (v + 1) % items.length : 0));
    }, current.seconds * 1000);
    return () => window.clearTimeout(t);
  }, [current, items.length]);

  const faces = device?.faces ?? 4;
  const width = useMemo(() => {
    if (device?.resolution.startsWith('640')) return 640;
    return 512;
  }, [device]);

  return (
    <main className="page">
      <h1 style={{ marginTop: 0 }}>プレイヤー · {deviceCode}</h1>
      <p className="muted">
        編集不可。公開版のみ表示。端末差分検証・切替は PHASE02（本画面は再生シミュレーション）。
        {playlist?.publishedRevision != null
          ? ` 公開版 r${playlist.publishedRevision}`
          : ' 公開版なし（デフォルト模擬）'}
      </p>
      {!device && <div className="banner-warn">架空機器マスタに存在しません。</div>}
      <div className="led-stage" style={{ maxWidth: width, marginBottom: 12 }}>
        <div className="led-canvas" style={{ gridTemplateColumns: `repeat(${faces}, 1fr)`, width }}>
          {Array.from({ length: faces }).map((_, i) => (
            <div
              key={i}
              className="led-face"
              style={{
                  background:
                  current?.id === 'wbgt' || current?.id === 'wbgt-i18n' ? band.bg : '#102018',
                  color: current?.id === 'wbgt' || current?.id === 'wbgt-i18n' ? band.fg : '#d7efe2',
                borderRight: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              {current ? (
                <>
                  <div style={{ fontSize: 10, opacity: 0.7 }}>FACE {i + 1}</div>
                  <div style={{ fontWeight: 700, fontSize: 12 }}>{current.label}</div>
                  <div style={{ fontSize: 10 }}>{current.seconds}s</div>
                </>
              ) : (
                'NO CONTENT'
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <h2>再生キュー</h2>
        <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
          {items.map((it, i) => (
            <li key={it.id} style={{ fontWeight: i === idx ? 700 : 400 }}>
              {it.label}（{it.seconds}s）{it.kind === 'standard' ? '·標準' : '·案件'}
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}

