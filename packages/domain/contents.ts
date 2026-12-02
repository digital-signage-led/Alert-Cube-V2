import type { ContentItem } from './types';

function item(id: string, label: string, group: string, enabled = false, seconds = 8): ContentItem {
  return { id, label, seconds, kind: 'standard', enabled, group };
}

/**
 * Sales catalog (コンテンツ一覧). Design and thresholds stay fixed.
 * Only delivery switches start on. The rest are available and off.
 */
export const STANDARD_CONTENTS: ContentItem[] = [
  item('clock', '時刻', '気象・環境', true, 8),
  item('observation', '気象観測', '気象・環境', true, 12),
  item('site-sensor', '気象観測・現場センサー', '気象・環境', false, 12),
  item('rain-radar', '雨雲レーダー', '気象・環境', false, 10),
  item('rain-approach', '雨予報・雨雲接近', '気象・環境', false, 10),
  item('thunder', '雷接近', '気象・環境', false, 8),
  item('forecast', '4日間予報', '気象・環境', true, 10),
  item('typhoon', '台風情報', '気象・環境', true, 8),

  item('wbgt', '暑さ指数（WBGT）', '暑さ指数・熱中症', true, 12),
  item('heat-alert', '熱中症警戒アラート', '暑さ指数・熱中症', false, 8),
  item('heat-special', '熱中症特別警戒アラート', '暑さ指数・熱中症', false, 8),

  item('warning', '警報・注意報', '警報・注意報', true, 8),
  item('warn-rain-special', '大雨特別警報', '警報・注意報', false, 8),
  item('warn-rain-danger', '大雨危険警報', '警報・注意報', false, 8),
  item('warn-wind', '強風警報', '警報・注意報', false, 8),
  item('warn-rain', '大雨注意報', '警報・注意報', false, 8),
  item('warn-thunder', '雷注意報', '警報・注意報', false, 8),
  item('warn-snow', '大雪警報', '警報・注意報', false, 8),

  item('quake', '地震発生', '地震・津波', false, 8),
  item('eew', '緊急地震速報', '地震・津波', false, 8),
  item('intensity', '震度', '地震・津波', false, 8),
  item('protect', '身を守る', '地震・津波', false, 8),
  item('elevation', '海抜（地震発生時）', '地震・津波', false, 8),

  item('wbgt-i18n', '多言語表示', '多言語', false, 12),

  item('sign-fall', '墜落転落', '安全標識', false, 8),
  item('sign-wind', '強風', '安全標識', false, 8),
  item('sign-shock', '感電', '安全標識', false, 8),
  item('sign-pinch', '挟まれ巻き込まれ', '安全標識', false, 8),
  item('sign-fire', '火災', '安全標識', false, 8),
  item('sign-trip', '転倒', '安全標識', false, 8),
  item('sign-machine', '重機接触', '安全標識', false, 8),
  item('sign-falling', '飛来落下', '安全標識', false, 8),
  item('sign-feet', '足元注意', '安全標識', false, 8),
  item('sign-guide', '誘導員の案内に従ってください', '安全標識', false, 8),
  item('sign-stop', '一時停止・左右確認', '安全標識', false, 8),
  item('sign-keepout', '工事関係者以外 立入禁止', '安全標識', false, 8),
  item('sign-path', '通路確保', '安全標識', false, 8),

  item('schedule', '工程表', '現場・工事', false, 10),
  item('news-site', 'ニュース（ホームページ）', '現場・工事', false, 10),
  item('week-work', '1週間の重要工程', '現場・工事', false, 10),
  item('week-safety', '今週の安全ミッション', '現場・工事', false, 10),
  item('greet-morning', '近隣挨拶（朝）', '現場・工事', false, 10),
  item('greet-noon', '近隣挨拶（昼）', '現場・工事', false, 10),
  item('greet-evening', '近隣挨拶（夕）', '現場・工事', false, 10),
  item('gate', '工事車両出入口', '現場・工事', false, 8),
  item('noisy-hours', '音の出る作業時間', '現場・工事', false, 8),
  item('closed', '休工のお知らせ', '現場・工事', false, 8),
  item('safety-first', '安全第一', '現場・工事', false, 8),
  item('work-finished', '作業終了のお知らせ', '現場・工事', false, 8),
  item('work-hours', '本日の作業時間', '現場・工事', false, 8),

  item('short-forecast', 'ウェザーニューズの短時間予報', '外部連携', false, 10),
  item('news-wire', 'ニュース（時事）', '外部連携', false, 10),
  item('ssc', '騒音・振動', '外部連携', false, 10),

  item('freeze-slip', '凍結・スリップ注意（イラスト）', '凍結・強風', false, 8),
  item('freeze-band', '凍結注意（注意帯）', '凍結・強風', false, 8),
  item('freeze-text', '凍結注意（文字表示）', '凍結・強風', false, 8),
  item('wind-caution', '強風注意', '凍結・強風', false, 8),
];

