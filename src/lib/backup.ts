import type { Product } from '../data/catalog';
import type { Sale } from '../data/sale';
import type { Movement, StoreState, Supplier } from '../store/types';

/**
 * Copia de seguridad del prototipo.
 *
 * No es un dump de MySQL: es el estado completo del frontend en JSON. Sirve
 * para demostrar el flujo (generar, descargar, restaurar) mientras D-27 y el
 * backend sigan abiertos. Cuando exista la API, este archivo se reemplaza por
 * el dump real sin cambiar la pantalla.
 */

export type BackupFile = {
  app: 'ferrobot-pos';
  version: 1;
  at: string;
  data: {
    products: Product[];
    sales: Sale[];
    movements: Movement[];
    suppliers: Supplier[];
    nextSequence: number;
  };
};

export function buildBackup(state: StoreState, at = new Date()): BackupFile {
  return {
    app: 'ferrobot-pos',
    version: 1,
    at: at.toISOString(),
    data: {
      products: state.products,
      sales: state.sales,
      movements: state.movements,
      suppliers: state.suppliers,
      nextSequence: state.nextSequence,
    },
  };
}

export function serializeBackup(backup: BackupFile): string {
  return JSON.stringify(backup, null, 2);
}

export type BackupParseResult =
  | { ok: true; backup: BackupFile }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isProduct(value: unknown): value is Product {
  if (!isRecord(value)) return false;
  if (typeof value.id !== 'string' || typeof value.code !== 'string') return false;
  if (typeof value.name !== 'string' || typeof value.categoryId !== 'string') return false;
  if (value.kind !== 'measure' && value.kind !== 'option') return false;
  if (!Array.isArray(value.variants) || value.variants.length === 0) return false;

  return value.variants.every(
    (variant) =>
      isRecord(variant) &&
      typeof variant.id === 'string' &&
      typeof variant.label === 'string' &&
      typeof variant.price === 'number' &&
      typeof variant.stock === 'number' &&
      typeof variant.minStock === 'number',
  );
}

function isSale(value: unknown): value is Sale {
  return (
    isRecord(value) &&
    typeof value.number === 'string' &&
    typeof value.at === 'string' &&
    typeof value.total === 'number' &&
    Array.isArray(value.lines)
  );
}

function isMovement(value: unknown): value is Movement {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.at === 'string' &&
    typeof value.variantId === 'string' &&
    typeof value.qty === 'number'
  );
}

function isSupplier(value: unknown): value is Supplier {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string'
  );
}

export function parseBackup(text: string): BackupParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'El archivo no es JSON válido.' };
  }

  if (!isRecord(raw)) return { ok: false, error: 'El archivo no tiene la forma esperada.' };
  if (raw.app !== 'ferrobot-pos') {
    return { ok: false, error: 'No es una copia del sistema (falta la marca ferrobot-pos).' };
  }
  if (raw.version !== 1) {
    return { ok: false, error: `Versión de copia no soportada: ${String(raw.version)}.` };
  }
  if (typeof raw.at !== 'string') {
    return { ok: false, error: 'La copia no indica la fecha en que se generó.' };
  }
  if (!isRecord(raw.data)) return { ok: false, error: 'La copia no contiene datos.' };

  const { products, sales, movements, suppliers, nextSequence } = raw.data;

  if (!Array.isArray(products) || !products.every(isProduct)) {
    return { ok: false, error: 'El catálogo de la copia está incompleto o dañado.' };
  }
  if (!Array.isArray(sales) || !sales.every(isSale)) {
    return { ok: false, error: 'Las ventas de la copia están dañadas.' };
  }
  if (!Array.isArray(movements) || !movements.every(isMovement)) {
    return { ok: false, error: 'Los movimientos de la copia están dañados.' };
  }
  if (!Array.isArray(suppliers) || !suppliers.every(isSupplier)) {
    return { ok: false, error: 'Los proveedores de la copia están dañados.' };
  }
  if (typeof nextSequence !== 'number' || !Number.isFinite(nextSequence) || nextSequence < 1) {
    return { ok: false, error: 'El correlativo de comprobantes no es válido.' };
  }

  return {
    ok: true,
    backup: {
      app: 'ferrobot-pos',
      version: 1,
      at: raw.at,
      data: { products, sales, movements, suppliers, nextSequence },
    },
  };
}

/** "96 KB" o "1,2 MB" — para la tabla de copias. */
export function formatSize(sizeKb: number): string {
  if (sizeKb < 1024) return `${Math.max(1, Math.round(sizeKb))} KB`;
  return `${new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 }).format(sizeKb / 1024)} MB`;
}
