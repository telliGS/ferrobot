import { useMemo, useReducer, type ReactNode } from 'react';
import { StoreContext } from './context';
import { createInitialState } from './initialState';
import { storeReducer } from './reducer';

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(storeReducer, undefined, createInitialState);
  const value = useMemo(() => ({ state, dispatch }), [state]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
