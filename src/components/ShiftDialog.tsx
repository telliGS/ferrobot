import { useEffect, useId, useRef } from 'react';
import s from './ShiftDialog.module.css';
import p from '../styles/page.module.css';
import { paymentMethods, type Sale } from '../data/sale';
import { count, money, shortDate, time } from '../lib/format';
import { totalsOf } from '../store/selectors';

type ShiftDialogProps = {
  seller: string;
  /** Ventas de hoy del vendedor logueado, más reciente primero. */
  sales: Sale[];
  onClose: () => void;
};

/**
 * "Mi turno": control de caja del vendedor durante el día.
 * Mismo corte que el cierre de caja del backend: ventas de hoy a su nombre,
 * con totales y desglose por forma de pago.
 */
export function ShiftDialog({ seller, sales, onClose }: ShiftDialogProps) {
  const id = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const now = new Date();
  const totals = totalsOf(sales);
  const payments = paymentMethods.map((method) => {
    const matching = sales.filter((sale) => sale.payment === method.id);
    return {
      ...method,
      count: matching.length,
      total: matching.reduce((sum, sale) => sum + sale.total, 0),
    };
  });
  const maxPayment = Math.max(...payments.map((method) => method.total), 1);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled])');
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

  return (
    <div
      className={p.backdrop}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className={`${p.dialog} ${s.dialog}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-text`}
      >
        <header className={p.dialogHead}>
          <div>
            <p className={p.kicker}>Control de caja · turno de hoy</p>
            <h2 className={p.dialogTitle} id={`${id}-title`}>
              Mi turno
            </h2>
            <p className={p.dialogText} id={`${id}-text`}>
              {seller} · {shortDate(now)}. Ventas registradas hoy a tu nombre.
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className={p.close}
            onClick={onClose}
            aria-label="Cerrar mi turno"
          >
            ×
          </button>
        </header>

        <div className={p.dialogBody}>
          <dl className={s.summary}>
            <div className={s.summaryItem}>
              <dt>Ventas</dt>
              <dd>{count(totals.tickets)}</dd>
            </div>
            <div className={s.summaryItem}>
              <dt>Artículos</dt>
              <dd>{count(totals.items)}</dd>
            </div>
            <div className={s.summaryItem}>
              <dt>Ticket promedio</dt>
              <dd>{money(totals.averageTicket)}</dd>
            </div>
            <div className={s.summaryItem}>
              <dt>Total del turno</dt>
              <dd className={s.total}>{money(totals.revenue)}</dd>
            </div>
          </dl>

          <div className={s.breakdown} aria-label="Desglose por forma de pago">
            {payments.map((method) => (
              <div key={method.id} className={s.breakdownRow}>
                <span className={s.breakdownLabel}>{method.label}</span>
                <span className={s.breakdownTrack} aria-hidden="true">
                  <span
                    className={s.breakdownFill}
                    style={{ width: `${(method.total / maxPayment) * 100}%` }}
                  />
                </span>
                <span className={s.breakdownValue}>
                  {money(method.total)}
                  <span className={s.breakdownCount}>{count(method.count)} comp.</span>
                </span>
              </div>
            ))}
          </div>

          {sales.length === 0 ? (
            <div className={s.empty}>
              <p className={s.emptyTitle}>Todavía no hay ventas en tu turno</p>
              <p className={s.emptyText}>
                Cuando cobres en el mostrador, el comprobante aparece acá y suma al total
                del día.
              </p>
            </div>
          ) : (
            <div className={s.tableWrap}>
              <table className={p.table}>
                <thead>
                  <tr>
                    <th scope="col">Hora</th>
                    <th scope="col">Comprobante</th>
                    <th scope="col">Pago</th>
                    <th scope="col" className={p.num}>
                      Artículos
                    </th>
                    <th scope="col" className={p.num}>
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sales.map((sale) => (
                    <tr key={sale.number}>
                      <td className={p.mono}>{time(new Date(sale.at))}</td>
                      <td className={p.mono}>{sale.number}</td>
                      <td>
                        {paymentMethods.find((method) => method.id === sale.payment)?.label ??
                          sale.payment}
                      </td>
                      <td className={p.num}>
                        {count(sale.lines.reduce((sum, line) => sum + line.qty, 0))}
                      </td>
                      <td className={`${p.num} ${p.strong}`}>{money(sale.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <footer className={`${p.dialogFoot} ${s.foot}`}>
          <span className={s.footNote}>Datos de la demo en memoria · se reinicia cada día</span>
          <button type="button" className={p.button} onClick={onClose}>
            Volver al mostrador
          </button>
        </footer>
      </div>
    </div>
  );
}
