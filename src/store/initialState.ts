import { products } from '../data/catalog';
import { initialBackups, initialMovements, initialSales } from '../data/history';
import { initialSuppliers, initialStaff } from '../data/shop';
import type { StoreState } from './types';

/** Copia profunda del catálogo: el store puede vender y ajustar sin tocar el mock. */
function cloneProducts() {
  return products.map((product) => ({
    ...product,
    variants: product.variants.map((variant) => ({ ...variant })),
  }));
}

export function createInitialState(): StoreState {
  return {
    products: cloneProducts(),
    sales: initialSales,
    movements: initialMovements,
    suppliers: initialSuppliers,
    backups: initialBackups,
    staff: initialStaff.map((member) => ({ ...member })),
    ticket: [],
    payment: 'efectivo',
    nextSequence: 43,
    lastSale: null,
  };
}
