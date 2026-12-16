import s from './DashboardView.module.css';
import p from '../styles/page.module.css';
import { AppShell } from '../components/AppShell';
import { useChrome } from '../app/chrome';
import { buildActivity, type ActivityKind } from '../data/activity';
import { paymentMethods } from '../data/sale';
import { count, dateTime, money, shortDate, time } from '../lib/format';
import { useStore } from '../store/useStore';
import {
  alertsOf,
  inventoryTotals,
  salesByDay,
  salesThisMonth,
  salesWithin,
  totalsOf,
} from '../store/selectors';

const activityLabel: Record<ActivityKind, { text: string; tone?: 'ok' | 'warn' | 'live' }> = {
  sesion: { text: 'sesión' },
  venta: { text: 'venta', tone: 'ok' },
  stock: { text: 'stock', tone: 'warn' },
  respaldo: { text: 'respaldo', tone: 'live' },
};

function activityTime(at: string, now: Date): string {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return '—';
  if (date.toDateString() === now.toDateString()) return time(date);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}`;
}

export function DashboardView() {
  const { state } = useStore();
  const chrome = useChrome();
  const now = new Date();

  const today = totalsOf(salesWithin(state.sales, 1, now));
  const week = totalsOf(salesWithin(state.sales, 7, now));
  const monthSales = salesThisMonth(state.sales, now);
  const month = totalsOf(monthSales);
  const monthName = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(
    now,
  );
  const monthPayments = paymentMethods.map((method) => {
    const sales = monthSales.filter((sale) => sale.payment === method.id);
    return {
      ...method,
      count: sales.length,
      total: sales.reduce((sum, sale) => sum + sale.total, 0),
    };
  });
  const monthPayMax = Math.max(...monthPayments.map((method) => method.total), 1);

  const alerts = alertsOf(state.products);
  const out = alerts.filter((alert) => alert.state === 'out').length;
  const inventory = inventoryTotals(state.products);
  const days = salesByDay(state.sales, 7, now);
  const maxDay = Math.max(...days.map((day) => day.total), 1);
  const recent = state.sales.slice(0, 5);
  const lastBackup = state.backups[0];

  const activity = buildActivity(state).slice(0, 8);

  const variantIndex = new Map<string, { product: string; variant: string }>();
  for (const product of state.products) {
    for (const variant of product.variants) {
      variantIndex.set(variant.id, { product: product.name, variant: variant.label });
    }
  }
  const ingresses = state.movements
    .filter(
      (movement) =>
        movement.type === 'entrada' || (movement.type === 'ajuste' && movement.qty > 0),
    )
    .slice()
    .sort((left, right) => right.at.localeCompare(left.at))
    .slice(0, 6);

  const guide = (
    <>
      <strong>{count(today.tickets)}</strong> ventas hoy ·{' '}
      <strong>{count(alerts.length)}</strong> alertas · {money(inventory.retailValue)} en stock
    </>
  );

  return (
    <AppShell section="Tablero" guide={guide}>
      <div className={p.page}>
        <div className={p.inner}>
          <header className={p.head}>
            <div className={p.headText}>
              <p className={p.kicker}>Resumen de administración · {shortDate(now)}</p>
              <h1 className={p.title}>Tablero ADMIN</h1>
              <p className={p.lead}>
                Caja del mes, respaldo, actividad reciente y lo que falta reponer. Los
                números salen de las ventas, el stock y las copias cargadas en la demo.
              </p>
            </div>
            <div className={p.actions}>
              <button type="button" className={p.ghost} onClick={chrome.openNewProduct}>
                Subir producto
              </button>
              <button type="button" className={p.ghost} onClick={chrome.toggleAssistant}>
                Preguntar a Ferrobot
              </button>
              <button type="button" className={p.button} onClick={() => chrome.navigate('pos')}>
                Abrir POS
              </button>
            </div>
          </header>

          <section
            className={s.backupFlag}
            data-state={lastBackup ? 'ok' : 'warn'}
            aria-label="Estado de las copias de seguridad"
          >
            <div className={s.backupFlagText}>
              <p className={s.backupFlagTitle}>Copias de seguridad · rollback</p>
              <p className={s.backupFlagNote}>
                {lastBackup
                  ? `Última copia: ${dateTime(new Date(lastBackup.at))} · ${
                      lastBackup.status === 'ok' ? 'completa' : 'parcial'
                    }`
                  : 'Todavía no hay ninguna copia registrada.'}
              </p>
            </div>
            <span className={p.tag} data-state={lastBackup ? 'ok' : 'warn'}>
              {lastBackup
                ? `${count(state.backups.length)} ${state.backups.length === 1 ? 'copia' : 'copias'}`
                : 'sin copias'}
            </span>
            <button
              type="button"
              className={p.ghost}
              onClick={() => chrome.navigate('backups')}
            >
              {lastBackup ? 'Abrir Backups' : 'Crear copia'}
            </button>
          </section>

          <section className={p.metricGrid} aria-label="Indicadores principales">
            <article className={p.metric}>
              <p className={p.metricLabel}>Ventas de hoy</p>
              <p className={p.metricValue}>{money(today.revenue)}</p>
              <p className={p.metricNote}>
                {count(today.tickets)} {today.tickets === 1 ? 'comprobante' : 'comprobantes'}
              </p>
            </article>

            <article className={p.metric}>
              <p className={p.metricLabel}>Ticket promedio · 7 días</p>
              <p className={p.metricValue}>{money(week.averageTicket)}</p>
              <p className={p.metricNote}>
                {count(week.items)} artículos · {count(week.tickets)} ventas
              </p>
            </article>

            <article className={p.metric}>
              <p className={p.metricLabel}>Alertas de stock</p>
              <p className={p.metricValue} data-state={out > 0 ? 'danger' : 'warn'}>
                {count(alerts.length)}
              </p>
              <p className={p.metricNote}>
                {count(out)} sin stock · {count(alerts.length - out)} bajo mínimo
              </p>
            </article>

            <article className={p.metric}>
              <p className={p.metricLabel}>Inventario valorizado</p>
              <p className={p.metricValue}>{money(inventory.retailValue)}</p>
              <p className={p.metricNote}>
                {count(inventory.units)} unidades · precio de venta (D-11)
              </p>
            </article>
          </section>

          <div className={`${p.twoCol} ${s.adminCols}`}>
            <section className={p.panel} aria-labelledby="balance-title">
              <div className={p.panelHead}>
                <h2 className={p.panelTitle} id="balance-title">
                  Balance financiero mensual
                </h2>
                <span className={p.panelMeta}>{monthName}</span>
              </div>

              <div className={p.panelBody}>
                <dl className={s.balanceGrid}>
                  <div className={s.balanceItem}>
                    <dt>Ingresos del mes</dt>
                    <dd className={s.balanceStrong}>{money(month.revenue)}</dd>
                  </div>
                  <div className={s.balanceItem}>
                    <dt>Comprobantes</dt>
                    <dd>{count(month.tickets)}</dd>
                  </div>
                  <div className={s.balanceItem}>
                    <dt>Ticket promedio</dt>
                    <dd>{money(month.averageTicket)}</dd>
                  </div>
                  <div className={s.balanceItem}>
                    <dt>Artículos vendidos</dt>
                    <dd>{count(month.items)}</dd>
                  </div>
                </dl>

                <div className={s.breakdown} aria-label="Reparto por forma de pago">
                  {monthPayments.map((method) => (
                    <div key={method.id} className={s.breakdownRow}>
                      <span className={s.breakdownLabel}>{method.label}</span>
                      <span className={s.breakdownTrack} aria-hidden="true">
                        <span
                          className={s.breakdownFill}
                          style={{ width: `${(method.total / monthPayMax) * 100}%` }}
                        />
                      </span>
                      <span className={s.breakdownValue}>
                        {money(method.total)}
                        <span className={s.breakdownCount}>
                          {count(method.count)} comp.
                        </span>
                      </span>
                    </div>
                  ))}
                </div>

                <p className={`${s.panelNote} ${s.panelNoteInset}`}>
                  Ventas del mes en curso. Sin costo ni margen: D-11 sigue abierto y el
                  catálogo de la demo no guarda costo.
                </p>
              </div>

              <div className={s.panelFoot}>
                <button
                  type="button"
                  className={p.ghost}
                  onClick={() => chrome.navigate('reports')}
                >
                  Ver reportes
                </button>
              </div>
            </section>

            <section className={p.panel} aria-labelledby="logs-title">
              <div className={p.panelHead}>
                <h2 className={p.panelTitle} id="logs-title">
                  Logs de actividad
                </h2>
                <span className={p.panelMeta}>sesión · ventas · stock · respaldo</span>
              </div>

              <ul className={s.logList}>
                {activity.map((entry) => {
                  const meta = activityLabel[entry.kind];
                  return (
                    <li key={entry.id} className={s.logRow}>
                      <span className={s.logTime}>{activityTime(entry.at, now)}</span>
                      <span className={`${p.tag} ${s.logKind}`} data-state={meta.tone}>
                        {meta.text}
                      </span>
                      <span className={s.logBody}>
                        <span className={s.logActor}>{entry.actor}</span>
                        <span className={s.logText}>{entry.text}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>

              <p className={s.panelNote}>
                Ingresos de sesión simulados (D-03); ventas, ajustes y copias salen del
                estado actual de la demo.
              </p>
            </section>
          </div>

          <section className={p.section} aria-labelledby="chart-title">
            <div className={p.sectionHead}>
              <h2 className={p.sectionTitle} id="chart-title">
                Últimos 7 días
              </h2>
              <span className={p.sectionMeta}>{money(week.revenue)} facturados</span>
            </div>

            <figure className={s.chartFigure}>
              <div className={s.chart} role="img" aria-label="Ventas de los últimos siete días">
                {days.map((day) => {
                  const height = Math.max((day.total / maxDay) * 100, 2);
                  return (
                    <div key={day.key} className={s.barCol}>
                      <span className={s.barValue}>{day.total > 0 ? money(day.total) : '—'}</span>
                      <span
                        className={s.bar}
                        data-today={day.isToday}
                        data-zero={day.total === 0}
                        style={{ height: `${height}%` }}
                        title={`${day.label}: ${money(day.total)} · ${day.tickets} tickets`}
                      />
                      <span className={s.barLabel} data-today={day.isToday}>
                        {day.isToday ? 'hoy' : day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
              <figcaption className={s.chartCaption}>
                Barra viva = hoy. El alto es proporcional a la facturación diaria; el
                monto está sobre cada barra.
              </figcaption>
            </figure>
          </section>

          <div className={p.twoCol}>
            <section className={p.panel} aria-labelledby="alerts-title">
              <div className={p.panelHead}>
                <h2 className={p.panelTitle} id="alerts-title">
                  Reposición pendiente
                </h2>
                <span className={p.panelMeta}>{count(alerts.length)} variantes</span>
              </div>

              {alerts.length === 0 ? (
                <div className={p.empty}>
                  <p className={p.emptyTitle}>Sin alertas</p>
                  <p className={p.emptyText}>Todo el stock está por encima del mínimo.</p>
                </div>
              ) : (
                <ul className={s.alertList}>
                  {alerts.slice(0, 7).map((alert) => (
                    <li key={alert.variant.id} className={s.alert}>
                      <div className={s.alertText}>
                        <span className={s.alertName}>{alert.product.name}</span>
                        <span className={s.alertMeta}>
                          <span className={p.mono}>{alert.variant.label}</span> ·{' '}
                          {count(alert.variant.stock)} en stock · mínimo{' '}
                          {count(alert.variant.minStock)}
                        </span>
                      </div>
                      <span className={p.tag} data-state={alert.state === 'out' ? 'danger' : 'warn'}>
                        {alert.state === 'out'
                          ? 'sin stock'
                          : `faltan ${count(alert.missing)}`}
                      </span>
                      <button
                        type="button"
                        className={s.alertGo}
                        onClick={() => chrome.openInventoryFor(alert.product.code)}
                        aria-label={`Ver ${alert.product.name} ${alert.variant.label} en inventario`}
                      >
                        Ver
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {alerts.length > 7 && (
                <div className={s.panelFoot}>
                  <button
                    type="button"
                    className={p.ghost}
                    onClick={() => chrome.navigate('inventory')}
                  >
                    Ver las {count(alerts.length)} alertas en Inventario
                  </button>
                </div>
              )}
            </section>

            <section className={p.panel} aria-labelledby="stock-title">
              <div className={p.panelHead}>
                <h2 className={p.panelTitle} id="stock-title">
                  Salud del inventario
                </h2>
                <span className={p.panelMeta}>precio de venta</span>
              </div>
              <dl className={s.stockRows}>
                <div className={s.stockRow}>
                  <dt>Productos activos</dt>
                  <dd>{count(inventory.products)}</dd>
                </div>
                <div className={s.stockRow}>
                  <dt>Variantes</dt>
                  <dd>{count(inventory.variants)}</dd>
                </div>
                <div className={s.stockRow}>
                  <dt>Unidades en stock</dt>
                  <dd>{count(inventory.units)}</dd>
                </div>
                <div className={s.stockRow}>
                  <dt>Bajo mínimo</dt>
                  <dd className={s.warn}>{count(inventory.low)}</dd>
                </div>
                <div className={s.stockRow}>
                  <dt>Sin stock</dt>
                  <dd className={s.danger}>{count(inventory.out)}</dd>
                </div>
                <div className={s.stockRow}>
                  <dt>Valor a precio de venta</dt>
                  <dd className={p.strong}>{money(inventory.retailValue)}</dd>
                </div>
              </dl>
              <p className={s.stockNote}>
                D-11 sigue abierto: el costo real no existe en el MER, así que la
                valorización usa precio de venta.
              </p>
            </section>
          </div>

          <section className={`${p.panel} ${p.section}`} aria-labelledby="ingress-title">
            <div className={p.panelHead}>
              <h2 className={p.panelTitle} id="ingress-title">
                Nuevos ingresos a la base
              </h2>
              <span className={p.panelMeta}>últimas entradas de stock</span>
            </div>

            {ingresses.length === 0 ? (
              <div className={p.empty}>
                <p className={p.emptyTitle}>Sin ingresos registrados</p>
                <p className={p.emptyText}>
                  Las entradas de mercadería y los ajustes positivos aparecen acá.
                </p>
              </div>
            ) : (
              <div className={p.tableWrap}>
                <table className={p.table}>
                  <thead>
                    <tr>
                      <th scope="col">Fecha</th>
                      <th scope="col">Producto</th>
                      <th scope="col">Medida</th>
                      <th scope="col" className={p.num}>
                        Cantidad
                      </th>
                      <th scope="col">Motivo</th>
                      <th scope="col">Registró</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ingresses.map((movement) => {
                      const item = variantIndex.get(movement.variantId);
                      return (
                        <tr key={movement.id}>
                          <td className={p.mono}>{dateTime(new Date(movement.at))}</td>
                          <td>{item?.product ?? 'Variante eliminada'}</td>
                          <td className={p.mono}>{item?.variant ?? '—'}</td>
                          <td className={`${p.num} ${p.strong}`}>+{count(movement.qty)}</td>
                          <td className={p.muted}>{movement.reason}</td>
                          <td className={p.muted}>{movement.user}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className={`${p.panel} ${p.section}`} aria-labelledby="recent-title">
            <div className={p.panelHead}>
              <h2 className={p.panelTitle} id="recent-title">
                Últimas ventas
              </h2>
              <span className={p.panelMeta}>{count(state.sales.length)} en el historial</span>
            </div>

            <div className={p.tableWrap}>
              <table className={p.table}>
                <thead>
                  <tr>
                    <th scope="col">Comprobante</th>
                    <th scope="col">Fecha</th>
                    <th scope="col">Forma de pago</th>
                    <th scope="col" className={p.num}>
                      Artículos
                    </th>
                    <th scope="col">Vendedor</th>
                    <th scope="col" className={p.num}>
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((sale) => (
                    <tr key={sale.number}>
                      <td className={p.mono}>{sale.number}</td>
                      <td className={p.muted}>{dateTime(new Date(sale.at))}</td>
                      <td>
                        {paymentMethods.find((method) => method.id === sale.payment)?.label ??
                          sale.payment}
                      </td>
                      <td className={p.num}>
                        {count(sale.lines.reduce((sum, line) => sum + line.qty, 0))}
                      </td>
                      <td className={p.muted}>{sale.seller}</td>
                      <td className={`${p.num} ${p.strong}`}>{money(sale.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
