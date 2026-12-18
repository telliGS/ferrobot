import { useCallback, useEffect, useState } from 'react';
import {
  assistantStatusApi,
  fetchAuditSummaryApi,
  fetchBackupsApi,
  fetchDashboardApi,
  fetchHealthApi,
  fetchSentEmailsApi,
  fetchUsersApi,
  type AdminUserDto,
  type AssistantMode,
  type AssistantStatusResponse,
  type AuditSummaryDto,
  type BackupMetadataDto,
  type DashboardKpisDto,
  type HealthResponse,
  type SectionId,
  type SessionUser,
} from '../lib/api';
import { count, money } from '../lib/format';
import a from '../styles/admin.module.css';
import s from './AdminDashboardView.module.css';

export type DashboardFlagId =
  | 'todos'
  | 'operacion'
  | 'stock'
  | 'control'
  | 'sistema'
  | 'atencion';

export type NavTarget = {
  catalogoTab?: 'productos' | 'categorias' | 'marcas' | 'reglas';
  inventarioTab?: 'movimientos' | 'alertas' | 'proveedores';
  reportesTab?: 'ventas' | 'reposicion' | 'inventario';
  sistemaTab?: 'backups' | 'usuarios' | 'comunicados' | 'auditoria';
  auditSoloAccesos?: boolean;
};

type AdminDashboardViewProps = {
  user: SessionUser;
  aiMode?: AssistantMode;
  togglingAiMode?: boolean;
  onChangeAiMode?: (mode: AssistantMode) => void;
  activeFlag: DashboardFlagId;
  onFlagChange: (flag: DashboardFlagId) => void;
  onNavigate: (section: SectionId, target?: NavTarget) => void;
};

type CardGroup = 'operacion' | 'stock' | 'control' | 'sistema';
type AlertTone = 'warn' | 'danger';
type StatusTone = 'neutral' | 'ok' | 'warn' | 'danger';

type DashboardModuleCard = {
  code: string;
  group: CardGroup;
  title: string;
  desc: string;
  metric: string;
  section: SectionId;
  target?: NavTarget;
  alertBadge?: string;
  alertTone?: AlertTone;
};

function fetchDashboardSources() {
  return Promise.allSettled([
    fetchDashboardApi(),
    fetchAuditSummaryApi(),
    assistantStatusApi(),
    fetchHealthApi(),
    fetchBackupsApi(),
    fetchUsersApi(),
    fetchSentEmailsApi(),
  ]);
}

