import s from './DashboardView.module.css';
import p from '../styles/page.module.css';
import { AppShell } from '../components/AppShell';
import { useChrome } from '../app/chrome';
import { buildActivity, type ActivityKind } from '../data/activity';
import { paymentMethods } from '../data/sale';
import { buildBackup, serializeBackup } from '../lib/backup';
import { signalBug } from '../lib/bug';
import { downloadCsv } from '../lib/csv';
import { count, dateTime, money, shortDate, time } from '../lib/format';
import { useStore } from '../store/useStore';
import type { BackupRecord } from '../store/types';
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

function saleStamp(at: string, now: Date): string {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toDateString() === now.toDateString()
    ? time(date)
    : `${shortDate(date).replace(/ de /g, ' ')} · ${time(date)}`;
}

function downloadJson(filename: string, text: string) {
  const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function DashboardView() {
  const { state, dispatch } = useStore();
  const chrome = useChrome();
  const now = new Date();

  const today = totalsOf(salesWithin(state.sales, 1, now));
  const week = totalsOf(salesWithin(state.sales, 7, now));
  const monthSales = salesThisMonth(state.sales, now);
  const month = totalsOf(monthSales);
  const monthName = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(
    now,
  );

  const paymentName = (id: string) =>
    paymentMethods.find((method) => method.id === id)?.label ?? id;

  const monthPayments = paymentMethods.map((method) => {
    const sales = monthSales.filter((sale) => sale.payment === method.id);
    return {
      ...method,
      count: sales.length,
      total: sales.reduce((sum, sale) => sum + sale.total, 0),
    };
  });

  const sellerMap = new Map<string, { count: number; total: number }>();
  for (const sale of monthSales) {
    const current = sellerMap.get(sale.seller) ?? { count: 0, total: 0 };
    current.count += 1;
    current.total += sale.total;
    sellerMap.set(sale.seller, current);
  }
  const sellers = [...sellerMap.entries()]
    .map(([seller, data]) => ({ seller, ...data }))
    .sort((left, right) => right.total - left.total);

  const alerts = alertsOf(state.products);
  const out = alerts.filter((alert) => alert.state === 'out').length;
  const inventory = inventoryTotals(state.products);
  const days = salesByDay(state.sales, 7, now);
  const maxDay = Math.max(...days.map((day) => day.total), 1);
  const recent = state.sales.slice(0, 6);
  const lastBackup = state.backups[0];
  const activity = buildActivity(state).slice(0, 6);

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

  function exportMonthCsv() {
    const rows: (string | number)[][] = [
      ['Ferretería — Ventas del mes', monthName],
      ['Comprobante', 'Fecha', 'Vendedor', 'Forma de pago', 'Artículos', 'Total'],
      ...monthSales.map((sale) => [
        sale.number,
        dateTime(new Date(sale.at)),
        sale.seller,
        paymentName(sale.payment),
        sale.lines.reduce((sum, line) => sum + line.qty, 0),
        sale.total,
      ]),
      ['', '', '', '', month.items, month.revenue],
    ];
    downloadCsv(`ferrobot-ventas-${now.toISOString().slice(0, 10)}.csv`, rows);
    signalBug('happy', 'CSV listo', 1800);
  }

  function createBackup() {
    const at = new Date();
    const text = serializeBackup(buildBackup(state, at));
    const sizeKb = Math.max(1, Math.round(new Blob([text]).size / 1024));
    const stamp = `${at.toISOString().slice(0, 10)}-${at
      .toTimeString()
      .slice(0, 5)
      .replace(':', '')}`;

    downloadJson(`ferrobot-backup-${stamp}.json`, text);

    const record: BackupRecord = {
      id: `b-${Date.now()}`,
      at: at.toISOString(),
      sizeKb,
      kind: 'manual',
      status: 'ok',
      note: 'Copia manual desde el panel · catálogo, ventas, movimientos y proveedores',
    };
    dispatch({ type: 'backup/add', backup: record });
    signalBug('happy', 'Copia lista', 1800);
  }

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
              <p className={p.kicker}>Resumen financiero y operativo · {shortDate(now)}</p>
              <h1 className={p.title}>Panel administrador</h1>
              <p className={p.lead}>
                Caja, stock y trazabilidad del mostrador. Los números salen de las ventas,
                el inventario y las copias cargadas en la demo.
              </p>
            </div>
          </header>

          <section className={s.kpiStrip} aria-label="Indicadores principales">
            <article className={s.kpi}>
              <p className={s.kpiLabel}>Ventas hoy</p>
              <p className={s.kpiValue}>{money(today.revenue)}</p>
              <p className={s.kpiNote}>
                {count(today.tickets)}{' '}
                {today.tickets === 1 ? 'remito confirmado' : 'remitos confirmados'}
              </p>
            </article>

            <article className={s.kpi}>
              <p className={s.kpiLabel}>Recaudación mes</p>
              <p className={s.kpiValue}>{money(month.revenue)}</p>
              <p className={s.kpiNote}>
                {count(month.tickets)} comprobantes · ticket {money(month.averageTicket)}
              </p>
            </article>

            <article className={s.kpi}>
              <p className={s.kpiLabel}>Inventario valorado</p>
              <p className={s.kpiValue}>{money(inventory.retailValue)}</p>
              <p className={s.kpiNote}>
                {count(inventory.units)} unidades · valor a precio de venta (D-11)
              </p>
            </article>

            <article className={s.kpi}>
              <p className={s.kpiLabel}>Alertas de stock</p>
              <p className={s.kpiValue} data-state={out > 0 ? 'danger' : 'warn'}>
                {count(alerts.length)}
              </p>
              <p className={s.kpiAlerts}>
                <span>{count(alerts.length - out)} bajo mínimo</span>
                <span data-state={out > 0 ? 'danger' : undefined}>{count(out)} sin stock</span>
              </p>
            </article>
          </section>

          <div className={s.board}>
            <section className={`${p.panel} ${s.boardPanel}`} aria-labelledby="cash-title">
              <div className={p.panelHead}>
                <h2 className={`${p.panelTitle} ${s.panelTitle}`} id="cash-title">
                  Arqueo y medios de pago
                </h2>
                <span className={p.panelMeta}>Cierre parcial · {monthName}</span>
              </div>

              <div className={s.tableWrap}>
                <table className={s.dataTable} aria-label="Arqueo por medio de pago">
                  <thead>
                    <tr>
                      <th scope="col">Medio</th>
                      <th scope="col" className={s.num}>
                        Comprobantes
                      </th>
                      <th scope="col" className={s.num}>
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthPayments.map((method) => (
                      <tr key={method.id}>
                        <td>{method.label}</td>
                        <td className={s.num}>{count(method.count)}</td>
                        <td className={`${s.num} ${s.moneyCell}`}>{money(method.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className={s.subhead}>
                <span className={s.subheadTitle}>Ventas por vendedor</span>
                <span className={s.subheadMeta}>{count(month.tickets)} remitos</span>
              </div>

              {sellers.length === 0 ? (
                <div className={p.empty}>
                  <p className={p.emptyTitle}>Sin ventas este mes</p>
                  <p className={p.emptyText}>Cuando se cobre una venta aparece acá.</p>
                </div>
              ) : (
                <div className={s.tableWrap}>
                  <table className={s.dataTable} aria-label="Ventas por vendedor">
                    <thead>
                      <tr>
                        <th scope="col">Vendedor</th>
                        <th scope="col" className={s.num}>
                          Ventas
                        </th>
                        <th scope="col" className={s.num}>
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sellers.map((seller) => (
                        <tr key={seller.seller}>
                          <td>{seller.seller}</td>
                          <td className={s.num}>{count(seller.count)}</td>
                          <td className={`${s.num} ${s.moneyCell}`}>{money(seller.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <p className={s.panelNote}>
                Cierre del mes en curso. El turno diario se consulta desde “Mi turno” en
                el POS; costo y margen siguen abiertos en D-11.
              </p>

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

            <section className={`${p.panel} ${s.boardPanel}`} aria-labelledby="alerts-title">
              <div className={p.panelHead}>
                <h2 className={`${p.panelTitle} ${s.panelTitle}`} id="alerts-title">
                  Alertas de reposición
                </h2>
                <span className={p.panelMeta}>Requiere orden de compra</span>
              </div>

              {alerts.length === 0 ? (
                <div className={p.empty}>
                  <p className={p.emptyTitle}>Sin alertas</p>
                  <p className={p.emptyText}>Todo el stock está por encima del mínimo.</p>
                </div>
              ) : (
                <div className={s.tableWrap}>
                  <table className={s.dataTable} aria-label="Alertas de reposición">
                    <thead>
                      <tr>
                        <th scope="col">Producto</th>
                        <th scope="col" className={s.num}>
                          Stock
                        </th>
                        <th scope="col">Marca</th>
                        <th scope="col" className={s.actionCol}>
                          Acción
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {alerts.slice(0, 5).map((alert) => (
                        <tr key={alert.variant.id}>
                          <td>
                            <span className={s.productName}>{alert.product.name}</span>
                            <span className={s.productMeta}>
                              {alert.product.code} · {alert.variant.label}
                            </span>
                          </td>
                          <td className={`${s.num} ${s.stockCell}`} data-state={alert.state}>
                            <strong>{count(alert.variant.stock)}</strong>
                            <span> / min {count(alert.variant.minStock)}</span>
                          </td>
                          <td className={s.mutedCell}>{alert.product.brand}</td>
                          <td className={s.actionCol}>
                            <button
                              type="button"
                              className={s.rowAction}
                              onClick={() => chrome.openInventoryFor(alert.product.code)}
                              aria-label={`Atender ${alert.product.name} ${alert.variant.label} en inventario`}
                            >
                              Atender
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {alerts.length > 5 && (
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

            <section className={`${p.panel} ${s.boardPanel}`} aria-labelledby="recent-title">
              <div className={p.panelHead}>
                <h2 className={`${p.panelTitle} ${s.panelTitle}`} id="recent-title">
                  Últimas ventas · trazabilidad
                </h2>
                <span className={p.panelMeta}>{count(state.sales.length)} en el historial</span>
              </div>

              {recent.length === 0 ? (
                <div className={p.empty}>
                  <p className={p.emptyTitle}>Sin ventas</p>
                  <p className={p.emptyText}>El primer comprobante va a aparecer acá.</p>
                </div>
              ) : (
                <div className={s.tableWrap}>
                  <table className={s.dataTable} aria-label="Últimas ventas">
                    <thead>
                      <tr>
                        <th scope="col">Remito</th>
                        <th scope="col">Fecha</th>
                        <th scope="col">Vendedor</th>
                        <th scope="col">Pago</th>
                        <th scope="col" className={s.num}>
                          Total
                        </th>
                        <th scope="col">Estado</th>
                        <th scope="col" className={s.actionCol}>
                          Acción
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {recent.map((sale) => (
                        <tr key={sale.number}>
                          <td className={s.monoCell}>{sale.number}</td>
                          <td className={s.mutedCell}>{saleStamp(sale.at, now)}</td>
                          <td className={s.mutedCell}>{sale.seller}</td>
                          <td>{paymentName(sale.payment)}</td>
                          <td className={`${s.num} ${s.moneyCell}`}>{money(sale.total)}</td>
                          <td>
                            <span className={p.tag} data-state="ok">
                              confirmada
                            </span>
                          </td>
                          <td className={s.actionCol}>
                            <button
                              type="button"
                              className={s.rowAction}
                              onClick={() => chrome.navigate('reports')}
                              aria-label={`Ver ${sale.number} en reportes`}
                            >
                              Ver
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className={`${p.panel} ${s.boardPanel}`} aria-labelledby="actions-title">
              <div className={p.panelHead}>
                <h2 className={`${p.panelTitle} ${s.panelTitle}`} id="actions-title">
                  Acciones de administración y logs
                </h2>
                <span className={p.panelMeta}>auditoría local</span>
              </div>

              <div className={s.actionBar}>
                <button type="button" className={p.ghost} onClick={chrome.toggleAssistant}>
                  Preguntar a Ferrobot
                </button>
                <button
                  type="button"
                  className={p.ghost}
                  onClick={() => chrome.navigate('pos')}
                >
                  Abrir POS
                </button>
                <button type="button" className={p.ghost} onClick={chrome.openNewProduct}>
                  + Nuevo producto
                </button>
                <button type="button" className={p.ghost} onClick={exportMonthCsv}>
                  Exportar CSV
                </button>
                <button type="button" className={p.ghost} onClick={createBackup}>
                  Crear backup
                </button>
                <button
                  type="button"
                  className={p.ghost}
                  onClick={() => chrome.navigate('backups')}
                  title="Elegir archivo en Backups"
                >
                  Restaurar backup
                </button>
              </div>

              <div className={s.backupMini}>
                <span>
                  {lastBackup
                    ? `Última copia: ${dateTime(new Date(lastBackup.at))} · ${
                        lastBackup.status === 'ok' ? 'completa' : 'parcial'
                      }`
                    : 'Todavía no hay ninguna copia registrada.'}
                </span>
                <span className={p.tag} data-state={lastBackup ? 'ok' : 'warn'}>
                  {lastBackup
                    ? `${count(state.backups.length)} ${
                        state.backups.length === 1 ? 'copia' : 'copias'
                      }`
                    : 'sin copias'}
                </span>
              </div>

              <div className={s.subhead}>
                <span className={s.subheadTitle}>Registro de auditoría</span>
                <span className={s.subheadMeta}>sesión · ventas · stock · respaldo</span>
              </div>

              <ul className={s.auditList}>
                {activity.map((entry) => {
                  const meta = activityLabel[entry.kind];
                  return (
                    <li key={entry.id} className={s.auditRow}>
                      <span className={s.auditTime}>{activityTime(entry.at, now)}</span>
                      <span className={s.auditText}>
                        <span className={s.auditActor}>{entry.actor}</span>
                        <span>{entry.text}</span>
                      </span>
                      <span className={`${p.tag} ${s.auditKind}`} data-state={meta.tone}>
                        {meta.text}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <p className={s.panelNote}>
                Ingresos de sesión simulados (D-03); ventas, ajustes y copias salen del
                estado actual de la demo. “Restaurar backup” abre la pantalla de Backups.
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
            <section className={p.panel} aria-labelledby="ingress-title">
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
        </div>
      </div>
    </AppShell>
  );
}
