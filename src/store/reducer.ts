import { receiptNumber } from '../lib/format';
import type { Product } from '../data/catalog';
import type { BackupRecord, Movement, StaffMember, StoreState, Supplier } from './types';

export type StoreAction =
  | { type: 'ticket/add'; variantId: string }
  | { type: 'ticket/qty'; variantId: string; qty: number }
  | { type: 'ticket/remove'; variantId: string }
  | { type: 'ticket/clear' }
  | { type: 'ticket/payment'; payment: StoreState['payment'] }
  | { type: 'sale/complete'; at: string; seller: string }
  | { type: 'sale/dismiss' }
  | { type: 'product/save'; product: Product; user: string }
  | { type: 'product/archive'; productId: string; user: string }
  | { type: 'supplier/save'; supplier: Supplier }
  | { type: 'staff/save'; member: StaffMember }
  | { type: 'staff/setActive'; memberId: string; active: boolean }
  | { type: 'staff/resetPassword'; memberId: string }
  | { type: 'backup/add'; backup: BackupRecord }
  | {
      type: 'backup/restore';
      products: Product[];
      sales: StoreState['sales'];
      movements: Movement[];
      suppliers: Supplier[];
      nextSequence: number;
    };

function findVariant(products: Product[], variantId: string) {
  for (const product of products) {
    const variant = product.variants.find((item) => item.id === variantId);
    if (variant) return { product, variant };
  }
  return undefined;
}

function movement(
  id: string,
  at: string,
  productId: string,
  variantId: string,
  type: Movement['type'],
  qty: number,
  reason: string,
  user: string,
): Movement {
  return { id, at, productId, variantId, type, qty, reason, user };
}

/**
 * Cambios de stock que produce guardar una ficha de producto.
 * Cada diferencia queda asentada: sin movimiento, el stock digital vuelve a
 * ser una planilla que nadie puede explicar (problema §2.2 del informe).
 */
function stockMovements(
  previous: Product | undefined,
  next: Product,
  at: string,
  user: string,
): Movement[] {
  const result: Movement[] = [];
  const before = new Map(previous?.variants.map((variant) => [variant.id, variant.stock]));

  for (const variant of next.variants) {
    const oldStock = before.get(variant.id);
    const delta = variant.stock - (oldStock ?? 0);
    if (delta === 0) continue;

    const isNew = oldStock === undefined;
    result.push(
      movement(
        `m-edit-${next.id}-${variant.id}-${at}-${result.length}`,
        at,
        next.id,
        variant.id,
        isNew || delta > 0 ? 'entrada' : 'ajuste',
        delta,
        isNew ? 'Alta de variante' : 'Ajuste desde inventario',
        user,
      ),
    );
  }

  return result;
}