export function AdminDashboardView({
  user,
  aiMode = 'online',
  togglingAiMode = false,
  onChangeAiMode,
  activeFlag,
  onFlagChange,
  onNavigate,
}: AdminDashboardViewProps) {
  const [dashboard, setDashboard] = useState<DashboardKpisDto | null>(null);
  const [auditSummary, setAuditSummary] = useState<AuditSummaryDto | null>(null);
  const [aiStatus, setAiStatus] = useState<AssistantStatusResponse | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [backups, setBackups] = useState<BackupMetadataDto[]>([]);
  const [users, setUsers] = useState<AdminUserDto[]>([]);
  const [sentEmailsCount, setSentEmailsCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyResults = useCallback(
    (results: Awaited<ReturnType<typeof fetchDashboardSources>>) => {
      const [kpiR, audR, aiR, healthR, bkR, usrR, mailR] = results;
      let failures = 0;

      if (kpiR.status === 'fulfilled') setDashboard(kpiR.value);
      else failures += 1;

      if (audR.status === 'fulfilled') setAuditSummary(audR.value);
      else failures += 1;

      if (aiR.status === 'fulfilled') setAiStatus(aiR.value);
      if (healthR.status === 'fulfilled') setHealth(healthR.value);
      if (bkR.status === 'fulfilled') setBackups(bkR.value);
      if (usrR.status === 'fulfilled') setUsers(usrR.value);
      if (mailR.status === 'fulfilled') setSentEmailsCount(mailR.value.length);

      setError(
        failures > 0
          ? 'Algunos indicadores no pudieron actualizarse en este momento. Verificá que el backend y MySQL estén activos.'
          : null,
      );
      setLoading(false);
      setRefreshing(false);
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;
    void fetchDashboardSources().then((results) => {
      if (cancelled) return;
      applyResults(results);
    });
    return () => {
      cancelled = true;
    };
  }, [applyResults]);

  useEffect(() => {
    let cancelled = false;
    assistantStatusApi()
      .then((res) => {
        if (!cancelled) setAiStatus(res);
      })
      .catch(() => {
        // Conserva el último estado conocido si el backend no responde.
      });
    return () => {
      cancelled = true;
    };
  }, [aiMode]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    void fetchDashboardSources().then(applyResults);
  }, [applyResults]);

  const activeUsersCount = users.filter((u) => u.active).length;
  const last24 = auditSummary?.ultimas24h;
  const alertasPendientes = dashboard?.alertasPendientes ?? 0;
  const variantesSinStock = dashboard?.variantesSinStock ?? 0;
  const variantesBajoMinimo = dashboard?.variantesBajoMinimo ?? 0;
  const loginsFallidos = last24?.loginsFallidos ?? 0;
  const accesosDenegados = last24?.accesosDenegados ?? 0;
  const securityAlerts = auditSummary?.alertasSeguridad ?? [];

  const dbTone: StatusTone = health?.db === 'connected' ? 'ok' : health ? 'danger' : 'neutral';
  const dbLabel =
    health?.db === 'connected' ? 'MySQL OK' : health ? 'MySQL Error' : 'MySQL verificando';

  const aiTone: StatusTone =
    aiMode === 'offline'
      ? aiStatus?.provider === 'offline'
        ? 'warn'
        : 'ok'
      : aiStatus?.provider === 'groq' || aiStatus?.provider === 'ollama'
        ? 'ok'
        : aiStatus
          ? 'warn'
          : 'neutral';
  const aiLabel =
    aiMode === 'offline'
      ? aiStatus?.provider === 'offline'
        ? 'IA Offline'
        : 'IA Ollama local (Offline)'
      : aiStatus
        ? aiStatus.provider === 'groq'
          ? 'IA Groq nube'
          : aiStatus.provider === 'ollama'
            ? 'IA Ollama local'
            : 'IA Offline'
        : 'IA verificando';

  const stockSummaryTone: AlertTone | undefined = alertasPendientes > 0 ? 'warn' : undefined;
  const securitySummaryTone: AlertTone | undefined =
    loginsFallidos >= 3 ? 'danger' : accesosDenegados > 0 ? 'warn' : undefined;

  const logAlertTone: AlertTone | undefined =
    loginsFallidos >= 3 ? 'danger' : accesosDenegados > 0 ? 'warn' : undefined;

  const moduleCards: DashboardModuleCard[] = [
    {
      code: 'POS',
      group: 'operacion',
      title: 'Punto de Venta',
      desc: 'Cobro en mostrador y remito interno',
      metric: dashboard ? `${count(dashboard.ventasHoy)} venta(s) hoy` : 'Atajo F1',
      section: 'pos',
    },
    {
      code: 'CAJA',
      group: 'operacion',
      title: 'Caja y Ventas',
      desc: 'Arqueo por medio de pago y anulaciones',
      metric: dashboard ? money(dashboard.recaudacionHoy) : 'Global',
      section: 'caja',
    },
    {
      code: 'CAT',
      group: 'stock',
      title: 'Catálogo y Variantes',
      desc: 'Productos, medidas, precios, costos y marcas',
      metric: dashboard ? `Stock ${money(dashboard.valorInventarioVenta)}` : 'Baja lógica',
      section: 'catalogo',
      target: { catalogoTab: 'productos' },
    },
    {
      code: 'INV',
      group: 'stock',
      title: 'Movimientos de Stock',
      desc: 'Ingresos por compra, egresos y ajustes',
      metric: last24 ? `${count(last24.ajustesStock)} ajuste(s) 24h` : 'Trazable',
      section: 'inventario',
      target: { inventarioTab: 'movimientos' },
    },
    {
      code: 'ALE',
      group: 'stock',
      title: 'Alertas de Stock',
      desc: 'Variantes bajo mínimo o agotadas',
      metric: dashboard
        ? `${count(variantesSinStock)} sin stock · ${count(variantesBajoMinimo)} bajo mín.`
        : '—',
      section: 'inventario',
      target: { inventarioTab: 'alertas' },
      alertBadge:
        alertasPendientes > 0 ? `${count(alertasPendientes)} pendiente(s)` : undefined,
      alertTone: alertasPendientes > 0 ? 'warn' : undefined,
    },
    {
      code: 'PRV',
      group: 'stock',
      title: 'Proveedores',
      desc: 'Razón social, CUIT y contacto para compras',
      metric: 'Gestión ABM',
      section: 'inventario',
      target: { inventarioTab: 'proveedores' },
    },
    {
      code: 'REP',
      group: 'control',
      title: 'Reportes Oficiales',
      desc: 'Ventas, reposición e inventario valorado',
      metric: 'Excel (.xls) · CSV',
      section: 'reportes',
      target: { reportesTab: 'ventas' },
    },
    {
      code: 'LOG',
      group: 'control',
      title: 'Logs y Auditoría',
      desc: 'Ingresos, sesiones, fallidos y eventos 403',
      metric: last24
        ? `${count(last24.loginsExitosos)} OK · ${count(loginsFallidos)} fall.`
        : 'Auditoría 24h',
      section: 'sistema',
      target: { sistemaTab: 'auditoria', auditSoloAccesos: true },
      alertBadge: logAlertTone ? 'Revisar' : undefined,
      alertTone: logAlertTone,
    },
    {
      code: 'MAIL',
      group: 'sistema',
      title: 'Correos y Comunicados',
      desc: 'Envío de mails y avisos internos al personal',
      metric: `${count(sentEmailsCount)} enviado(s)`,
      section: 'sistema',
      target: { sistemaTab: 'comunicados' },
    },
    {
      code: 'USR',
      group: 'sistema',
      title: 'Usuarios y Claves',
      desc: 'Alta de personal y códigos de recuperación',
      metric: `${count(activeUsersCount)} activo(s)`,
      section: 'sistema',
      target: { sistemaTab: 'usuarios' },
    },
    {
      code: 'BCK',
      group: 'sistema',
      title: 'Backups y Restore',
      desc: 'Respaldos cifrados .enc, .json y .sql',
      metric: `${count(backups.length)} respaldo(s)`,
      section: 'sistema',
      target: { sistemaTab: 'backups' },
      alertBadge: !loading && backups.length === 0 ? 'Sin backup' : undefined,
      alertTone: !loading && backups.length === 0 ? 'warn' : undefined,
    },
    {
      code: 'IA',
      group: 'sistema',
      title: 'Ferrobot IA y Reglas',
      desc: 'Sinónimos de ferretería y caché vectorial',
      metric: aiStatus ? `${count(aiStatus.cached_vectors)} vectores` : 'Groq / Ollama',
      section: 'catalogo',
      target: { catalogoTab: 'reglas' },
      alertBadge: aiStatus?.provider === 'offline' ? 'Offline' : undefined,
      alertTone: aiStatus?.provider === 'offline' ? 'warn' : undefined,
    },
  ];

  const countsByGroup: Record<CardGroup, number> = {
    operacion: 0,
    stock: 0,
    control: 0,
    sistema: 0,
  };
  let attentionCount = 0;

  for (const card of moduleCards) {
    countsByGroup[card.group] += 1;
    if (card.alertTone === 'warn' || card.alertTone === 'danger') {
      attentionCount += 1;
    }
  }

  const effectiveFlag: DashboardFlagId =
    activeFlag === 'atencion' && attentionCount === 0 ? 'todos' : activeFlag;

  const flagItems: Array<{
    id: DashboardFlagId;
    label: string;
    total: number;
    tone?: 'warn';
  }> = [
    { id: 'todos', label: 'Todos', total: moduleCards.length },
    { id: 'operacion', label: 'Operación', total: countsByGroup.operacion },
    { id: 'stock', label: 'Catálogo y Stock', total: countsByGroup.stock },
    { id: 'control', label: 'Reportes y Control', total: countsByGroup.control },
    { id: 'sistema', label: 'Equipo y Sistema', total: countsByGroup.sistema },
  ];

  if (attentionCount > 0) {
    flagItems.push({
      id: 'atencion',
      label: 'Atención',
      total: attentionCount,
      tone: 'warn',
    });
  }

  const visibleCards =
    effectiveFlag === 'todos'
      ? moduleCards
      : effectiveFlag === 'atencion'
        ? moduleCards.filter((card) => card.alertTone === 'warn' || card.alertTone === 'danger')
        : moduleCards.filter((card) => card.group === effectiveFlag);

  const primarySecurityAlert = securityAlerts[0];

  return (
    <div className={a.page}>
      <div className={a.scroll}>
        <div className={s.wrap}>
          <header className={s.header}>
            <div className={s.headerCopy}>
              <h1 className={s.headerTitle}>Panel de Administración</h1>
              <p className={s.statusLine}>
                <span>Hola, {user.name}</span>
                <span className={s.sep} aria-hidden="true">
                  ·
                </span>
                <span className={s.statusItem} data-tone={dbTone}>
                  <span className={s.dot} aria-hidden="true" />
                  {dbLabel}
                </span>
                <span className={s.sep} aria-hidden="true">
                  ·
                </span>
                <span className={s.statusItem} data-tone={aiTone}>
                  <span className={s.dot} aria-hidden="true" />
                  {aiLabel}
                </span>
              </p>
            </div>

            <div className={s.headerActions}>
              {onChangeAiMode && (
                <div className={s.modeSwitch} role="group" aria-label="Modo de conexión IA">
                  <button
                    type="button"
                    className={s.modeOption}
                    data-option="online"
                    data-active={aiMode === 'online'}
                    aria-pressed={aiMode === 'online'}
                    disabled={togglingAiMode}
                    onClick={() => onChangeAiMode('online')}
                    title="Groq nube con fallback automático a Ollama local"
                  >
                    <span className={s.modeDot} aria-hidden="true" />
                    Online
                  </button>
                  <button
                    type="button"
                    className={s.modeOption}
                    data-option="offline"
                    data-active={aiMode === 'offline'}
                    aria-pressed={aiMode === 'offline'}
                    disabled={togglingAiMode}
                    onClick={() => onChangeAiMode('offline')}
                    title="Solo Ollama local, sin esperar internet"
                  >
                    <span className={s.modeDot} aria-hidden="true" />
                    Offline
                  </button>
                </div>
              )}
              <button
                type="button"
                className={`${a.btnGhost} ${a.btnSmall}`}
                onClick={() => onNavigate('ayuda')}
              >
                Manual de usuario
              </button>
              <button
                type="button"
                className={`${a.btnGhost} ${a.btnSmall}`}
                disabled={refreshing}
                onClick={handleRefresh}
              >
                {refreshing ? 'Actualizando…' : 'Actualizar'}
              </button>
            </div>
          </header>

          {error && <p className={a.bannerError}>{error}</p>}

          {loading ? (
            <p className={a.empty}>Cargando panel administrativo…</p>
          ) : (
            <>
              <section className={s.summaryStrip} aria-label="Resumen operativo">
                <div className={s.summaryItem}>
                  <span className={s.summaryLabel}>Recaudación hoy</span>
                  <span className={s.summaryValue} data-tone="ok">
                    {money(dashboard?.recaudacionHoy ?? 0)}
                  </span>
                  <span className={s.summarySub}>
                    {count(dashboard?.ventasHoy ?? 0)} venta(s)
                  </span>
                </div>

                <div className={s.summaryItem}>
                  <span className={s.summaryLabel}>Recaudación mes</span>
                  <span className={s.summaryValue}>
                    {money(dashboard?.recaudacionMes ?? 0)}
                  </span>
                  <span className={s.summarySub}>
                    {count(dashboard?.ventasMes ?? 0)} venta(s)
                  </span>
                </div>

                <button
                  type="button"
                  className={s.summaryBtn}
                  onClick={() => onNavigate('inventario', { inventarioTab: 'alertas' })}
                >
                  <span className={s.summaryLabel}>Alertas de stock</span>
                  <span className={s.summaryValue} data-tone={stockSummaryTone}>
                    {count(alertasPendientes)}
                  </span>
                  <span className={s.summarySub}>
                    {alertasPendientes === 0
                      ? 'Al día'
                      : `${count(variantesSinStock)} sin stock · ${count(variantesBajoMinimo)} bajo mín.`}
                  </span>
                </button>

                <button
                  type="button"
                  className={s.summaryBtn}
                  onClick={() =>
                    onNavigate('sistema', {
                      sistemaTab: 'auditoria',
                      auditSoloAccesos: true,
                    })
                  }
                >
                  <span className={s.summaryLabel}>Seguridad 24h</span>
                  <span className={s.summaryValue} data-tone={securitySummaryTone}>
                    {count(last24?.loginsExitosos ?? 0)} ingresos
                  </span>
                  <span className={s.summarySub}>
                    {count(loginsFallidos)} fallidos · {count(accesosDenegados)} denegados
                  </span>
                </button>
              </section>

              {primarySecurityAlert && (
                <div
                  className={s.criticalLine}
                  data-severity={primarySecurityAlert.severidad}
                  role="status"
                >
                  <span className={s.criticalText}>
                    {primarySecurityAlert.mensaje}
                    {securityAlerts.length > 1
                      ? ` (+${count(securityAlerts.length - 1)} más)`
                      : ''}
                  </span>
                  <button
                    type="button"
                    className={`${a.btnGhost} ${a.btnSmall}`}
                    onClick={() =>
                      onNavigate('sistema', {
                        sistemaTab: 'auditoria',
                        auditSoloAccesos: true,
                      })
                    }
                  >
                    Revisar logs →
                  </button>
                </div>
              )}

              <section className={s.selectorSection} aria-label="Módulos de administración">
                <div
                  className={s.flagBar}
                  role="tablist"
                  aria-label="Filtrar módulos por categoría"
                >
                  {flagItems.map((flag) => {
                    const isActive = effectiveFlag === flag.id;
                    return (
                      <button
                        key={flag.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-controls="admin-dashboard-grid"
                        data-active={isActive}
                        data-tone={flag.tone}
                        className={s.flagBtn}
                        onClick={() => onFlagChange(flag.id)}
                      >
                        <span className={s.flagLabel}>{flag.label}</span>
                        <span className={s.flagCount}>{count(flag.total)}</span>
                      </button>
                    );
                  })}
                </div>

                <div
                  id="admin-dashboard-grid"
                  role="tabpanel"
                  className={s.cardsGrid}
                >
                  {visibleCards.map((card) => (
                    <button
                      key={card.code}
                      type="button"
                      className={s.card}
                      data-alert={card.alertTone}
                      onClick={() => onNavigate(card.section, card.target)}
                    >
                      <div className={s.cardTop}>
                        <span className={s.cardCode}>{card.code}</span>
                        {card.alertBadge && (
                          <span className={s.alertPill} data-tone={card.alertTone}>
                            {card.alertBadge}
                          </span>
                        )}
                      </div>

                      <div className={s.cardBody}>
                        <span className={s.cardTitle}>{card.title}</span>
                        <span className={s.cardDesc}>{card.desc}</span>
                      </div>

                      <div className={s.cardFoot}>
                        <span className={s.cardMetric}>{card.metric}</span>
                        <span className={s.cardArrow} aria-hidden="true">
                          →
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
