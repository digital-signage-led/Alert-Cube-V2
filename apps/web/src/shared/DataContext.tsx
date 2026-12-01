import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { getDataPort, type DataPort } from '../adapters';

const Ctx = createContext<DataPort | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const port = useMemo(() => getDataPort(), []);
  return <Ctx.Provider value={port}>{children}</Ctx.Provider>;
}

export function useData(): DataPort {
  const v = useContext(Ctx);
  if (!v) throw new Error('DataProvider missing');
  return v;
}
