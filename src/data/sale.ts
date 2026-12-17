import type { Product, Variant } from './catalog';

export type PaymentMethod = 'efectivo' | 'transferencia' | 'tarjeta';
export type AllowedInstallments = 1 | 3 | 6;

export const paymentMethods: { id: PaymentMethod; label: string }[] = [
  { id: 'efectivo', label: 'Efectivo' },
  { id: 'transferencia', label: 'Transferencia' },
  { id: 'tarjeta', label: 'Tarjeta' },
];

export type PaymentBreakdown = {
  payment: PaymentMethod;
  subtotalBase: number;
  adjustmentPct: number;
  adjustmentAmount: number;
  total: number;
  installments: AllowedInstallments;
  installmentAmount: number;
  amountReceived: number | null;
  change: number | null;
};

export type SaleLine = {
  product: Product;
  variant: Variant;
  qty: number;
  unitPrice: number;
};

export type Sale = {
  number: string;
  at: Date;
  lines: SaleLine[];
  total: number;
  payment: PaymentMethod;
};

export type ReceiptLine = {
  key: string;
  productName: string;
  variantLabel: string;
  qty: number;
  unitPrice: number;
  subtotal: number;
};

/** Comprobante interno de mostrador (remito no fiscal). Sin validez AFIP. */
export type ReceiptData = {
  number: string;
  at: Date;
  payment: PaymentMethod;
  status?: 'CONFIRMADA' | 'ANULADA';
  sellerName?: string;
  notes?: string | null;
  lines: ReceiptLine[];
  total: number;
  pricing?: PaymentBreakdown;
};
