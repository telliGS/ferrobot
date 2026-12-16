import { money } from '../lib/format';
import type { StoreState } from '../store/types';

/**
 * Registro de actividad del Tablero ADMIN.
 *
 * Los ingresos de sesión son ficticios (la demo no tiene servidor que audite
 * accesos). Las ventas, los movimientos de stock y las copias se derivan del
 * estado vivo del store, así el panel refleja lo que se hace en la sesión.
 */

export type ActivityKind = 'sesion' | 'venta' | 'stock' | 'respaldo';

export type ActivityEntry = {
  id: string;
  /** ISO 8601. */
  at: string;
  kind: ActivityKind;
  actor: string;
  text: string;
};

const NOW = Date.now();
const hoursAgo = (hours: number): string => new Date(NOW - hours * 3_600_000).toISOString();

export const sessionActivity: ActivityEntry[] = [
  {
    id: 'a-sesion-1',
    at: hoursAgo(0.3),
    kind: 'sesion',
    actor: 'Guillermo Telli',
    text: 'Ingreso de sesión · Administración',
  },
  {
    id: 'a-sesion-2',
    at: hoursAgo(1.6),
    kind: 'sesion',
    actor: 'Lucía Fernández',
    text: 'Ingreso de sesión · Mostrador',
  },
  {
    id: 'a-sesion-3',
    at: hoursAgo(5.4),
    kind: 'sesion',
    actor: 'admin',
    text: 'Ingreso fallido · contraseña incorrecta',
  },
  {
    id: 'a-sesion-4',
    at: hoursAgo(25.5),
    kind: 'sesion',
    actor: 'Lucía Fernández',
    text: 'Cierre de turno · 2 ventas',
  },
];

export function buildActivity(state: StoreState): ActivityEntry[] {
  const index = new Map<string, { product: string; variant: string }>();
  for (const product of state.products) {
    for (const variant of product.variants) {
      index.set(variant.id, { product: product.name, variant: variant.label });
    }
  }

  const entries: ActivityEntry[] = [...sessionActivity];

  for (const sale of state.sales) {
    const items = sale.lines.reduce((sum, line) => sum + line.qty, 0);
    entries.push({
      id: `a-venta-${sale.number}`,
      at: sale.at,
      kind: 'venta',
      actor: sale.seller,
      text: `Venta ${sale.number} · ${money(sale.total)} · ${items} art.`,
    });
  }

  for (const movement of state.movements) {
    if (movement.type === 'venta') continue;
    const item = index.get(movement.variantId);
    const label = item ? `${item.product} · ${item.variant}` : 'Variante eliminada';
    const action =
      movement.type === 'entrada'
        ? 'Ingreso'
        : movement.type === 'salida'
          ? 'Salida'
          : movement.qty > 0
            ? 'Ajuste positivo'
            : 'Ajuste';
    entries.push({
      id: `a-mov-${movement.id}`,
      at: movement.at,
      kind: 'stock',
      actor: movement.user,
      text: `${action} de ${Math.abs(movement.qty)} u. · ${label} · ${movement.reason}`,
    });
  }

  for (const backup of state.backups) {
    entries.push({
      id: `a-bk-${backup.id}`,
      at: backup.at,
      kind: 'respaldo',
      actor: backup.kind === 'manual' ? 'Administración' : 'Sistema',
      text: `Copia ${backup.kind} · ${backup.note}`,
    });
  }

  return entries.sort((left, right) => right.at.localeCompare(left.at));
}