export function storeReducer(state: StoreState, action: StoreAction): StoreState {
  switch (action.type) {
    case 'ticket/add': {
      const entry = findVariant(state.products, action.variantId);
      if (!entry || entry.variant.stock <= 0) return state;

      const existing = state.ticket.find((line) => line.variantId === action.variantId);
      if (existing) {
        if (existing.qty >= entry.variant.stock) return state;
        return {
          ...state,
          ticket: state.ticket.map((line) =>
            line.variantId === action.variantId ? { ...line, qty: line.qty + 1 } : line,
          ),
        };
      }

      return {
        ...state,
        ticket: [
          ...state.ticket,
          {
            variantId: action.variantId,
            qty: 1,
            unitPrice: entry.variant.price,
          },
        ],
      };
    }

    case 'ticket/qty': {
      const entry = findVariant(state.products, action.variantId);
      if (!entry) return state;

      const qty = Math.min(Math.max(Math.trunc(action.qty), 0), entry.variant.stock);
      if (qty <= 0) {
        return {
          ...state,
          ticket: state.ticket.filter((line) => line.variantId !== action.variantId),
        };
      }

      return {
        ...state,
        ticket: state.ticket.map((line) =>
          line.variantId === action.variantId ? { ...line, qty } : line,
        ),
      };
    }

    case 'ticket/remove':
      return {
        ...state,
        ticket: state.ticket.filter((line) => line.variantId !== action.variantId),
      };

    case 'ticket/clear':
      return { ...state, ticket: [] };

    case 'ticket/payment':
      return { ...state, payment: action.payment };

    case 'sale/complete': {
      if (state.ticket.length === 0) return state;

      const lines = state.ticket.flatMap((line) => {
        const entry = findVariant(state.products, line.variantId);
        if (!entry) return [];
        return [
          {
            productId: entry.product.id,
            variantId: entry.variant.id,
            productName: entry.product.name,
            variantLabel: entry.variant.label,
            qty: line.qty,
            unitPrice: line.unitPrice,
          },
        ];
      });

      if (lines.length === 0) return state;

      const number = receiptNumber(state.nextSequence);
      const sale = {
        number,
        at: action.at,
        lines,
        total: lines.reduce((sum, line) => sum + line.unitPrice * line.qty, 0),
        payment: state.payment,
        seller: action.seller,
      };
      const sold = new Map(lines.map((line) => [line.variantId, line.qty]));

      return {
        ...state,
        products: state.products.map((product) => ({
          ...product,
          variants: product.variants.map((variant) => {
            const qty = sold.get(variant.id);
            return qty ? { ...variant, stock: Math.max(0, variant.stock - qty) } : variant;
          }),
        })),
        sales: [sale, ...state.sales],
        movements: [
          ...lines.map((line, index) =>
            movement(
              `m-v-${number}-${index}`,
              action.at,
              line.productId,
              line.variantId,
              'venta',
              -line.qty,
              `Venta ${number}`,
              action.seller,
            ),
          ),
          ...state.movements,
        ],
        ticket: [],
        payment: 'efectivo',
        nextSequence: state.nextSequence + 1,
        lastSale: sale,
      };
    }

    case 'sale/dismiss':
      return { ...state, lastSale: null };

    case 'product/save': {
      const at = new Date().toISOString();
      const previous = state.products.find((product) => product.id === action.product.id);
      const product: Product = {
        ...action.product,
        active: action.product.active ?? previous?.active ?? true,
      };
      const changes = stockMovements(previous, product, at, action.user);

      return {
        ...state,
        products: previous
          ? state.products.map((item) => (item.id === product.id ? product : item))
          : [...state.products, product],
        movements: [...changes, ...state.movements],
      };
    }

    case 'product/archive': {
      const target = state.products.find((product) => product.id === action.productId);
      if (!target) return state;

      return {
        ...state,
        products: state.products.map((product) =>
          product.id === action.productId ? { ...product, active: false } : product,
        ),
        ticket: state.ticket.filter(
          (line) => !target.variants.some((variant) => variant.id === line.variantId),
        ),
      };
    }

    case 'supplier/save': {
      const exists = state.suppliers.some((supplier) => supplier.id === action.supplier.id);
      return {
        ...state,
        suppliers: exists
          ? state.suppliers.map((supplier) =>
              supplier.id === action.supplier.id ? action.supplier : supplier,
            )
          : [...state.suppliers, action.supplier],
      };
    }

    case 'staff/save': {
      const exists = state.staff.some((member) => member.id === action.member.id);
      return {
        ...state,
        staff: exists
          ? state.staff.map((member) =>
              member.id === action.member.id ? action.member : member,
            )
          : [...state.staff, action.member],
      };
    }

    case 'staff/setActive':
      return {
        ...state,
        staff: state.staff.map((member) =>
          member.id === action.memberId ? { ...member, active: action.active } : member,
        ),
      };

    case 'staff/resetPassword':
      return {
        ...state,
        staff: state.staff.map((member) =>
          member.id === action.memberId ? { ...member, password: 'demo' } : member,
        ),
      };

    case 'backup/add':
      return { ...state, backups: [action.backup, ...state.backups].slice(0, 20) };

    case 'backup/restore':
      return {
        ...state,
        products: action.products,
        sales: action.sales,
        movements: action.movements,
        suppliers: action.suppliers,
        nextSequence: action.nextSequence,
        ticket: [],
        payment: 'efectivo',
        lastSale: null,
      };

    default:
      return state;
  }
}
