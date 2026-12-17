import { useEffect, useRef } from 'react';
import s from './ReceiptSheet.module.css';
import { paymentMethods, type ReceiptData } from '../data/sale';
import { dateTime, money } from '../lib/format';

type ReceiptSheetProps = {
  sale: ReceiptData;
  closeLabel?: string;
  onClose: () => void;
};

/**
 * Comprobante interno de mostrador (remito no fiscal).
 * No es un comprobante fiscal ni se conecta a pasarelas externas de pago ni AFIP.
 */
export function ReceiptSheet({
  sale,
  closeLabel = 'Nueva venta',
  onClose,
}: ReceiptSheetProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
        return;
      }

      if (event.key !== 'Tab' || !dialog) return;

      const focusable = dialog.querySelectorAll<HTMLElement>('button:not([disabled])');
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const payment = paymentMethods.find((method) => method.id === sale.payment)?.label ?? sale.payment;
  const pricing = sale.pricing;

  return (
    <div className={s.backdrop} role="presentation">
      <div
        className={s.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-dialog-title"
        ref={dialogRef}
      >
        <div className={s.sheet} data-receipt-sheet>
          <header className={s.head}>
            <h2 id="receipt-dialog-title" className="sr-only">
              Comprobante interno de venta
            </h2>
            <p className={s.business}>Ferretería POS</p>
            <p className={s.businessMeta}>Comprobante interno de mostrador</p>
            {sale.status === 'ANULADA' && (
              <p className={s.cancelledTag}>COMPROBANTE ANULADO</p>
            )}
          </header>

          <dl className={s.meta}>
            <div className={s.metaRow}>
              <dt>Comprobante</dt>
              <dd>{sale.number}</dd>
            </div>
            <div className={s.metaRow}>
              <dt>Fecha</dt>
              <dd>{dateTime(sale.at)}</dd>
            </div>
            {sale.sellerName && (
              <div className={s.metaRow}>
                <dt>Vendedor</dt>
                <dd>{sale.sellerName}</dd>
              </div>
            )}
            <div className={s.metaRow}>
              <dt>Registro pago</dt>
              <dd>{payment}</dd>
            </div>
          </dl>

          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col" className={s.colQty}>
                  Cant.
                </th>
                <th scope="col">Descripción</th>
                <th scope="col" className={s.colAmount}>
                  Importe
                </th>
              </tr>
            </thead>
            <tbody>
              {sale.lines.map((line) => (
                <tr key={line.key}>
                  <td className={s.colQty}>{line.qty}</td>
                  <td>
                    <span className={s.itemName}>{line.productName}</span>
                    <span className={s.itemMeta}>
                      {line.variantLabel} · {money(line.unitPrice)} c/u
                    </span>
                  </td>
                  <td className={s.colAmount}>{money(line.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <footer className={s.foot}>
            {pricing && (
              <dl className={s.breakdown}>
                {pricing.adjustmentAmount !== 0 && (
                  <>
                    <div className={s.metaRow}>
                      <dt>Subtotal lista</dt>
                      <dd>{money(pricing.subtotalBase)}</dd>
                    </div>
                    <div className={s.metaRow}>
                      <dt>
                        {pricing.adjustmentPct < 0
                          ? `Desc. efectivo (${Math.abs(pricing.adjustmentPct)}%)`
                          : `Recargo (${pricing.adjustmentPct}%)`}
                      </dt>
                      <dd>
                        {pricing.adjustmentAmount < 0 ? '− ' : '+ '}
                        {money(Math.abs(pricing.adjustmentAmount))}
                      </dd>
                    </div>
                  </>
                )}
                {pricing.payment === 'tarjeta' && pricing.installments > 1 && (
                  <div className={s.metaRow}>
                    <dt>Plan interno</dt>
                    <dd>
                      {pricing.installments} cuotas de {money(pricing.installmentAmount)}
                    </dd>
                  </div>
                )}
                {pricing.amountReceived !== null && pricing.change !== null && (
                  <>
                    <div className={s.metaRow}>
                      <dt>Recibido</dt>
                      <dd>{money(pricing.amountReceived)}</dd>
                    </div>
                    <div className={s.metaRow}>
                      <dt>Vuelto</dt>
                      <dd>{money(pricing.change)}</dd>
                    </div>
                  </>
                )}
              </dl>
            )}

            <p className={s.total}>
              <span>Total</span>
              <strong>{money(sale.total)}</strong>
            </p>

            {sale.notes && <p className={s.noteText}>{sale.notes}</p>}

            <p className={s.legal}>
              Documento no válido como factura. Comprobante interno de mostrador, sin
              validez fiscal.
            </p>
          </footer>
        </div>

        <div className={s.actions}>
          <button type="button" className={s.ghost} onClick={() => window.print()}>
            Imprimir
          </button>
          <button type="button" className={s.primary} onClick={onClose} ref={closeRef}>
            {closeLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
