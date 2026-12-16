import type { Product, Variant } from '../data/catalog';
import type { Sale } from '../data/sale';
import type { StockState } from '../lib/search';
import type { Movement } from './types';

export type AlertEntry = {
  product: Product;
  variant: Variant;
  state: Extract<StockState, 'low' | 'out'>;
  /** Unidades que faltan para llegar al mínimo. Mínimo 1 para que se lea. */
  missing: number;
};

export function alertsOf(products: Product[]): AlertEntry[] {
  const result: AlertEntry[] = [];

  for (const product of products) {
    if (product.active === false) continue;
    for (const variant of product.variants) {
      if (variant.stock <= 0) {
        result.push({
          product,
          variant,
          state: 'out',
          missing: Math.max(variant.minStock - variant.stock, 1),
        });
      } else if (variant.stock <= variant.minStock) {
        result.push({
          product,
          variant,
          state: 'low',
          missing: Math.max(variant.minStock - variant.stock, 1),
        });
      }
    }
  }

  return result.sort((left, right) => {
    if (left.state !== right.state) return left.state === 'out' ? -1 : 1;
    return (
      left.variant.stock / Math.max(left.variant.minStock, 1) -
        right.variant.stock / Math.max(right.variant.minStock, 1) ||
      left.product.name.localeCompare(right.product.name, 'es')
    );
  });
}

export type InventoryTotals = {
  products: number;
  variants: number;
  units: number;
  /** A precio de venta: el costo no existe en el MER (D-11). */
  retailValue: number;
  low: number;
  out: number;
  archived: number;
};

export function inventoryTotals(products: Product[]): InventoryTotals {
  const active = products.filter((product) => product.active !== false);
  const variants = active.flatMap((product) => product.variants);

  return {
    products: active.length,
    variants: variants.length,
    units: variants.reduce((sum, variant) => sum + variant.stock, 0),
    retailValue: variants.reduce((sum, variant) => sum + variant.stock * variant.price, 0),
    low: variants.filter((variant) => variant.stock > 0 && variant.stock <= variant.minStock).length,
    out: variants.filter((variant) => variant.stock <= 0).length,
    archived: products.length - active.length,
  };
}

export function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

/** Ventas desde el inicio del día `days - 1` hasta ahora. */
export function salesWithin(sales: Sale[], days: number, now = new Date()): Sale[] {
  const start = startOfDay(now);
  start.setDate(start.getDate() - (days - 1));

  return sales.filter((sale) => {
    const at = new Date(sale.at);
    return !Number.isNaN(at.getTime()) && at >= start;
  });
}

/** Ventas desde el inicio del mes calendario de `now` hasta ahora. */
export function salesThisMonth(sales: Sale[], now = new Date()): Sale[] {
  const start = new Date(now.getFullYear(), now.getMonth(), 1);

  return sales.filter((sale) => {
    const at = new Date(sale.at);
    return !Number.isNaN(at.getTime()) && at >= start && at <= now;
  });
}

export type SalesTotals = {
  revenue: number;
  tickets: number;
  items: number;
  averageTicket: number;
};

export function totalsOf(sales: Sale[]): SalesTotals {
  const revenue = sales.reduce((sum, sale) => sum + sale.total, 0);
  const items = sales.reduce(
    (sum, sale) => sum + sale.lines.reduce((lineSum, line) => lineSum + line.qty, 0),
    0,
  );

  return {
    revenue,
    tickets: sales.length,
    items,
    averageTicket: sales.length > 0 ? revenue / sales.length : 0,
  };
}

export type DayTotal = {
  /** Clave local estable, para usar como key de React. */
  key: string;
  label: string;
  total: number;
  tickets: number;
  isToday: boolean;
};

export function salesByDay(sales: Sale[], days: number, now = new Date()): DayTotal[] {
  const start = startOfDay(now);
  start.setDate(start.getDate() - (days - 1));
  const today = startOfDay(now).getTime();
  const buckets = new Map<string, { total: number; tickets: number }>();

  for (const sale of sales) {
    const at = new Date(sale.at);
    if (Number.isNaN(at.getTime())) continue;
    const day = startOfDay(at);
    if (day < start || day > now) continue;

    const key = day.toISOString().slice(0, 10);
    const bucket = buckets.get(key) ?? { total: 0, tickets: 0 };
    bucket.total += sale.total;
    bucket.tickets += 1;
    buckets.set(key, bucket);
  }

  return Array.from({ length: days }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const key = date.toISOString().slice(0, 10);
    const bucket = buckets.get(key) ?? { total: 0, tickets: 0 };

    return {
      key,
      label: new Intl.DateTimeFormat('es-AR', { weekday: 'short' }).format(date),
      total: bucket.total,
      tickets: bucket.tickets,
      isToday: date.getTime() === today,
    };
  });
}

export type ProductRotation = {
  productId: string;
  productName: string;
  units: number;
  revenue: number;
  share: number;
};

export function productRotation(sales: Sale[]): ProductRotation[] {
  const map = new Map<string, { productName: string; units: number; revenue: number }>();

  for (const sale of sales) {
    for (const line of sale.lines) {
      const entry = map.get(line.productId) ?? {
        productName: line.productName,
        units: 0,
        revenue: 0,
      };
      entry.units += line.qty;
      entry.revenue += line.qty * line.unitPrice;
      map.set(line.productId, entry);
    }
  }

  const total = Array.from(map.values()).reduce((sum, entry) => sum + entry.revenue, 0);

  return Array.from(map.entries())
    .map(([productId, entry]) => ({
      productId,
      productName: entry.productName,
      units: entry.units,
      revenue: entry.revenue,
      share: total > 0 ? entry.revenue / total : 0,
    }))
    .sort((left, right) => right.revenue - left.revenue);
}

export function paymentBreakdown(sales: Sale[]): { payment: Sale['payment']; total: number }[] {
  const map = new Map<Sale['payment'], number>();
  for (const sale of sales) {
    map.set(sale.payment, (map.get(sale.payment) ?? 0) + sale.total);
  }
  return Array.from(map.entries())
    .map(([payment, total]) => ({ payment, total }))
    .sort((left, right) => right.total - left.total);
}

export function movementsOfVariant(movements: Movement[], variantId: string): Movement[] {
  return movements.filter((movement) => movement.variantId === variantId);
}
