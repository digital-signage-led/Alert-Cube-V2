import { createMockAdapter } from './mockAdapter';
import type { DataPort } from './types';

/**
 * Environment switch — PHASE01 uses mock only.
 * ApiDataAdapter will be added in PHASE02 without rewriting screens.
 */
export function getDataPort(): DataPort {
  const mode = import.meta.env.VITE_DATA_MODE || 'mock';
  if (mode === 'api') {
    console.warn('[AlertCubeV2] ApiDataAdapter is not implemented yet. Falling back to mock.');
  }
  return createMockAdapter();
}

export type { DataPort } from './types';
