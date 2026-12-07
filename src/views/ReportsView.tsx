import { useMemo, useState } from 'react';
import s from './ReportsView.module.css';
import p from '../styles/page.module.css';
import { AppShell } from '../components/AppShell';
import { BrandMark } from '../components/BrandMark';
import { shop } from '../data/shop';
import { paymentMethods } from '../data/sale';
import { count, dateTime, money } from '../lib/format';
import { csvSlug, downloadCsv } from '../lib/csv';
import { signalBug } from '../lib/bug';
import { useStore } from '../store/useStore';
import {
  alertsOf,
  productRotation,
  salesWithin,
  totalsOf,
} from '../store/selectors';

type ReportTab = 'ventas' | 'stock' | 'rotacion';

const tabLabels: Record<ReportTab, string> = {
  ventas: 'Ventas',
  stock: 'Stock crítico',
  rotacion: 'Rotación',
};

const tabCopy: Record<ReportTab, string> = {
  ventas: 'Comprobantes emitidos en el período, con forma de pago y vendedor.',
  stock: 'Variantes en o por debajo del mínimo, con faltante y reposición estimada.',
  rotacion: 'Productos ordenados por ingresos: qué sale y cuánto aporta.',
};

export function ReportsView() {
  const { state } = useStore();
  const [tab, setTab] = useState<ReportTab>('ventas');
  const [period, setPeriod] = useState<7 | 30>(7);
  const [generatedAt] = useState(() => new Date());

  const sales = useMemo(() => salesWithin(state.sales, period, generatedAt), [generatedAt, period, state.sales]);
  const totals = useMemo(() => totalsOf(sales), [sales]);
  const rotation = useMemo(() => productRotation(sales), [sales]);
  const critical = useMemo(() => alertsOf(state.products), [state.products]);

  const periodLabel = period === 7 ? 'Últimos 7 días' : 'Últimos 30 días';
  const out = critical.filter((alert) => alert.state === 'out').length;
  const missingUnits = critical.reduce((sum, alert) => sum + alert.missing, 0);
  const refillValue = critical.reduce(
    (sum, alert) => sum + alert.missing * alert.variant.price,
    0,
  );
  const reportTitle = tabLabels[tab];

  const guide =
    tab === 'stock' ? (
      <>
        <strong>{count(critical.length)}</strong> variantes críticas ·{' '}
        {money(refillValue)} de reposición
      </>
    ) : tab === 'rotacion' ? (
      <>
        {periodLabel.toLowerCase()} · <strong>{count(rotation.length)}</strong> productos ·{' '}
        {money(totals.revenue)}
      </>
    ) : (
      <>
        {periodLabel.toLowerCase()} · <strong>{count(totals.tickets)}</strong> comprobantes ·{' '}
        {money(totals.revenue)}
      </>
    );

  function exportCsv() {
    const stamp = generatedAt.toISOString().slice(0, 10);
    const scope = tab === 'stock' ? 'Foto actual' : periodLabel;
    const rows: (string | number)[][] = [
      [`${shop.name} — ${shop.subtitle}`],
      [`Reporte: ${reportTitle}`],
      [`Generado: ${dateTime(generatedAt)}`],
      [`Alcance: ${scope}`],
      [],
    ];

    if (tab === 'ventas') {
      rows.push([
        'Comprobante',
        'Fecha',
        'Forma de pago',
        'Artículos',
        'Vendedor',
        'Total (ARS)',
      ]);
      for (const sale of sales) {
        rows.push([
          sale.number,
          dateTime(new Date(sale.at)),
          paymentMethods.find((method) => method.id === sale.payment)?.label ?? sale.payment,
          sale.lines.reduce((sum, line) => sum + line.qty, 0),
          sale.seller,
          sale.total,
        ]);
      }
      rows.push([], ['TOTAL', '', '', totals.items, '', totals.revenue]);
    }

    if (tab === 'stock') {
      rows.push([
        'Código',
        'Producto',
        'Variante',
        'Stock',
        'Mínimo',
        'Faltante',
        'Estado',
        'Precio unitario (ARS)',
        'Reposición (ARS)',
      ]);
      for (const alert of critical) {
        rows.push([
          alert.product.code,
          alert.product.name,
          alert.variant.label,
          alert.variant.stock,
          alert.variant.minStock,
          alert.missing,
          alert.state === 'out' ? 'Sin stock' : 'Bajo mínimo',
          alert.variant.price,
          alert.missing * alert.variant.price,
        ]);
      }
      rows.push([], ['TOTAL', '', '', '', '', missingUnits, '', '', refillValue]);
    }

    if (tab === 'rotacion') {
      rows.push(['Producto', 'Unidades vendidas', 'Ingresos (ARS)', 'Participación (%)']);
      for (const item of rotation) {
        rows.push([
          item.productName,
          item.units,
          item.revenue,
          Number((item.share * 100).toFixed(1)),
        ]);
      }
      rows.push(
        [],
        ['TOTAL', rotation.reduce((sum, item) => sum + item.units, 0), totals.revenue, 100],
      );
    }

    rows.push([], ['Datos de demostración. No es un comprobante fiscal.']);
    downloadCsv(`ferrobot-${csvSlug(reportTitle)}-${stamp}.csv`, rows);
    signalBug('happy', 'CSV listo', 1800);
  }

  return (
    <AppShell section="Reportes" guide={guide}>
      <div className={p.page}>
        <div className={p.inner}>
          <header className={p.head}>
            <div className={p.headText}>
              <p className={p.kicker}>CU-03 · exportable a Excel / CSV</p>
              <h1 className={p.title}>Reportes</h1>
              <p className={p.lead}>
                Tres informes sobre los mismos datos del POS. El CSV abre en Excel con
                acentos y separador local; la hoja se imprime o se guarda como PDF con
                la marca de la demo.
              </p>
            </div>
            <div className={p.actions}>
              <button type="button" className={p.ghost} onClick={() => window.print()}>
                Imprimir / PDF
              </button>
              <button type="button" className={p.button} onClick={exportCsv}>
                Exportar CSV
              </button>
            </div>
          </header>

          <div className={s.tabs} role="tablist" aria-label="Reportes disponibles">
            {(Object.keys(tabLabels) as ReportTab[]).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                className={s.tab}
                data-active={tab === key}
                onClick={() => setTab(key)}
              >
                {tabLabels[key]}
                {key === 'stock' && <span className={s.tabCount}>{count(critical.length)}</span>}
                {key === 'rotacion' && <span className={s.tabCount}>{count(rotation.length)}</span>}
              </button>
            ))}
          </div>

          <div className={p.toolbar}>
            <label className={s.periodField}>
              <span className={p.label}>Período de ventas</span>
              <select
                className={p.select}
                value={period}
                onChange={(event) => setPeriod(Number(event.target.value) as 7 | 30)}
                disabled={tab === 'stock'}
              >
                <option value={7}>Últimos 7 días</option>
                <option value={30}>Últimos 30 días</option>
              </select>
            </label>
            <p className={s.tabCopy}>{tabCopy[tab]}</p>
          </div>

          <section className={s.sheet} data-print-report aria-label={`Reporte de ${reportTitle}`}>
            <header className={s.sheetHead}>
              <div className={s.brand}>
                <BrandMark />
                <div>
                  <p className={s.brandName}>{shop.name}</p>
                  <p className={s.brandMeta}>{shop.subtitle}</p>
                </div>
              </div>
              <div className={s.sheetMeta}>
                <span>
                  <strong>Reporte</strong> {reportTitle}
                </span>
                <span>
                  <strong>Alcance</strong> {tab === 'stock' ? 'Foto actual' : periodLabel}
                </span>
                <span>
                  <strong>Generado</strong> {dateTime(generatedAt)}
                </span>
              </div>
            </header>

            <div className={s.sheetBody}>
              <div className={s.sheetTitleRow}>
                <div>
                  <p className={s.sheetKicker}>Documento de gestión</p>
                  <h2 className={s.sheetTitle}>{reportTitle}</h2>
                </div>
                <p className={s.sheetNote}>Datos de demostración · no fiscal</p>
              </div>

              <div className={s.summary}>
                {tab === 'ventas' && (
                  <>
                    <SummaryItem label="Total facturado" value={money(totals.revenue)} />
                    <SummaryItem label="Comprobantes" value={count(totals.tickets)} />
                    <SummaryItem label="Ticket promedio" value={money(totals.averageTicket)} />
                    <SummaryItem label="Artículos" value={count(totals.items)} />
                  </>
                )}
                {tab === 'stock' && (
                  <>
                    <SummaryItem label="Variantes críticas" value={count(critical.length)} />
                    <SummaryItem label="Sin stock" value={count(out)} danger={out > 0} />
                    <SummaryItem label="Unidades faltantes" value={count(missingUnits)} />
                    <SummaryItem label="Reposición estimada" value={money(refillValue)} />
                  </>
                )}
                {tab === 'rotacion' && (
                  <>
                    <SummaryItem label="Productos vendidos" value={count(rotation.length)} />
                    <SummaryItem label="Unidades" value={count(totals.items)} />
                    <SummaryItem label="Ingresos" value={money(totals.revenue)} />
                    <SummaryItem
                      label="Más vendido"
                      value={rotation[0]?.productName ?? '—'}
                    />
                  </>
                )}
              </div>

              <div className={s.tableWrap}>
                {tab === 'ventas' && (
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
                      {sales.map((sale) => (
                        <tr key={sale.number}>
                          <td className={p.mono}>{sale.number}</td>
                          <td>{dateTime(new Date(sale.at))}</td>
                          <td>
                            {paymentMethods.find((method) => method.id === sale.payment)?.label ??
                              sale.payment}
                          </td>
                          <td className={p.num}>
                            {count(sale.lines.reduce((sum, line) => sum + line.qty, 0))}
                          </td>
                          <td>{sale.seller}</td>
                          <td className={`${p.num} ${p.strong}`}>{money(sale.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colSpan={3} className={p.strong}>
                          Total del período
                        </td>
                        <td className={p.num}>{count(totals.items)}</td>
                        <td />
                        <td className={`${p.num} ${p.strong}`}>{money(totals.revenue)}</td>
                      </tr>
                    </tfoot>
                  </table>
                )}

                {tab === 'stock' && (
                  <table className={p.table}>
                    <thead>
                      <tr>
                        <th scope="col">Código</th>
                        <th scope="col">Producto</th>
                        <th scope="col">Variante</th>
                        <th scope="col" className={p.num}>
                          Stock
                        </th>
                        <th scope="col" className={p.num}>
                          Mínimo
                        </th>
                        <th scope="col" className={p.num}>
                          Faltante
                        </th>
                        <th scope="col" className={p.num}>
                          Reposición
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {critical.map((alert) => (
                        <tr key={alert.variant.id}>
                          <td className={p.mono}>{alert.product.code}</td>
                          <td>{alert.product.name}</td>
                          <td className={p.mono}>{alert.variant.label}</td>
                          <td className={p.num}>{count(alert.variant.stock)}</td>
                          <td className={p.num}>{count(alert.variant.minStock)}</td>
                          <td className={p.num}>
                            <span
                              className={p.tag}
                              data-state={alert.state === 'out' ? 'danger' : 'warn'}
                            >
                              {count(alert.missing)}
                            </span>
                          </td>
                          <td className={p.num}>{money(alert.missing * alert.variant.price)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colSpan={5} className={p.strong}>
                          Reposición estimada
                        </td>
                        <td className={p.num}>{count(missingUnits)}</td>
                        <td className={`${p.num} ${p.strong}`}>{money(refillValue)}</td>
                      </tr>
                    </tfoot>
                  </table>
                )}

                {tab === 'rotacion' && (
                  <table className={p.table}>
                    <thead>
                      <tr>
                        <th scope="col">Producto</th>
                        <th scope="col" className={p.num}>
                          Unidades
                        </th>
                        <th scope="col" className={p.num}>
                          Ingresos
                        </th>
                        <th scope="col" className={s.shareCol}>
                          Participación
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rotation.map((item) => (
                        <tr key={item.productId}>
                          <td>{item.productName}</td>
                          <td className={p.num}>{count(item.units)}</td>
                          <td className={`${p.num} ${p.strong}`}>{money(item.revenue)}</td>
                          <td>
                            <span className={s.share}>
                              <span
                                className={s.shareBar}
                                style={{ width: `${Math.max(item.share * 100, 1)}%` }}
                              />
                              <span className={s.shareValue}>
                                {(item.share * 100).toFixed(1)}%
                              </span>
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {((tab === 'ventas' && sales.length === 0) ||
                (tab === 'rotacion' && rotation.length === 0)) && (
                <div className={p.empty}>
                  <p className={p.emptyTitle}>Sin movimientos en el período</p>
                  <p className={p.emptyText}>Probá con 30 días o registrá una venta.</p>
                </div>
              )}
            </div>

            <footer className={s.sheetFoot}>
              <span>{shop.name} · {shop.demoNote}</span>
              <span>Marca provisional — D-09 pendiente</span>
              <span>Página 1 de 1</span>
            </footer>
          </section>

          <p className={s.csvNote}>
            El CSV incluye el nombre del sistema, el reporte y la fecha. El logo se ve en
            la hoja impresa o PDF: un CSV no admite imágenes. [Pendiente grupo] Definir si
            el reporte oficial se entrega en Excel con logo embebido o en PDF.
          </p>
        </div>
      </div>
    </AppShell>
  );
}

function SummaryItem({
  label,
  value,
  danger = false,
}: {
  label: string;
  value: string;
  danger?: boolean;
}) {
  return (
    <div className={s.summaryItem}>
      <span className={s.summaryLabel}>{label}</span>
      <span className={s.summaryValue} data-danger={danger}>
        {value}
      </span>
    </div>
  );
}
