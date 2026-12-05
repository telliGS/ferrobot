import { products } from './catalog';
import type { PaymentMethod, Sale, SaleLine } from './sale';
import { receiptNumber } from '../lib/format';
import type { BackupRecord, Movement } from '../store/types';

/**
 * Historial ficticio para que los módulos de reportes, alertas y movimientos
 * tengan algo que mostrar desde el primer arranque. Las fechas se calculan
 * respecto del momento de abrir la app para que la demo siempre tenga
 * "ventas de hoy" y "últimos 7 días".
 */

const NOW = Date.now();

const hoursAgo = (hours: number): string => new Date(NOW - hours * 3_600_000).toISOString();

type SaleEntry = [variantId: string, qty: number];

const entryByVariant = new Map(
  products.flatMap((product) =>
    product.variants.map((variant) => [variant.id, { product, variant }] as const),
  ),
);

function makeLine([variantId, qty]: SaleEntry): SaleLine | null {
  const entry = entryByVariant.get(variantId);
  if (!entry) return null;

  return {
    productId: entry.product.id,
    variantId: entry.variant.id,
    productName: entry.product.name,
    variantLabel: entry.variant.label,
    qty,
    unitPrice: entry.variant.price,
  };
}

function makeSale(
  sequence: number,
  at: string,
  payment: PaymentMethod,
  entries: SaleEntry[],
  seller: string,
): Sale {
  const lines = entries.map(makeLine).filter((line): line is SaleLine => Boolean(line));

  return {
    number: receiptNumber(sequence),
    at,
    lines,
    total: lines.reduce((sum, line) => sum + line.unitPrice * line.qty, 0),
    payment,
    seller,
  };
}

export const initialSales: Sale[] = [
  makeSale(
    42,
    hoursAgo(1.5),
    'efectivo',
    [
      ['v-clavo-2', 100],
      ['v-tar-8', 100],
      ['v-tor-82', 50],
    ],
    'Lucía Fernández',
  ),
  makeSale(
    41,
    hoursAgo(4),
    'tarjeta',
    [
      ['v-lla-13', 1],
      ['v-cin-5', 1],
      ['v-sel-b500', 2],
    ],
    'Lucía Fernández',
  ),
  makeSale(
    40,
    hoursAgo(26),
    'transferencia',
    [
      ['v-tal-650', 1],
      ['v-bul-38', 20],
    ],
    'Lucía Fernández',
  ),
  makeSale(
    39,
    hoursAgo(50),
    'efectivo',
    [
      ['v-peg-500', 2],
      ['v-ara-38', 100],
      ['v-tue-38', 100],
    ],
    'Lucía Fernández',
  ),
  makeSale(
    38,
    hoursAgo(74),
    'tarjeta',
    [
      ['v-mar-2', 1],
      ['v-clavo-3', 50],
    ],
    'Lucía Fernández',
  ),
  makeSale(
    37,
    hoursAgo(98),
    'efectivo',
    [
      ['v-tor-103', 30],
      ['v-tar-10', 200],
    ],
    'Lucía Fernández',
  ),
  makeSale(
    36,
    hoursAgo(122),
    'transferencia',
    [
      ['v-lla-17', 2],
      ['v-cin-8', 1],
    ],
    'Lucía Fernández',
  ),
  makeSale(
    35,
    hoursAgo(146),
    'efectivo',
    [
      ['v-sel-t500', 1],
      ['v-peg-1', 1],
    ],
    'Lucía Fernández',
  ),
];

const saleMovements: Movement[] = initialSales.flatMap((sale) =>
  sale.lines.map((line, index) => ({
    id: `m-${sale.number}-${index}`,
    at: sale.at,
    productId: line.productId,
    variantId: line.variantId,
    type: 'venta' as const,
    qty: -line.qty,
    reason: `Venta ${sale.number}`,
    user: sale.seller,
  })),
);

const manualMovements: Movement[] = [
  {
    id: 'm-entrada-1',
    at: hoursAgo(24 * 21),
    productId: 'p-clavo',
    variantId: 'v-clavo-1',
    type: 'entrada',
    qty: 1000,
    reason: 'Compra a Fijaciones del Litoral',
    user: 'Guillermo Telli',
  },
  {
    id: 'm-entrada-2',
    at: hoursAgo(24 * 18),
    productId: 'p-tornillo',
    variantId: 'v-tor-81',
    type: 'entrada',
    qty: 600,
    reason: 'Reposición de proveedor',
    user: 'Guillermo Telli',
  },
  {
    id: 'm-entrada-3',
    at: hoursAgo(24 * 15),
    productId: 'p-tarugo',
    variantId: 'v-tar-8',
    type: 'entrada',
    qty: 1500,
    reason: 'Compra a Fijaciones del Litoral',
    user: 'Guillermo Telli',
  },
  {
    id: 'm-salida-1',
    at: hoursAgo(24 * 10),
    productId: 'p-clavo',
    variantId: 'v-clavo-1',
    type: 'salida',
    qty: -120,
    reason: 'Merma por humedad',
    user: 'Lucía Fernández',
  },
  {
    id: 'm-ajuste-1',
    at: hoursAgo(24 * 8),
    productId: 'p-llave',
    variantId: 'v-lla-11',
    type: 'ajuste',
    qty: -2,
    reason: 'Recuento físico',
    user: 'Guillermo Telli',
  },
  {
    id: 'm-entrada-4',
    at: hoursAgo(24 * 5),
    productId: 'p-sellador',
    variantId: 'v-sel-b500',
    type: 'entrada',
    qty: 24,
    reason: 'Compra a Pinturerías del Centro',
    user: 'Guillermo Telli',
  },
  {
    id: 'm-entrada-5',
    at: hoursAgo(24 * 3),
    productId: 'p-pegamento',
    variantId: 'v-peg-500',
    type: 'entrada',
    qty: 12,
    reason: 'Compra a Pinturerías del Centro',
    user: 'Guillermo Telli',
  },
  {
    id: 'm-ajuste-2',
    at: hoursAgo(24),
    productId: 'p-tornillo',
    variantId: 'v-tor-103',
    type: 'ajuste',
    qty: -6,
    reason: 'Recuento físico',
    user: 'Guillermo Telli',
  },
];

export const initialMovements: Movement[] = [...saleMovements, ...manualMovements].sort(
  (left, right) => right.at.localeCompare(left.at),
);

export const initialBackups: BackupRecord[] = [
  {
    id: 'b-1',
    at: hoursAgo(3),
    sizeKb: 96,
    kind: 'automática',
    status: 'ok',
    note: 'Cierre diario · catálogo, ventas y movimientos',
  },
  {
    id: 'b-2',
    at: hoursAgo(27),
    sizeKb: 94,
    kind: 'automática',
    status: 'ok',
    note: 'Cierre diario · catálogo, ventas y movimientos',
  },
  {
    id: 'b-3',
    at: hoursAgo(51),
    sizeKb: 91,
    kind: 'automática',
    status: 'ok',
    note: 'Cierre diario · catálogo, ventas y movimientos',
  },
  {
    id: 'b-4',
    at: hoursAgo(24 * 4 + 2),
    sizeKb: 103,
    kind: 'manual',
    status: 'ok',
    note: 'Copia previa a actualización de precios',
  },
  {
    id: 'b-5',
    at: hoursAgo(24 * 6),
    sizeKb: 88,
    kind: 'automática',
    status: 'parcial',
    note: 'Cierre diario · faltó adjuntar proveedores',
  },
];
