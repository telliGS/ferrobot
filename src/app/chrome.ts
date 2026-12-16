import { createContext, useContext } from 'react';
import type { SessionUser } from '../store/types';

export type Route =
  | 'pos'
  | 'dashboard'
  | 'inventory'
  | 'reports'
  | 'backups'
  | 'staff'
  | 'help';

export type PosReveal = {
  productId: string;
  variantId: string;
  productCode: string;
};

export type ChromeValue = {
  route: Route;
  navigate: (route: Route) => void;
  user: SessionUser;
  logout: () => void;
  assistantOpen: boolean;
  toggleAssistant: () => void;
  closeAssistant: () => void;
  /** Abre Inventario con una búsqueda puesta, desde una alerta del tablero. */
  openInventoryFor: (query: string) => void;
  /** Abre Inventario con el alta de producto ya iniciada, desde el Tablero. */
  openNewProduct: () => void;
};

export const ChromeContext = createContext<ChromeValue | null>(null);

export function useChrome(): ChromeValue {
  const value = useContext(ChromeContext);
  if (!value) throw new Error('useChrome debe usarse dentro de <ChromeContext>');
  return value;
}
