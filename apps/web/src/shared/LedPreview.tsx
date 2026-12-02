import { useEffect, useRef, useState } from 'react';
import { OBSERVATION_ELEMENTS, STANDARD_CONTENTS, normalizeObservationIds, wbgtBand } from '@domain/contents';

/** Fictional sample. Not a live observation. */
const SAMPLE_WBGT = 29;
const PLACE = '架空市';

type Panel = {
  bg: string;
  fg: string;
  label: string;
  value: string;
  unit?: string;
  foot?: string;
};

function dark(label: string, value: string, unit?: string, foot = PLACE): Panel {
  return { bg: '#000000', fg: '#ebebeb', label, value, unit, foot };
}

function paint(bg: string, fg: string, label: string, value: string, foot?: string): Panel {
  return { bg, fg, label, value, foot };
}

function clockPanels(now: Date): Panel[] {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const week = ['日', '月', '火', '水', '木', '金', '土'][now.getDay()];
  return [
    dark('時刻', `${hh}:${mm}`),
    dark('日付', `${now.getMonth() + 1}/${now.getDate()}`),
    dark('曜日', week),
    dark('秒', String(now.getSeconds()).padStart(2, '0'), '秒'),
  ];
}

function observationPanels(ids: string[] | undefined): Panel[] {
  const selected = new Set(normalizeObservationIds(ids));
  return OBSERVATION_ELEMENTS.filter((element) => selected.has(element.id)).map((element) =>
    dark(element.short, element.value, 'unit' in element ? element.unit : undefined),
  );
}

function panelsFor(id: string, now: Date, observationIds?: string[]): Panel[] {
  const band = wbgtBand(SAMPLE_WBGT);
  if (id === 'clock') return clockPanels(now);
  if (id === 'observation') return observationPanels(observationIds);
  if (id === 'site-sensor') {
    return [
      dark('天気', '晴'),
      dark('気温', '31', '℃'),
      dark('湿度', '62', '%'),
      dark('降水', '0', 'mm'),
      dark('風速', '3', 'm/s'),
    ];
  }
  if (id === 'wbgt') {
    return [
      paint(band.bg, band.fg, 'WBGT', String(SAMPLE_WBGT), band.label),
      dark('気温', '31', '℃'),
      dark('湿度', '62', '%'),
      paint(band.bg, band.fg, '区分', band.label, PLACE),
    ];
  }
  if (id === 'wbgt-i18n') {
    return [
      paint(band.bg, band.fg, 'WBGT', String(SAMPLE_WBGT), '厳重警戒'),
      paint(band.bg, band.fg, 'EN', String(SAMPLE_WBGT), 'Severe'),
      paint(band.bg, band.fg, 'ID', String(SAMPLE_WBGT), 'Bahaya'),
      paint(band.bg, band.fg, 'VI', String(SAMPLE_WBGT), 'Nguy hiểm'),
    ];
  }
  if (id === 'forecast' || id === 'short-forecast') {
    return [
      paint('#073B68', '#ffffff', 'きょう', '晴', '31 / 22'),
      paint('#073B68', '#ffffff', 'あす', '曇', '29 / 21'),
      paint('#075B9E', '#ffffff', 'あさって', '雨', '26 / 20'),
      paint('#075B9E', '#ffffff', '3日後', '晴', '30 / 21'),
    ];
  }
  if (id === 'rain-radar' || id === 'rain-approach') {
    return [dark('雨雲', '接近なし'), dark('降水', '0', 'mm'), dark('時間', '1h'), dark('地点', PLACE, undefined, '架空')];
  }
  if (id === 'thunder') return [paint('#073B68', '#ffffff', '雷', 'なし', PLACE), dark('距離', '—'), dark('方位', '—'), dark('更新', '架空')];
  if (id === 'typhoon') return [paint('#073B68', '#ffffff', '台風', '発表なし', '架空'), dark('暴風域', '—'), dark('進路', '—'), dark('地点', PLACE)];
  if (id === 'heat-alert') return [paint('#FF7E00', '#ffffff', '熱中症', '警戒', 'アラート'), dark('WBGT', String(SAMPLE_WBGT)), dark('地点', PLACE), dark('出典', '環境省')];
  if (id === 'heat-special') return [paint('#D61914', '#ffffff', '熱中症', '特別', '警戒'), dark('WBGT', String(SAMPLE_WBGT)), dark('地点', PLACE), dark('出典', '環境省')];
  if (id.startsWith('warn-') || id === 'warning') {
    const serious = id.includes('special') || id.includes('danger') || id === 'warn-wind' || id === 'warn-snow';
    const label =
      id === 'warning'
        ? '注意報'
        : id === 'warn-rain-special'
          ? '特別警報'
          : id === 'warn-rain-danger'
            ? '危険警報'
            : id === 'warn-wind'
              ? '強風'
              : id === 'warn-rain'
                ? '大雨'
                : id === 'warn-thunder'
                  ? '雷'
                  : '大雪';
    const bg = serious ? '#E62919' : '#F0C334';
    const fg = serious ? '#ffffff' : '#111111';
    return [paint(bg, fg, label, '発表中', PLACE), paint(bg, fg, '地域', '架空', '架空区'), dark('継続', '—'), dark('出典', '気象庁')];
  }
  if (id === 'quake' || id === 'eew' || id === 'intensity' || id === 'protect' || id === 'elevation') {
    const value = id === 'intensity' ? '—' : id === 'elevation' ? '—' : id === 'protect' ? '身を守る' : 'なし';
    return [
      paint('#B10E12', '#ffffff', id === 'eew' ? '緊急' : '地震', value, '架空'),
      dark('震度', '—'),
      dark('津波', '—'),
      dark('地点', PLACE),
    ];
  }
  if (id.startsWith('sign-') || id === 'freeze-slip' || id === 'freeze-band' || id === 'freeze-text' || id === 'wind-caution') {
    const name = STANDARD_CONTENTS.find((item) => item.id === id)?.label ?? '注意';
    return [
      paint('#f5c518', '#111111', '注意', name, PLACE),
      paint('#111111', '#f5c518', '表示', '完成品', '架空'),
      paint('#f5c518', '#111111', '場所', PLACE),
      dark('出典', '—'),
    ];
  }
  const name = STANDARD_CONTENTS.find((item) => item.id === id)?.label ?? '表示';
  return [paint('#073B68', '#ffffff', '表示', name, PLACE), dark('状態', '完成品'), dark('案件', '架空'), dark('出典', '—')];
}

