import type { ContentItem } from './types';

/** Finished standard contents. Customers change delivery only, not design or thresholds. */
export const STANDARD_CONTENTS: ContentItem[] = [
  { id: 'clock', label: '時刻', seconds: 8, kind: 'standard', enabled: true },
  { id: 'observation', label: '観測（天気・気温・雨・風）', seconds: 12, kind: 'standard', enabled: true },
  { id: 'wbgt', label: 'WBGT / 暑さ指数', seconds: 12, kind: 'standard', enabled: true },
  { id: 'wbgt-i18n', label: '多言語WBGT', seconds: 12, kind: 'standard', enabled: false },
  { id: 'forecast', label: '予報', seconds: 10, kind: 'standard', enabled: true },
  { id: 'rain-radar', label: '雨雲レーダー', seconds: 10, kind: 'standard', enabled: false },
  { id: 'warning', label: '警報・注意報', seconds: 8, kind: 'standard', enabled: true },
  { id: 'typhoon', label: '台風', seconds: 8, kind: 'standard', enabled: true },
];

export function isEnabled(item: ContentItem): boolean {
  return item.enabled !== false;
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
  return WBGT_BANDS.find((b) => value >= b.min) ?? WBGT_BANDS[WBGT_BANDS.length - 1];
}
