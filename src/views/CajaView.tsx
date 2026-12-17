import { useEffect, useState } from 'react';
import { ReceiptSheet } from '../components/ReceiptSheet';
import type { PaymentMethod, ReceiptData } from '../data/sale';
import {
  cancelSaleApi,
  fetchCashCloseApi,
  fetchSaleByIdApi,
  fetchSalesApi,
  type ApiSaleSummary,
  type CashCloseResponse,
  type PaginationMeta,
  type SessionUser,
} from '../lib/api';
import { count, dateTime, money } from '../lib/format';
import a from '../styles/admin.module.css';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

type CajaViewProps = {
  user: SessionUser;
};

export function CajaView({ user }: CajaViewProps) {
  const isAdmin = user.role === 'ADMIN';
  const [from, setFrom] = useState(() => todayIso());
  const [to, setTo] = useState(() => todayIso());
  const [estado, setEstado] = useState<'' | 'CONFIRMADA' | 'ANULADA'>('');
  const [formaPago, setFormaPago] = useState<'' | PaymentMethod>('');
  const [page, setPage] = useState(1);

  const [cashClose, setCashClose] = useState<CashCloseResponse | null>(null);
  const [sales, setSales] = useState<ApiSaleSummary[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<ReceiptData | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  async function reload(params: {
    from: string;
    to: string;
    estado: '' | 'CONFIRMADA' | 'ANULADA';
    formaPago: '' | PaymentMethod;
    page: number;
  }) {
    setLoading(true);
    setError(null);
    try {
      const [closeData, listData] = await Promise.all([
        fetchCashCloseApi({ from: params.from, to: params.to }),
        fetchSalesApi({
          from: params.from,
          to: params.to,
          estado: params.estado || undefined,
          formaPago: params.formaPago || undefined,
          page: params.page,
          limit: 20,
        }),
      ]);
      setCashClose(closeData);
      setSales(listData.items);
      setPagination(listData.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la caja.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    const today = todayIso();
    Promise.all([
      fetchCashCloseApi({ from: today, to: today }),
      fetchSalesApi({ from: today, to: today, page: 1, limit: 20 }),
    ])
      .then(([closeData, listData]) => {
        if (cancelled) return;
        setCashClose(closeData);
        setSales(listData.items);
        setPagination(listData.pagination);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'No se pudo cargar la caja.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleOpenReceipt(saleId: number) {
    setBusyId(saleId);
    setError(null);
    try {
      const detail = await fetchSaleByIdApi(saleId);
      setSelectedReceipt({
        number: detail.number,
        at: new Date(detail.at),
        payment: detail.payment,
        status: detail.status,
        sellerName: detail.seller.name,
        notes: detail.notes,
        lines: detail.lines.map((item) => ({
          key: `${item.variantId}`,
          productName: item.productName,
          variantLabel: item.variantLabel,
          qty: item.qty,
          unitPrice: item.unitPrice,
          subtotal: item.subtotal,
        })),
        total: detail.total,
        pricing: detail.pricing,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo abrir el remito.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancelSale(saleId: number) {
    setBusyId(saleId);
    setError(null);
    setNotice(null);
    try {
      const cancelledSale = await cancelSaleApi(saleId);
      setConfirmCancelId(null);
      setNotice(
        `Venta ${cancelledSale.number} anulada correctamente. El stock fue reintegrado.`,
      );
      await reload({ from, to, estado, formaPago, page });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo anular la venta.');
    } finally {
      setBusyId(null);
    }
  }

  const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.limit));

  return (
    <div className={a.page}>
      <div className={a.toolbar}>
        <div className={a.field}>
          <label className={a.label} htmlFor="caja-from">
            Desde
          </label>
          <input
            id="caja-from"
            type="date"
            className={a.input}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div className={a.field}>
          <label className={a.label} htmlFor="caja-to">
            Hasta
          </label>
          <input
            id="caja-to"
            type="date"
            className={a.input}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <div className={a.field}>
          <label className={a.label} htmlFor="caja-pay">
            Medio interno
          </label>
          <select
            id="caja-pay"
            className={a.select}
            value={formaPago}
            onChange={(e) => setFormaPago(e.target.value as '' | PaymentMethod)}
          >
            <option value="">Todos</option>
            <option value="efectivo">Efectivo</option>
            <option value="transferencia">Transferencia</option>
            <option value="tarjeta">Tarjeta</option>
          </select>
        </div>
        <div className={a.field}>
          <label className={a.label} htmlFor="caja-status">
            Estado
          </label>
          <select
            id="caja-status"
            className={a.select}
            value={estado}
            onChange={(e) =>
              setEstado(e.target.value as '' | 'CONFIRMADA' | 'ANULADA')
            }
          >
            <option value="">Todos</option>
            <option value="CONFIRMADA">Confirmada</option>
            <option value="ANULADA">Anulada</option>
          </select>
        </div>
        <button
          type="button"
          className={a.btnPrimary}
          onClick={() => {
            setPage(1);
            void reload({ from, to, estado, formaPago, page: 1 });
          }}
        >
          Aplicar
        </button>
        <button
          type="button"
          className={a.btnGhost}
          onClick={() => {
            const today = todayIso();
            setFrom(today);
            setTo(today);
            setEstado('');
            setFormaPago('');
            setPage(1);
            void reload({ from: today, to: today, estado: '', formaPago: '', page: 1 });
          }}
        >
          Hoy
        </button>
      </div>

      <div className={a.scroll}>
        {error && <p className={a.bannerError}>{error}</p>}
        {notice && <p className={a.bannerOk}>{notice}</p>}

        {cashClose && (
          <section className={a.kpiGrid} aria-label="Resumen de arqueo de caja">
            <div className={a.kpiCell}>
              <span className={a.kpiLabel}>Total confirmado</span>
              <span className={a.kpiValue} data-tone="ok">
                {money(cashClose.totalConfirmado)}
              </span>
              <span className={a.kpiSub}>
                {count(cashClose.cantidadConfirmadas)} remito(s) ·{' '}
                {isAdmin ? 'Caja global' : 'Tus ventas'}
              </span>
            </div>
            <div className={a.kpiCell}>
              <span className={a.kpiLabel}>Efectivo</span>
              <span className={a.kpiValue}>
                {money(cashClose.porFormaPago.efectivo.total)}
              </span>
              <span className={a.kpiSub}>
                {count(cashClose.porFormaPago.efectivo.count)} op.
              </span>
            </div>
            <div className={a.kpiCell}>
              <span className={a.kpiLabel}>Transferencia</span>
              <span className={a.kpiValue}>
                {money(cashClose.porFormaPago.transferencia.total)}
              </span>
              <span className={a.kpiSub}>
                {count(cashClose.porFormaPago.transferencia.count)} op.
              </span>
            </div>
            <div className={a.kpiCell}>
              <span className={a.kpiLabel}>Tarjeta</span>
              <span className={a.kpiValue}>
                {money(cashClose.porFormaPago.tarjeta.total)}
              </span>
              <span className={a.kpiSub}>
                {count(cashClose.porFormaPago.tarjeta.count)} op.
              </span>
            </div>
            <div className={a.kpiCell}>
              <span className={a.kpiLabel}>Anuladas</span>
              <span
                className={a.kpiValue}
                data-tone={cashClose.cantidadAnuladas > 0 ? 'warn' : undefined}
              >
                {money(cashClose.totalAnulado)}
              </span>
              <span className={a.kpiSub}>
                {count(cashClose.cantidadAnuladas)} remito(s)
              </span>
            </div>
          </section>
        )}

        {isAdmin && cashClose?.porVendedor && cashClose.porVendedor.length > 0 && (
          <section className={a.section}>
            <header className={a.sectionHead}>
              <h2 className={a.sectionTitle}>Desglose por vendedor</h2>
              <span className={a.sectionMeta}>
                {cashClose.from} a {cashClose.to}
              </span>
            </header>
            <div className={a.tableWrap}>
              <table className={a.table}>
                <thead>
                  <tr>
                    <th>Vendedor</th>
                    <th className={a.right}>Ventas</th>
                    <th className={a.right}>Total recaudado</th>
                  </tr>
                </thead>
                <tbody>
                  {cashClose.porVendedor.map((seller) => (
                    <tr key={seller.userId}>
                      <td>{seller.name}</td>
                      <td className={a.right}>{count(seller.count)}</td>
                      <td className={a.right}>{money(seller.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <section className={a.section}>
          <header className={a.sectionHead}>
            <h2 className={a.sectionTitle}>Historial de remitos internos</h2>
            <span className={a.sectionMeta}>
              {count(pagination.total)} registros · Página {pagination.page} de {totalPages}
            </span>
          </header>

          {loading ? (
            <p className={a.empty}>Consultando caja…</p>
          ) : sales.length === 0 ? (
            <p className={a.empty}>No hay ventas registradas para el período y filtros seleccionados.</p>
          ) : (
            <div className={a.tableWrap}>
              <table className={a.table}>
                <thead>
                  <tr>
                    <th>Remito</th>
                    <th>Fecha</th>
                    <th>Vendedor</th>
                    <th>Pago</th>
                    <th>Estado</th>
                    <th>Detalle interno</th>
                    <th className={a.right}>Total</th>
                    <th className={a.right}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {sales.map((item) => (
                    <tr
                      key={item.id}
                      className={item.status === 'ANULADA' ? a.inactiveRow : undefined}
                    >
                      <td className={a.mono}>{item.number}</td>
                      <td className={a.mono}>{dateTime(new Date(item.at))}</td>
                      <td>{item.seller.name}</td>
                      <td className={a.mono}>{item.payment}</td>
                      <td>
                        <span
                          className={a.badge}
                          data-tone={item.status === 'CONFIRMADA' ? 'ok' : 'danger'}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td>{item.notes || '—'}</td>
                      <td className={a.right}>{money(item.total)}</td>
                      <td>
                        <div className={a.actionsCell}>
                          <button
                            type="button"
                            className={`${a.btnGhost} ${a.btnSmall}`}
                            disabled={busyId === item.id}
                            onClick={() => void handleOpenReceipt(item.id)}
                          >
                            Ver remito
                          </button>
                          {isAdmin &&
                            item.status === 'CONFIRMADA' &&
                            (confirmCancelId === item.id ? (
                              <>
                                <button
                                  type="button"
                                  className={`${a.btnDanger} ${a.btnSmall}`}
                                  disabled={busyId === item.id}
                                  onClick={() => void handleCancelSale(item.id)}
                                >
                                  Confirmar anulación
                                </button>
                                <button
                                  type="button"
                                  className={`${a.btnGhost} ${a.btnSmall}`}
                                  onClick={() => setConfirmCancelId(null)}
                                >
                                  No
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className={`${a.btnDanger} ${a.btnSmall}`}
                                onClick={() => setConfirmCancelId(item.id)}
                              >
                                Anular
                              </button>
                            ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className={a.toolbar}>
              <button
                type="button"
                className={`${a.btnGhost} ${a.btnSmall}`}
                disabled={page <= 1}
                onClick={() => {
                  const next = page - 1;
                  setPage(next);
                  void reload({ from, to, estado, formaPago, page: next });
                }}
              >
                Anterior
              </button>
              <span className={a.sectionMeta}>
                Página {page} / {totalPages}
              </span>
              <button
                type="button"
                className={`${a.btnGhost} ${a.btnSmall}`}
                disabled={page >= totalPages}
                onClick={() => {
                  const next = page + 1;
                  setPage(next);
                  void reload({ from, to, estado, formaPago, page: next });
                }}
              >
                Siguiente
              </button>
            </div>
          )}
        </section>
      </div>

      {selectedReceipt && (
        <ReceiptSheet
          sale={selectedReceipt}
          closeLabel="Cerrar"
          onClose={() => setSelectedReceipt(null)}
        />
      )}
    </div>
  );
}
