import { useEffect, useState } from 'react';
import type { PaymentMethod } from '../data/sale';
import {
  downloadReplenishmentReportApi,
  downloadSalesReportApi,
  downloadValuedInventoryReportApi,
  fetchCategoriesApi,
  fetchDashboardApi,
  fetchProvidersApi,
  fetchReplenishmentReportApi,
  fetchSalesReportApi,
  fetchValuedInventoryReportApi,
  type ApiCategory,
  type DashboardKpisDto,
  type ProviderDto,
  type ReplenishmentReportResponse,
  type SalesReportResponse,
  type ValuedInventoryReportResponse,
} from '../lib/api';
import { count, dateTime, money } from '../lib/format';
import a from '../styles/admin.module.css';

type ReportTab = 'ventas' | 'reposicion' | 'inventario';

type ReportesViewProps = {
  initialTab?: ReportTab;
};

export function ReportesView({ initialTab = 'ventas' }: ReportesViewProps = {}) {
  const [tab, setTab] = useState<ReportTab>(initialTab);
  const [dashboard, setDashboard] = useState<DashboardKpisDto | null>(null);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [providers, setProviders] = useState<ProviderDto[]>([]);

  const [salesReport, setSalesReport] = useState<SalesReportResponse | null>(null);
  const [repReport, setRepReport] = useState<ReplenishmentReportResponse | null>(null);
  const [invReport, setInvReport] = useState<ValuedInventoryReportResponse | null>(null);

  // Filtros
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [formaPago, setFormaPago] = useState<'' | PaymentMethod>('');
  const [proveedorId, setProveedorId] = useState('');
  const [categoriaId, setCategoriaId] = useState('');

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchDashboardApi(),
      fetchCategoriesApi(false),
      fetchProvidersApi({ includeInactive: false }),
      fetchSalesReportApi(),
      fetchReplenishmentReportApi(),
      fetchValuedInventoryReportApi(),
    ])
      .then(([kpi, cats, provs, sales, rep, inv]) => {
        if (cancelled) return;
        setDashboard(kpi);
        setCategories(cats);
        setProviders(provs);
        setSalesReport(sales);
        setRepReport(rep);
        setInvReport(inv);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'No se pudieron cargar los reportes.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function applySalesFilter() {
    setError(null);
    try {
      const data = await fetchSalesReportApi({
        from: from || undefined,
        to: to || undefined,
        formaPago: formaPago || undefined,
      });
      setSalesReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error filtrando reporte de ventas.');
    }
  }

  async function applyRepFilter(nextProvId: string) {
    setProveedorId(nextProvId);
    setError(null);
    try {
      const data = await fetchReplenishmentReportApi({
        proveedorId: nextProvId ? Number(nextProvId) : undefined,
      });
      setRepReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error filtrando reposición.');
    }
  }

  async function applyInvFilter(nextCatId: string) {
    setCategoriaId(nextCatId);
    setError(null);
    try {
      const data = await fetchValuedInventoryReportApi({
        categoriaId: nextCatId ? Number(nextCatId) : undefined,
      });
      setInvReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error filtrando inventario valorado.');
    }
  }

  async function handleExport(format: 'xls' | 'csv') {
    setExporting(true);
    setError(null);
    try {
      if (tab === 'ventas') {
        await downloadSalesReportApi(format, {
          from: from || undefined,
          to: to || undefined,
          formaPago: formaPago || undefined,
        });
      } else if (tab === 'reposicion') {
        await downloadReplenishmentReportApi(format, {
          proveedorId: proveedorId ? Number(proveedorId) : undefined,
        });
      } else {
        await downloadValuedInventoryReportApi(format, {
          categoriaId: categoriaId ? Number(categoriaId) : undefined,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo descargar el reporte.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className={a.page}>
      <nav className={a.subnav} aria-label="Reportes oficiales">
        <div className={a.subnavTabs}>
          <button
            type="button"
            className={a.subtab}
            data-active={tab === 'ventas'}
            onClick={() => setTab('ventas')}
          >
            1. Ventas por Período
          </button>
          <button
            type="button"
            className={a.subtab}
            data-active={tab === 'reposicion'}
            onClick={() => setTab('reposicion')}
          >
            2. Reposición a Proveedores
          </button>
          <button
            type="button"
            className={a.subtab}
            data-active={tab === 'inventario'}
            onClick={() => setTab('inventario')}
          >
            3. Inventario Valorado
          </button>
        </div>

        <div className={a.toolbarInline}>
          <button
            type="button"
            className={`${a.btnPrimary} ${a.btnSmall}`}
            disabled={exporting}
            onClick={() => void handleExport('xls')}
          >
            Exportar Excel con logo (.xls)
          </button>
          <button
            type="button"
            className={`${a.btnGhost} ${a.btnSmall}`}
            disabled={exporting}
            onClick={() => void handleExport('csv')}
          >
            Exportar CSV
          </button>
        </div>
      </nav>

      <div className={a.scroll}>
        {error && <p className={a.bannerError}>{error}</p>}

        {dashboard && (
          <section className={a.kpiGrid} aria-label="Indicadores generales del dashboard">
            <div className={a.kpiCell}>
              <span className={a.kpiLabel}>Recaudación hoy</span>
              <span className={a.kpiValue} data-tone="ok">
                {money(dashboard.recaudacionHoy)}
              </span>
              <span className={a.kpiSub}>{count(dashboard.ventasHoy)} venta(s)</span>
            </div>
            <div className={a.kpiCell}>
              <span className={a.kpiLabel}>Recaudación del mes</span>
              <span className={a.kpiValue}>{money(dashboard.recaudacionMes)}</span>
              <span className={a.kpiSub}>{count(dashboard.ventasMes)} venta(s)</span>
            </div>
            <div className={a.kpiCell}>
              <span className={a.kpiLabel}>Alertas pendientes</span>
              <span
                className={a.kpiValue}
                data-tone={dashboard.alertasPendientes > 0 ? 'warn' : undefined}
              >
                {count(dashboard.alertasPendientes)}
              </span>
              <span className={a.kpiSub}>
                {count(dashboard.variantesSinStock)} sin stock ·{' '}
                {count(dashboard.variantesBajoMinimo)} bajo mín.
              </span>
            </div>
            <div className={a.kpiCell}>
              <span className={a.kpiLabel}>Stock a costo</span>
              <span className={a.kpiValue}>{money(dashboard.valorInventarioCosto)}</span>
              <span className={a.kpiSub}>Valuación interna</span>
            </div>
            <div className={a.kpiCell}>
              <span className={a.kpiLabel}>Stock a precio venta</span>
              <span className={a.kpiValue}>{money(dashboard.valorInventarioVenta)}</span>
              <span className={a.kpiSub}>
                Margen est. {money(dashboard.valorInventarioVenta - dashboard.valorInventarioCosto)}
              </span>
            </div>
          </section>
        )}

        {loading && <p className={a.empty}>Cargando reportes…</p>}

        {!loading && tab === 'ventas' && salesReport && (
          <section className={a.section}>
            <header className={a.sectionHead}>
              <h2 className={a.sectionTitle}>Reporte 1 · Ventas por período</h2>
              <span className={a.sectionMeta}>
                {count(salesReport.resumen.cantidadVentas)} venta(s) · Total{' '}
                {money(salesReport.resumen.totalGeneral)}
              </span>
            </header>

            <div className={a.toolbar}>
              <div className={a.field}>
                <label className={a.label} htmlFor="rep-from">
                  Desde
                </label>
                <input
                  id="rep-from"
                  type="date"
                  className={a.input}
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </div>
              <div className={a.field}>
                <label className={a.label} htmlFor="rep-to">
                  Hasta
                </label>
                <input
                  id="rep-to"
                  type="date"
                  className={a.input}
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </div>
              <div className={a.field}>
                <label className={a.label} htmlFor="rep-pay">
                  Forma de pago
                </label>
                <select
                  id="rep-pay"
                  className={a.select}
                  value={formaPago}
                  onChange={(e) => setFormaPago(e.target.value as '' | PaymentMethod)}
                >
                  <option value="">Todas</option>
                  <option value="efectivo">Efectivo</option>
                  <option value="transferencia">Transferencia</option>
                  <option value="tarjeta">Tarjeta</option>
                </select>
              </div>
              <button
                type="button"
                className={a.btnPrimary}
                onClick={() => void applySalesFilter()}
              >
                Filtrar
              </button>
            </div>

            <div className={a.tableWrap}>
              <table className={a.table}>
                <thead>
                  <tr>
                    <th>Remito</th>
                    <th>Fecha</th>
                    <th>Forma de pago</th>
                    <th>Vendedor</th>
                    <th className={a.right}>Ítems</th>
                    <th className={a.right}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {salesReport.items.map((item) => (
                    <tr key={item.id}>
                      <td className={a.mono}>{item.remito}</td>
                      <td className={a.mono}>{dateTime(new Date(item.fecha))}</td>
                      <td className={a.mono}>{item.formaPago}</td>
                      <td>{item.vendedor}</td>
                      <td className={a.right}>{count(item.cantidadItems)}</td>
                      <td className={a.right}>{money(item.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {!loading && tab === 'reposicion' && repReport && (
          <section className={a.section}>
            <header className={a.sectionHead}>
              <h2 className={a.sectionTitle}>Reporte 2 · Reposición a proveedores</h2>
              <span className={a.sectionMeta}>
                {count(repReport.resumen.cantidadVariantes)} variante(s) · Costo estimado{' '}
                {money(repReport.resumen.costoTotalEstimado)}
              </span>
            </header>

            <div className={a.toolbar}>
              <div className={a.field}>
                <label className={a.label} htmlFor="rep-prov">
                  Proveedor
                </label>
                <select
                  id="rep-prov"
                  className={a.select}
                  value={proveedorId}
                  onChange={(e) => void applyRepFilter(e.target.value)}
                >
                  <option value="">Todos los proveedores</option>
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.razonSocial}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className={a.tableWrap}>
              <table className={a.table}>
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Producto / Medida</th>
                    <th>Proveedor</th>
                    <th className={a.right}>Stock / Mín.</th>
                    <th className={a.right}>Sugerido</th>
                    <th className={a.right}>Costo u.</th>
                    <th className={a.right}>Costo est.</th>
                  </tr>
                </thead>
                <tbody>
                  {repReport.items.map((item) => (
                    <tr key={item.varianteId}>
                      <td className={a.mono}>{item.sku}</td>
                      <td>
                        {item.producto} <span className={a.mono}>({item.atributo})</span>
                      </td>
                      <td>{item.proveedor}</td>
                      <td className={a.right}>
                        <span
                          className={a.badge}
                          data-tone={item.stockActual <= 0 ? 'danger' : 'warn'}
                        >
                          {count(item.stockActual)} / {count(item.stockMinimo)}
                        </span>
                      </td>
                      <td className={a.right}>{count(item.sugeridoReponer)}</td>
                      <td className={a.right}>{money(item.costoUnitario)}</td>
                      <td className={a.right}>{money(item.costoEstimadoReposicion)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {!loading && tab === 'inventario' && invReport && (
          <section className={a.section}>
            <header className={a.sectionHead}>
              <h2 className={a.sectionTitle}>Reporte 3 · Inventario valorado</h2>
              <span className={a.sectionMeta}>
                {count(invReport.resumen.cantidadVariantes)} variantes · Costo{' '}
                {money(invReport.resumen.valorTotalCosto)} · Venta{' '}
                {money(invReport.resumen.valorTotalVenta)}
              </span>
            </header>

            <div className={a.toolbar}>
              <div className={a.field}>
                <label className={a.label} htmlFor="rep-cat">
                  Categoría
                </label>
                <select
                  id="rep-cat"
                  className={a.select}
                  value={categoriaId}
                  onChange={(e) => void applyInvFilter(e.target.value)}
                >
                  <option value="">Todas las categorías</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className={a.tableWrap}>
              <table className={a.table}>
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Categoría</th>
                    <th>Producto / Variante</th>
                    <th className={a.right}>Stock</th>
                    <th className={a.right}>Costo u.</th>
                    <th className={a.right}>Venta u.</th>
                    <th className={a.right}>Valor costo</th>
                    <th className={a.right}>Valor venta</th>
                    <th className={a.right}>Margen est.</th>
                  </tr>
                </thead>
                <tbody>
                  {invReport.items.map((item) => (
                    <tr key={item.varianteId}>
                      <td className={a.mono}>{item.sku}</td>
                      <td>{item.categoria}</td>
                      <td>
                        {item.producto} <span className={a.mono}>({item.atributo})</span>
                      </td>
                      <td className={a.right}>{count(item.stockActual)}</td>
                      <td className={a.right}>{money(item.costo)}</td>
                      <td className={a.right}>{money(item.precioVenta)}</td>
                      <td className={a.right}>{money(item.valorCosto)}</td>
                      <td className={a.right}>{money(item.valorVenta)}</td>
                      <td className={a.right}>{money(item.margenEstimado)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
