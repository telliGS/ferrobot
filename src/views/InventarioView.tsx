import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  attendStockAlertApi,
  createProviderApi,
  createStockMovementApi,
  deleteProviderApi,
  fetchAdminCatalogApi,
  fetchProvidersApi,
  fetchStockAlertsApi,
  fetchStockMovementsApi,
  updateProviderApi,
  type ApiAdminProduct,
  type PaginationMeta,
  type ProviderDto,
  type StockAlertDto,
  type StockMovementDto,
} from '../lib/api';
import { count, dateTime } from '../lib/format';
import a from '../styles/admin.module.css';

type InvTab = 'movimientos' | 'alertas' | 'proveedores';

type ProviderForm = {
  razonSocial: string;
  cuit: string;
  telefono: string;
  email: string;
  direccion: string;
};

const EMPTY_PROVIDER: ProviderForm = {
  razonSocial: '',
  cuit: '',
  telefono: '',
  email: '',
  direccion: '',
};

type InventarioViewProps = {
  initialTab?: InvTab;
};

export function InventarioView({ initialTab = 'movimientos' }: InventarioViewProps = {}) {
  const [tab, setTab] = useState<InvTab>(initialTab);
  const [products, setProducts] = useState<ApiAdminProduct[]>([]);
  const [movements, setMovements] = useState<StockMovementDto[]>([]);
  const [movPagination, setMovPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 25,
    total: 0,
  });
  const [alerts, setAlerts] = useState<StockAlertDto[]>([]);
  const [providers, setProviders] = useState<ProviderDto[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Movimiento de stock
  const [movVariantId, setMovVariantId] = useState('');
  const [movType, setMovType] = useState<'INGRESO' | 'EGRESO' | 'AJUSTE'>('INGRESO');
  const [movQty, setMovQty] = useState('1');
  const [movNewStock, setMovNewStock] = useState('0');
  const [movReason, setMovReason] = useState('');
  const [filterMovType, setFilterMovType] = useState<'' | 'INGRESO' | 'EGRESO' | 'AJUSTE'>('');

  // Alertas
  const [alertFilter, setAlertFilter] = useState<'' | 'PENDIENTE' | 'ATENDIDA'>('PENDIENTE');

  // Proveedores
  const [editingProviderId, setEditingProviderId] = useState<number | null>(null);
  const [provForm, setProvForm] = useState<ProviderForm>(EMPTY_PROVIDER);

  const flatVariants = useMemo(
    () =>
      products.flatMap((p) =>
        p.variants
          .filter((v) => v.active)
          .map((v) => ({
            id: v.id,
            sku: v.sku,
            label: `${v.sku} · ${p.name} (${v.label}) — Stock: ${v.stock}`,
            stock: v.stock,
          })),
      ),
    [products],
  );

  async function reloadAll(opts?: {
    movTypeFilter?: '' | 'INGRESO' | 'EGRESO' | 'AJUSTE';
    alertState?: '' | 'PENDIENTE' | 'ATENDIDA';
    page?: number;
  }) {
    const activeMovType = opts?.movTypeFilter ?? filterMovType;
    const activeAlertState = opts?.alertState ?? alertFilter;
    const activePage = opts?.page ?? movPagination.page;

    setError(null);
    try {
      const [catData, movData, alertData, provData] = await Promise.all([
        fetchAdminCatalogApi({ includeInactive: false }),
        fetchStockMovementsApi({
          tipo: activeMovType || undefined,
          page: activePage,
          limit: 25,
        }),
        fetchStockAlertsApi(activeAlertState || undefined),
        fetchProvidersApi({ includeInactive: true }),
      ]);
      setProducts(catData.products);
      setMovements(movData.items);
      setMovPagination(movData.pagination);
      setAlerts(alertData);
      setProviders(provData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar inventario.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchAdminCatalogApi({ includeInactive: false }),
      fetchStockMovementsApi({ page: 1, limit: 25 }),
      fetchStockAlertsApi('PENDIENTE'),
      fetchProvidersApi({ includeInactive: true }),
    ])
      .then(([catData, movData, alertData, provData]) => {
        if (cancelled) return;
        setProducts(catData.products);
        setMovements(movData.items);
        setMovPagination(movData.pagination);
        setAlerts(alertData);
        setProviders(provData);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'No se pudo cargar inventario.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCreateMovement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!movVariantId || !movReason.trim()) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const created = await createStockMovementApi({
        variantId: Number(movVariantId),
        type: movType,
        ...(movType === 'AJUSTE'
          ? { newStock: Number(movNewStock) }
          : { qty: Number(movQty) }),
        reason: movReason.trim(),
      });
      setMovReason('');
      setNotice(
        `Movimiento ${created.type} registrado en ${created.sku} (${created.previousStock} → ${created.newStock}).`,
      );
      await reloadAll({ page: 1 });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar el movimiento.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAttendAlert(id: number) {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await attendStockAlertApi(id);
      setNotice(`Alerta #${id} marcada como atendida.`);
      await reloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo atender la alerta.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveProvider(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const payload = {
        razonSocial: provForm.razonSocial.trim(),
        cuit: provForm.cuit.trim(),
        telefono: provForm.telefono.trim() || null,
        email: provForm.email.trim() || null,
        direccion: provForm.direccion.trim() || null,
      };
      if (editingProviderId !== null) {
        await updateProviderApi(editingProviderId, payload);
        setNotice('Proveedor actualizado.');
      } else {
        await createProviderApi(payload);
        setNotice('Proveedor creado.');
      }
      setEditingProviderId(null);
      setProvForm(EMPTY_PROVIDER);
      await reloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el proveedor.');
    } finally {
      setSaving(false);
    }
  }

  const pendingAlertsCount = alerts.filter((item) => item.status === 'PENDIENTE').length;

  return (
    <div className={a.page}>
      <nav className={a.subnav} aria-label="Subsecciones de inventario">
        <div className={a.subnavTabs}>
          <button
            type="button"
            className={a.subtab}
            data-active={tab === 'movimientos'}
            onClick={() => setTab('movimientos')}
          >
            Movimientos de Stock
          </button>
          <button
            type="button"
            className={a.subtab}
            data-active={tab === 'alertas'}
            onClick={() => setTab('alertas')}
          >
            Alertas de Mínimo{pendingAlertsCount > 0 ? ` (${pendingAlertsCount})` : ''}
          </button>
          <button
            type="button"
            className={a.subtab}
            data-active={tab === 'proveedores'}
            onClick={() => setTab('proveedores')}
          >
            Proveedores ({providers.length})
          </button>
        </div>
      </nav>

      <div className={a.scroll}>
        {error && <p className={a.bannerError}>{error}</p>}
        {notice && <p className={a.bannerOk}>{notice}</p>}

        {tab === 'movimientos' && (
          <>
            <form className={a.section} onSubmit={handleCreateMovement}>
              <header className={a.sectionHead}>
                <h2 className={a.sectionTitle}>Registrar movimiento de stock</h2>
                <span className={a.sectionMeta}>Transacción ACID · Sin stock negativo</span>
              </header>
              <div className={a.sectionBody}>
                <div className={a.formGrid}>
                  <div className={`${a.field} ${a.fieldWide}`}>
                    <label className={a.label} htmlFor="mov-var">
                      Variante
                    </label>
                    <select
                      id="mov-var"
                      className={a.select}
                      required
                      value={movVariantId}
                      onChange={(e) => {
                        setMovVariantId(e.target.value);
                        const found = flatVariants.find((v) => String(v.id) === e.target.value);
                        if (found) setMovNewStock(String(found.stock));
                      }}
                    >
                      <option value="">Seleccionar variante activa…</option>
                      {flatVariants.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={a.field}>
                    <label className={a.label} htmlFor="mov-type">
                      Tipo de movimiento
                    </label>
                    <select
                      id="mov-type"
                      className={a.select}
                      value={movType}
                      onChange={(e) =>
                        setMovType(e.target.value as 'INGRESO' | 'EGRESO' | 'AJUSTE')
                      }
                    >
                      <option value="INGRESO">INGRESO (compra / reposición)</option>
                      <option value="EGRESO">EGRESO (rotura / merma)</option>
                      <option value="AJUSTE">AJUSTE (conteo físico exacto)</option>
                    </select>
                  </div>
                  {movType === 'AJUSTE' ? (
                    <div className={a.field}>
                      <label className={a.label} htmlFor="mov-newstock">
                        Stock físico contado
                      </label>
                      <input
                        id="mov-newstock"
                        type="number"
                        min="0"
                        className={a.input}
                        required
                        value={movNewStock}
                        onChange={(e) => setMovNewStock(e.target.value)}
                      />
                    </div>
                  ) : (
                    <div className={a.field}>
                      <label className={a.label} htmlFor="mov-qty">
                        Cantidad
                      </label>
                      <input
                        id="mov-qty"
                        type="number"
                        min="1"
                        className={a.input}
                        required
                        value={movQty}
                        onChange={(e) => setMovQty(e.target.value)}
                      />
                    </div>
                  )}
                  <div className={a.field}>
                    <label className={a.label} htmlFor="mov-reason">
                      Motivo / comprobante interno
                    </label>
                    <input
                      id="mov-reason"
                      className={a.input}
                      required
                      value={movReason}
                      onChange={(e) => setMovReason(e.target.value)}
                      placeholder="Ej.: Compra remito prov. #412"
                    />
                  </div>
                </div>
                <div>
                  <button type="submit" className={a.btnPrimary} disabled={saving}>
                    {saving ? 'Registrando…' : 'Registrar movimiento'}
                  </button>
                </div>
              </div>
            </form>

            <section className={a.section}>
              <header className={a.sectionHead}>
                <h2 className={a.sectionTitle}>Historial de movimientos</h2>
                <div className={a.toolbarInline}>
                  <select
                    className={a.select}
                    value={filterMovType}
                    onChange={(e) => {
                      const next = e.target.value as '' | 'INGRESO' | 'EGRESO' | 'AJUSTE';
                      setFilterMovType(next);
                      void reloadAll({ movTypeFilter: next, page: 1 });
                    }}
                  >
                    <option value="">Todos los tipos</option>
                    <option value="INGRESO">INGRESO</option>
                    <option value="EGRESO">EGRESO</option>
                    <option value="AJUSTE">AJUSTE</option>
                  </select>
                </div>
              </header>

              {loading ? (
                <p className={a.empty}>Cargando movimientos…</p>
              ) : movements.length === 0 ? (
                <p className={a.empty}>Sin movimientos para mostrar.</p>
              ) : (
                <div className={a.tableWrap}>
                  <table className={a.table}>
                    <thead>
                      <tr>
                        <th>Fecha</th>
                        <th>SKU</th>
                        <th>Producto / Variante</th>
                        <th>Tipo</th>
                        <th className={a.right}>Cant.</th>
                        <th className={a.right}>Stock ant. → post.</th>
                        <th>Usuario</th>
                        <th>Motivo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {movements.map((mov) => (
                        <tr key={mov.id}>
                          <td className={a.mono}>{dateTime(new Date(mov.at))}</td>
                          <td className={a.mono}>{mov.sku}</td>
                          <td>
                            {mov.productName} <span className={a.mono}>({mov.variantLabel})</span>
                          </td>
                          <td>
                            <span
                              className={a.badge}
                              data-tone={
                                mov.type === 'INGRESO'
                                  ? 'ok'
                                  : mov.type === 'EGRESO'
                                    ? 'danger'
                                    : 'warn'
                              }
                            >
                              {mov.type}
                            </span>
                          </td>
                          <td className={a.right}>{count(mov.qty)}</td>
                          <td className={a.right}>
                            {count(mov.previousStock)} → {count(mov.newStock)}
                          </td>
                          <td>{mov.userName}</td>
                          <td>{mov.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {tab === 'alertas' && (
          <section className={a.section}>
            <header className={a.sectionHead}>
              <h2 className={a.sectionTitle}>Alertas automáticas de stock mínimo</h2>
              <select
                className={a.select}
                value={alertFilter}
                onChange={(e) => {
                  const next = e.target.value as '' | 'PENDIENTE' | 'ATENDIDA';
                  setAlertFilter(next);
                  void reloadAll({ alertState: next });
                }}
              >
                <option value="PENDIENTE">Pendientes</option>
                <option value="ATENDIDA">Atendidas</option>
                <option value="">Todas</option>
              </select>
            </header>

            {alerts.length === 0 ? (
              <p className={a.empty}>No hay alertas para el estado seleccionado.</p>
            ) : (
              <div className={a.tableWrap}>
                <table className={a.table}>
                  <thead>
                    <tr>
                      <th>SKU</th>
                      <th>Producto / Variante</th>
                      <th>Proveedor</th>
                      <th className={a.right}>Stock actual / mín.</th>
                      <th>Disparada</th>
                      <th>Estado</th>
                      <th className={a.right}>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {alerts.map((al) => (
                      <tr key={al.id}>
                        <td className={a.mono}>{al.sku}</td>
                        <td>
                          {al.productName} <span className={a.mono}>({al.variantLabel})</span>
                        </td>
                        <td>{al.providerName}</td>
                        <td className={a.right}>
                          <span
                            className={a.badge}
                            data-tone={al.currentStock <= 0 ? 'danger' : 'warn'}
                          >
                            {count(al.currentStock)} / {count(al.minStock)}
                          </span>
                        </td>
                        <td className={a.mono}>{dateTime(new Date(al.createdAt))}</td>
                        <td>
                          <span
                            className={a.badge}
                            data-tone={al.status === 'PENDIENTE' ? 'warn' : 'ok'}
                          >
                            {al.status}
                          </span>
                        </td>
                        <td>
                          <div className={a.actionsCell}>
                            {al.status === 'PENDIENTE' ? (
                              <button
                                type="button"
                                className={`${a.btnPrimary} ${a.btnSmall}`}
                                disabled={saving}
                                onClick={() => void handleAttendAlert(al.id)}
                              >
                                Marcar atendida
                              </button>
                            ) : (
                              <span className={a.sectionMeta}>
                                {al.resolvedBy?.name ?? 'Resuelta'}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {tab === 'proveedores' && (
          <>
            <form className={a.section} onSubmit={handleSaveProvider}>
              <header className={a.sectionHead}>
                <h2 className={a.sectionTitle}>
                  {editingProviderId !== null ? 'Editar proveedor' : 'Nuevo proveedor'}
                </h2>
                {editingProviderId !== null && (
                  <button
                    type="button"
                    className={`${a.btnGhost} ${a.btnSmall}`}
                    onClick={() => {
                      setEditingProviderId(null);
                      setProvForm(EMPTY_PROVIDER);
                    }}
                  >
                    Cancelar edición
                  </button>
                )}
              </header>
              <div className={a.sectionBody}>
                <div className={a.formGrid}>
                  <div className={a.field}>
                    <label className={a.label} htmlFor="prov-name">
                      Razón social
                    </label>
                    <input
                      id="prov-name"
                      className={a.input}
                      required
                      value={provForm.razonSocial}
                      onChange={(e) =>
                        setProvForm((prev) => ({ ...prev, razonSocial: e.target.value }))
                      }
                    />
                  </div>
                  <div className={a.field}>
                    <label className={a.label} htmlFor="prov-cuit">
                      CUIT (XX-XXXXXXXX-X)
                    </label>
                    <input
                      id="prov-cuit"
                      className={a.input}
                      required
                      value={provForm.cuit}
                      onChange={(e) =>
                        setProvForm((prev) => ({ ...prev, cuit: e.target.value }))
                      }
                    />
                  </div>
                  <div className={a.field}>
                    <label className={a.label} htmlFor="prov-tel">
                      Teléfono
                    </label>
                    <input
                      id="prov-tel"
                      className={a.input}
                      value={provForm.telefono}
                      onChange={(e) =>
                        setProvForm((prev) => ({ ...prev, telefono: e.target.value }))
                      }
                    />
                  </div>
                  <div className={a.field}>
                    <label className={a.label} htmlFor="prov-email">
                      Email
                    </label>
                    <input
                      id="prov-email"
                      type="email"
                      className={a.input}
                      value={provForm.email}
                      onChange={(e) =>
                        setProvForm((prev) => ({ ...prev, email: e.target.value }))
                      }
                    />
                  </div>
                  <div className={`${a.field} ${a.fieldWide}`}>
                    <label className={a.label} htmlFor="prov-dir">
                      Dirección
                    </label>
                    <input
                      id="prov-dir"
                      className={a.input}
                      value={provForm.direccion}
                      onChange={(e) =>
                        setProvForm((prev) => ({ ...prev, direccion: e.target.value }))
                      }
                    />
                  </div>
                </div>
                <div>
                  <button type="submit" className={a.btnPrimary} disabled={saving}>
                    {editingProviderId !== null ? 'Guardar cambios' : 'Agregar proveedor'}
                  </button>
                </div>
              </div>
            </form>

            <section className={a.section}>
              <header className={a.sectionHead}>
                <h2 className={a.sectionTitle}>Proveedores registrados</h2>
              </header>
              <div className={a.tableWrap}>
                <table className={a.table}>
                  <thead>
                    <tr>
                      <th>Razón social</th>
                      <th>CUIT</th>
                      <th>Teléfono</th>
                      <th>Email</th>
                      <th>Estado</th>
                      <th className={a.right}>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {providers.map((prov) => (
                      <tr key={prov.id} className={!prov.active ? a.inactiveRow : undefined}>
                        <td>{prov.razonSocial}</td>
                        <td className={a.mono}>{prov.cuit}</td>
                        <td className={a.mono}>{prov.telefono || '—'}</td>
                        <td>{prov.email || '—'}</td>
                        <td>
                          <span className={a.badge} data-tone={prov.active ? 'ok' : 'danger'}>
                            {prov.active ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td>
                          <div className={a.actionsCell}>
                            <button
                              type="button"
                              className={`${a.btnGhost} ${a.btnSmall}`}
                              onClick={() => {
                                setEditingProviderId(prov.id);
                                setProvForm({
                                  razonSocial: prov.razonSocial,
                                  cuit: prov.cuit,
                                  telefono: prov.telefono ?? '',
                                  email: prov.email ?? '',
                                  direccion: prov.direccion ?? '',
                                });
                              }}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className={`${prov.active ? a.btnDanger : a.btnGhost} ${a.btnSmall}`}
                              disabled={saving}
                              onClick={async () => {
                                setSaving(true);
                                try {
                                  if (prov.active) await deleteProviderApi(prov.id);
                                  else await updateProviderApi(prov.id, { active: true });
                                  await reloadAll();
                                } catch (err) {
                                  setError(err instanceof Error ? err.message : 'Error cambiando estado.');
                                } finally {
                                  setSaving(false);
                                }
                              }}
                            >
                              {prov.active ? 'Dar de baja' : 'Reactivar'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
