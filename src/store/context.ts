import { createContext, type Dispatch } from 'react';
import type { StoreAction } from './reducer';
import type { StoreState } from './types';

export type StoreValue = {
  state: StoreState;
  dispatch: Dispatch<StoreAction>;
};

export const StoreContext = createContext<StoreValue | null>(null);