export function isEnabled(item: ContentItem): boolean {
  return item.enabled !== false;
}

/** 気象観測の面。お客様アカウントでは、この一覧から減らす・戻す。 */
export const OBSERVATION_ELEMENTS = [
  { id: 'weather', label: '天気', short: '天気', value: '晴' },
  { id: 'temp', label: '気温（現在）', short: '気温', value: '31', unit: '℃' },
  { id: 'rain', label: '降水量（10分値）', short: '降水', value: '0.0', unit: 'mm' },
  { id: 'wdir', label: '風向', short: '風向', value: '南' },
  { id: 'wind', label: '風速', short: '風速', value: '3', unit: 'm/s' },
  { id: 'humi', label: '湿度', short: '湿度', value: '62', unit: '%' },
  { id: 'pres', label: '気圧', short: '気圧', value: '1013', unit: 'hPa' },
  { id: 'tmaxmin', label: '最高気温 / 最低気温', short: '最高/最低', value: '32/24', unit: '℃' },
  { id: 'gust', label: '最大瞬間風速', short: '瞬間', value: '6.0', unit: 'm/s' },
] as const;

export type ObservationElementId = (typeof OBSERVATION_ELEMENTS)[number]['id'];

const OBSERVATION_ID_SET = new Set<string>(OBSERVATION_ELEMENTS.map((element) => element.id));

/** 未設定は9項目すべて。並びはカタログ順。カタログ外のIDは捨てる。 */
export function normalizeObservationIds(ids: string[] | undefined): ObservationElementId[] {
  const source = ids ?? OBSERVATION_ELEMENTS.map((element) => element.id);
  const seen = new Set<string>();
  const kept: ObservationElementId[] = [];
  for (const id of source) {
    if (!OBSERVATION_ID_SET.has(id) || seen.has(id)) continue;
    seen.add(id);
    kept.push(id as ObservationElementId);
  }
  return OBSERVATION_ELEMENTS.map((element) => element.id).filter((id) => seen.has(id));
}

/** Keep a saved draft, and add catalog rows that were not in it yet. */
export function alignCatalog(items: ContentItem[]): ContentItem[] {
  const catalog = new Map(STANDARD_CONTENTS.map((entry) => [entry.id, entry]));
  const aligned = items.map((entry) => {
    const standard = catalog.get(entry.id);
    if (!standard) return entry;
    return { ...standard, enabled: entry.enabled, seconds: entry.seconds };
  });
  for (const standard of STANDARD_CONTENTS) {
    if (!aligned.some((entry) => entry.id === standard.id)) aligned.push({ ...standard });
  }
  return aligned;
}

/** Production WBGT bands from the live cube. Do not restyle. */
export const WBGT_BANDS = [
  { min: 31, label: '危険', bg: '#D61914', fg: '#ffffff' },
  { min: 28, label: '厳重警戒', bg: '#FF7E00', fg: '#ffffff' },
  { min: 25, label: '警戒', bg: '#FFBE2D', fg: '#111111' },
  { min: 21, label: '注意', bg: '#FFD92D', fg: '#111111' },
  { min: 0, label: 'ほぼ安全', bg: '#308DD8', fg: '#ffffff' },
] as const;

export function wbgtBand(value: number) {
  return WBGT_BANDS.find((band) => value >= band.min) ?? WBGT_BANDS[WBGT_BANDS.length - 1];
}
