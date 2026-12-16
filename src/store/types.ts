import type { Product } from '../data/catalog';
import type { PaymentMethod, Sale } from '../data/sale';

export type Role = 'administrador' | 'vendedor';

export type SessionUser = {
  id: string;
  name: string;
  role: Role;
  username: string;
  password: string;
  initials: string;
};

/** Empleado de la demo: los datos de sesión más el estado de alta/baja. */
export type StaffMember = SessionUser & {
  active: boolean;
};

export type TicketLine = {
  variantId: string;
  qty: number;
  /** Precio congelado al agregar. Ver D-20 en docs/decisiones.md. */
  unitPrice: number;
};

export type MovementType = 'entrada' | 'salida' | 'ajuste' | 'venta';

export type Movement = {
  id: string;
  /** ISO 8601. */
  at: string;
  productId: string;
  variantId: string;
  type: MovementType;
  /** Positivo para entradas; negativo para salidas, ventas y mermas. */
  qty: number;
  reason: string;
  user: string;
};

export type Supplier = {
  id: string;
  name: string;
  contact: string;
  phone: string;
  email: string;
  category: string;
  leadDays: number;
};

export type BackupRecord = {
  id: string;
  /** ISO 8601. */
  at: string;
  sizeKb: number;
  kind: 'automática' | 'manual';
  status: 'ok' | 'parcial';
  note: string;
};

export type StoreState = {
  products: Product[];
  sales: Sale[];
  movements: Movement[];
  suppliers: Supplier[];
  backups: BackupRecord[];
  staff: StaffMember[];
  /** Nota de venta en curso: sobrevive a la navegación entre módulos. */
  ticket: TicketLine[];
  payment: PaymentMethod;
  nextSequence: number;
  /** Último comprobante emitido; se muestra una sola vez, al cobrar. */
  lastSale: Sale | null;
};