export function LedPreview({
  contentId,
  faces = 4,
  showGuides = false,
  observationIds,
}: {
  contentId: string;
  faces?: number;
  showGuides?: boolean;
  observationIds?: string[];
}) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (contentId !== 'clock') return;
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [contentId]);

  const faceCount = faces === 5 ? 5 : 4;
  const source = panelsFor(contentId, now, observationIds);
  const flexible = contentId === 'observation';
  const count = flexible ? Math.max(1, source.length) : faceCount;
  const panels = flexible ? (source.length ? source : [dark('観測', 'なし', undefined, '')]) : source.slice(0, count);
  while (panels.length < count) panels.push(dark('—', '—', undefined, ''));
  const width = count * 128;
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.min(2, el.clientWidth / width));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [width]);

  return (
    <div className="led-fit" ref={box}>
      <div className="led-fit-space" style={{ height: 128 * scale }}>
        <div className="led-stage led-flat" style={{ width, transform: `scale(${scale})` }}>
          <div className="led-canvas led-real" style={{ width, gridTemplateColumns: `repeat(${count}, 128px)` }}>
            {panels.map((panel, index) => (
              <div
                key={`${contentId}-${index}`}
                className="led-panel"
                style={{
                  background: panel.bg,
                  color: panel.fg,
                  outline: showGuides ? '1px dashed rgba(255,255,255,0.45)' : undefined,
                }}
              >
                <div className="led-kicker">{panel.label}</div>
                <div className="led-val" style={{ fontSize: panel.value.length > 8 ? 16 : panel.value.length > 4 ? 22 : 36 }}>
                  <span>{panel.value}</span>
                  {panel.unit && <small>{panel.unit}</small>}
                </div>
                <div className="led-foot" style={{ color: '#222' }}>
                  {panel.foot || PLACE}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
