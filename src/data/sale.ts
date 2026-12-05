export type PaymentMethod = 'efectivo' | 'transferencia' | 'tarjeta';

/**
 * PROPUESTA — D-13 está pendiente del grupo.
 * Estas tres formas de pago no están definidas en el informe; se eligen para
 * poder diseñar la pantalla. Cuando el grupo decida, se reemplaza esta lista.
 */
export const paymentMethods: { id: PaymentMethod; label: string }[] = [
  { id: 'efectivo', label: 'Efectivo' },
  { id: 'transferencia', label: 'Transferencia' },
  { id: 'tarjeta', label: 'Tarjeta' },
];

export type SaleLine = {
  productId: string;
  variantId: string;
  /** Se copian al cerrar la venta: el comprobante no depende del catálogo vivo. */
  productName: string;
  variantLabel: string;
  qty: number;
  /**
   * Precio congelado al agregar la línea.
   * El diagrama de clases no guarda precio unitario en DetalleVenta (D-20):
   * esto es exactamente lo que el backend debería persistir.
   */
  unitPrice: number;
};

export type Sale = {
  number: string;
  /** ISO 8601. Se guarda como texto para que la copia de seguridad sea JSON. */
  at: string;
  lines: SaleLine[];
  total: number;
  payment: PaymentMethod;
  seller: string;
};
