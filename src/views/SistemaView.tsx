import { useEffect, useState, type FormEvent } from 'react';
import {
  createBackupApi,
  createUserApi,
  deleteBackupApi,
  deleteNotificationApi,
  downloadAuditCsvApi,
  downloadBackupApi,
  downloadEmailEmlApi,
  fetchAuditLogsApi,
  fetchAuditSummaryApi,
  fetchBackupsApi,
  fetchSentEmailsApi,
  fetchSentNotificationsApi,
  fetchUsersApi,
  generateUserResetTokenApi,
  resetUserPasswordDirectApi,
  restoreBackupApi,
  sendEmployeeEmailApi,
  updateUserApi,
  type AdminUserDto,
  type AuditLogDto,
  type AuditSummaryDto,
  type BackupMetadataDto,
  type CorreoDespachoDto,
  type GeneratedResetTokenDto,
  type PaginationMeta,
  type SentNotificationDto,
  type SessionUser,
  type UserRole,
} from '../lib/api';
import { count, dateTime } from '../lib/format';
import a from '../styles/admin.module.css';

type SysTab = 'backups' | 'usuarios' | 'comunicados' | 'auditoria';

const EMAIL_TEMPLATES: Array<{
  label: string;
  prioridad: 'INFO' | 'AVISO' | 'URGENTE';
  asunto: string;
  mensaje: string;
}> = [
  {
    label: 'Horario / Turno',
    prioridad: 'AVISO',
    asunto: 'Actualización de horario de turno',
    mensaje:
      'Hola. Se informa una actualización en los horarios de atención de esta semana. Por favor confirmá lectura desde tu bandeja de avisos.',
  },
  {
    label: 'Inventario',
    prioridad: 'INFO',
    asunto: 'Conteo físico y revisión de stock mínimo',
    mensaje:
      'Antes de cerrar la jornada, revisemos físicamente los productos que figuran bajo stock mínimo para preparar el pedido a proveedores.',
  },
  {
    label: 'Aviso urgente',
    prioridad: 'URGENTE',
    asunto: 'Aviso urgente de mostrador',
    mensaje:
      'Por favor revisar este aviso urgente antes de continuar emitiendo remitos y marcar como leído.',
  },
  {
    label: 'Cierre de caja',
    prioridad: 'INFO',
    asunto: 'Recordatorio de cierre de caja',
    mensaje:
      'Recordá controlar efectivo, transferencias y comprobantes REM en la sección CAJA antes de finalizar tu turno.',
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type SistemaViewProps = {
  currentUser: SessionUser;
  initialTab?: SysTab;
  initialAuditSoloAccesos?: boolean;
};

export function SistemaView({
  currentUser,
  initialTab = 'backups',
  initialAuditSoloAccesos = false,
}: SistemaViewProps) {
  const [tab, setTab] = useState<SysTab>(initialTab);
  const [backups, setBackups] = useState<BackupMetadataDto[]>([]);
  const [users, setUsers] = useState<AdminUserDto[]>([]);
  const [sentEmails, setSentEmails] = useState<CorreoDespachoDto[]>([]);
  const [sentNotifs, setSentNotifs] = useState<SentNotificationDto[]>([]);
  const [auditSummary, setAuditSummary] = useState<AuditSummaryDto | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogDto[]>([]);
  const [auditPagination, setAuditPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 30,
    total: 0,
  });

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Restore backup confirmación
  const [restoreTarget, setRestoreTarget] = useState<string | null>(null);
  const [restoreConfirmText, setRestoreConfirmText] = useState('');

  // Usuarios
  const [uName, setUName] = useState('');
  const [uUsername, setUUsername] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [uRole, setURole] = useState<UserRole>('VENDEDOR');
  const [generatedToken, setGeneratedToken] = useState<GeneratedResetTokenDto | null>(null);
  const [directPwdUserId, setDirectPwdUserId] = useState<number | null>(null);
  const [directPwdValue, setDirectPwdValue] = useState('');

  // Correos y comunicados
  const [mailScope, setMailScope] = useState<'TODOS' | 'VENDEDORES' | 'INDIVIDUAL'>('TODOS');
  const [mailDestId, setMailDestId] = useState('');
  const [mailSubject, setMailSubject] = useState('');
  const [mailMessage, setMailMessage] = useState('');
  const [mailPriority, setMailPriority] = useState<'INFO' | 'AVISO' | 'URGENTE'>('INFO');
  const [mailExpires, setMailExpires] = useState('');
  const [mailPublishInbox, setMailPublishInbox] = useState(true);
  const [previewEmail, setPreviewEmail] = useState<CorreoDespachoDto | null>(null);

  // Auditoría y Logs de ingreso filtros
  const [auditSoloAccesos, setAuditSoloAccesos] = useState(initialAuditSoloAccesos);
  const [auditResultFilter, setAuditResultFilter] = useState<'' | 'OK' | 'ERROR' | 'DENEGADO'>('');
  const [auditUserFilter, setAuditUserFilter] = useState('');
  const [auditFrom, setAuditFrom] = useState('');
  const [auditTo, setAuditTo] = useState('');
  const [auditPage, setAuditPage] = useState(1);

  async function reloadAll(opts?: {
    soloAccesos?: boolean;
    resultado?: '' | 'OK' | 'ERROR' | 'DENEGADO';
    usuarioId?: string;
    from?: string;
    to?: string;
    page?: number;
  }) {
    const nextSolo = opts?.soloAccesos ?? auditSoloAccesos;
    const nextRes = opts?.resultado ?? auditResultFilter;
    const nextUser = opts?.usuarioId ?? auditUserFilter;
    const nextFrom = opts?.from ?? auditFrom;
    const nextTo = opts?.to ?? auditTo;
    const nextPage = opts?.page ?? auditPage;

    setError(null);
    try {
      const [bks, usrs, emails, notifs, audSum, audList] = await Promise.all([
        fetchBackupsApi(),
        fetchUsersApi(),
        fetchSentEmailsApi(),
        fetchSentNotificationsApi(),
        fetchAuditSummaryApi(),
        fetchAuditLogsApi({
          soloAccesos: nextSolo || undefined,
          resultado: nextRes || undefined,
          usuarioId: nextUser ? Number(nextUser) : undefined,
          from: nextFrom || undefined,
          to: nextTo || undefined,
          page: nextPage,
          limit: 30,
        }),
      ]);
      setBackups(bks);
      setUsers(usrs);
      setSentEmails(emails);
      setSentNotifs(notifs);
      setAuditSummary(audSum);
      setAuditLogs(audList.items);
      setAuditPagination(audList.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los datos del sistema.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchBackupsApi(),
      fetchUsersApi(),
      fetchSentEmailsApi(),
      fetchSentNotificationsApi(),
      fetchAuditSummaryApi(),
      fetchAuditLogsApi({
        soloAccesos: initialAuditSoloAccesos || undefined,
        page: 1,
        limit: 30,
      }),
    ])
      .then(([bks, usrs, emails, notifs, audSum, audList]) => {
        if (cancelled) return;
        setBackups(bks);
        setUsers(usrs);
        setSentEmails(emails);
        setSentNotifs(notifs);
        setAuditSummary(audSum);
        setAuditLogs(audList.items);
        setAuditPagination(audList.pagination);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'No se pudieron cargar los datos del sistema.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialAuditSoloAccesos]);

  async function handleCreateBackup(format: 'enc' | 'json' | 'sql') {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const created = await createBackupApi(format);
      setNotice(
        `Backup ${created.filename} creado (${formatBytes(created.sizeBytes)}${created.encrypted ? ', cifrado AES-256-GCM' : ''}).`,
      );
      await reloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo generar el backup.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRestoreBackup() {
    if (!restoreTarget || restoreConfirmText.trim() !== 'RESTAURAR') return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await restoreBackupApi(restoreTarget);
      const totalRows = Object.values(res.restoredTables).reduce((acc, n) => acc + n, 0);
      setRestoreTarget(null);
      setRestoreConfirmText('');
      setNotice(
        `Restauración completa desde ${res.filename} (${count(totalRows)} registros restaurados en transacción).`,
      );
      await reloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo restaurar el backup.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const created = await createUserApi({
        nombre: uName.trim(),
        username: uUsername.trim(),
        email: uEmail.trim(),
        password: uPassword,
        rol: uRole,
      });
      setUName('');
      setUUsername('');
      setUEmail('');
      setUPassword('');
      setNotice(`Usuario ${created.username} (${created.role}) creado.`);
      await reloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el usuario.');
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerateResetToken(userId: number) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const tokenData = await generateUserResetTokenApi(userId);
      setGeneratedToken(tokenData);
      setNotice(
        `Código temporal generado para ${tokenData.username}. Vence en ${tokenData.expiresInMinutes} minutos (un solo uso).`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo generar el código.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDirectPasswordReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (directPwdUserId === null || !directPwdValue) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await resetUserPasswordDirectApi(directPwdUserId, directPwdValue);
      setDirectPwdUserId(null);
      setDirectPwdValue('');
      setNotice('Contraseña restablecida y sesiones anteriores revocadas.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la contraseña.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSendEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mailScope === 'INDIVIDUAL' && !mailDestId) {
      setError('Seleccioná el empleado destinatario para el envío individual.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const sent = await sendEmployeeEmailApi({
        alcance: mailScope,
        destinatarioId: mailScope === 'INDIVIDUAL' ? Number(mailDestId) : null,
        asunto: mailSubject.trim(),
        mensaje: mailMessage.trim(),
        prioridad: mailPriority,
        publicarEnBandeja: mailPublishInbox,
        expiraEn: mailExpires || null,
      });
      setMailSubject('');
      setMailMessage('');
      setMailDestId('');
      setMailExpires('');
      setNotice(
        `Correo despachado a ${sent.cantidadDestinatarios} destinatario(s) · ${sent.detalleEntrega}`,
      );
      await reloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar el correo.');
    } finally {
      setBusy(false);
    }
  }

  const activeUsers = users.filter((u) => u.active);
  const activeVendedores = activeUsers.filter((u) => u.role === 'VENDEDOR');
  const auditTotalPages = Math.max(1, Math.ceil(auditPagination.total / auditPagination.limit));

  return (
    <div className={a.page}>
      <nav className={a.subnav} aria-label="Subsecciones de administración">
        <div className={a.subnavTabs}>
          <button
            type="button"
            className={a.subtab}
            data-active={tab === 'backups'}
            onClick={() => setTab('backups')}
          >
            Backups ({backups.length})
          </button>
          <button
            type="button"
            className={a.subtab}
            data-active={tab === 'usuarios'}
            onClick={() => setTab('usuarios')}
          >
            Usuarios ({users.length})
          </button>
          <button
            type="button"
            className={a.subtab}
            data-active={tab === 'comunicados'}
            onClick={() => setTab('comunicados')}
          >
            Correos y Comunicados ({sentEmails.length})
          </button>
          <button
            type="button"
            className={a.subtab}
            data-active={tab === 'auditoria'}
            onClick={() => setTab('auditoria')}
          >
            Logs de Ingreso y Auditoría
          </button>
        </div>
      </nav>

      <div className={a.scroll}>
        {error && <p className={a.bannerError}>{error}</p>}
        {notice && <p className={a.bannerOk}>{notice}</p>}
        {loading && <p className={a.empty}>Cargando panel de sistema…</p>}

        {!loading && tab === 'backups' && (
          <>
            <section className={a.section}>
              <header className={a.sectionHead}>
                <h2 className={a.sectionTitle}>Generar copia de seguridad (BD + Configuración)</h2>
                <span className={a.sectionMeta}>Almacenamiento local fuera de rutas públicas</span>
              </header>
              <div className={a.sectionBody}>
                <p className={a.sectionMeta}>
                  Cada respaldo guarda todas las tablas del negocio, vectores de conocimiento y la
                  configuración operativa (sin secretos). Los formatos .enc y .json soportan
                  restauración transaccional directa desde aquí.
                </p>
                <div className={a.toolbarInline}>
                  <button
                    type="button"
                    className={a.btnPrimary}
                    disabled={busy}
                    onClick={() => void handleCreateBackup('enc')}
                  >
                    Crear Backup Cifrado (.enc · AES-256-GCM)
                  </button>
                  <button
                    type="button"
                    className={a.btnGhost}
                    disabled={busy}
                    onClick={() => void handleCreateBackup('json')}
                  >
                    Crear Backup JSON (.json)
                  </button>
                  <button
                    type="button"
                    className={a.btnGhost}
                    disabled={busy}
                    onClick={() => void handleCreateBackup('sql')}
                  >
                    Crear Dump SQL (.sql)
                  </button>
                </div>
              </div>
            </section>

            {restoreTarget && (
              <section className={a.section}>
                <header className={a.sectionHead}>
                  <h2 className={a.sectionTitle}>Confirmar restauración de {restoreTarget}</h2>
                </header>
                <div className={a.sectionBody}>
                  <p className={a.bannerWarn}>
                    Esta operación reemplaza los datos actuales de la base por el contenido del
                    backup dentro de una transacción InnoDB. Escribí <strong>RESTAURAR</strong> para
                    continuar.
                  </p>
                  <div className={a.toolbarInline}>
                    <input
                      className={a.input}
                      placeholder="Escribí RESTAURAR"
                      value={restoreConfirmText}
                      onChange={(e) => setRestoreConfirmText(e.target.value)}
                    />
                    <button
                      type="button"
                      className={a.btnDanger}
                      disabled={busy || restoreConfirmText.trim() !== 'RESTAURAR'}
                      onClick={() => void handleRestoreBackup()}
                    >
                      Restaurar base ahora
                    </button>
                    <button
                      type="button"
                      className={a.btnGhost}
                      onClick={() => {
                        setRestoreTarget(null);
                        setRestoreConfirmText('');
                      }}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              </section>
            )}

            <section className={a.section}>
              <header className={a.sectionHead}>
                <h2 className={a.sectionTitle}>Respaldos disponibles</h2>
              </header>
              {backups.length === 0 ? (
                <p className={a.empty}>Todavía no hay archivos de backup generados.</p>
              ) : (
                <div className={a.tableWrap}>
                  <table className={a.table}>
                    <thead>
                      <tr>
                        <th>Archivo</th>
                        <th>Formato</th>
                        <th className={a.right}>Tamaño</th>
                        <th>Fecha</th>
                        <th className={a.right}>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {backups.map((bk) => (
                        <tr key={bk.filename}>
                          <td className={a.mono}>{bk.filename}</td>
                          <td>
                            <span
                              className={a.badge}
                              data-tone={bk.encrypted ? 'ok' : 'neutral'}
                            >
                              {bk.format.toUpperCase()}
                              {bk.encrypted ? ' · AES-256' : ''}
                            </span>
                          </td>
                          <td className={a.right}>{formatBytes(bk.sizeBytes)}</td>
                          <td className={a.mono}>{dateTime(new Date(bk.createdAt))}</td>
                          <td>
                            <div className={a.actionsCell}>
                              <button
                                type="button"
                                className={`${a.btnGhost} ${a.btnSmall}`}
                                onClick={() => void downloadBackupApi(bk.filename)}
                              >
                                Descargar
                              </button>
                              {(bk.format === 'json' || bk.format === 'enc') && (
                                <button
                                  type="button"
                                  className={`${a.btnPrimary} ${a.btnSmall}`}
                                  onClick={() => {
                                    setRestoreTarget(bk.filename);
                                    setRestoreConfirmText('');
                                  }}
                                >
                                  Restaurar
                                </button>
                              )}
                              <button
                                type="button"
                                className={`${a.btnDanger} ${a.btnSmall}`}
                                disabled={busy}
                                onClick={async () => {
                                  setBusy(true);
                                  try {
                                    await deleteBackupApi(bk.filename);
                                    setNotice(`Backup ${bk.filename} eliminado.`);
                                    await reloadAll();
                                  } catch (err) {
                                    setError(
                                      err instanceof Error ? err.message : 'Error eliminando backup.',
                                    );
                                  } finally {
                                    setBusy(false);
                                  }
                                }}
                              >
                                Eliminar
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {!loading && tab === 'usuarios' && (
          <>
            {generatedToken && (
              <section className={a.section}>
                <header className={a.sectionHead}>
                  <h2 className={a.sectionTitle}>
                    Código temporal de recuperación · {generatedToken.username}
                  </h2>
                  <button
                    type="button"
                    className={`${a.btnGhost} ${a.btnSmall}`}
                    onClick={() => setGeneratedToken(null)}
                  >
                    Ocultar
                  </button>
                </header>
                <div className={a.sectionBody}>
                  <p className={a.sectionMeta}>
                    Entregá este código de un solo uso al empleado para que ingrese por «Tengo un
                    código de recuperación» en el login. Vence en {generatedToken.expiresInMinutes}{' '}
                    minutos ({dateTime(new Date(generatedToken.expiresAt))}).
                  </p>
                  <div className={a.codeBox}>{generatedToken.resetToken}</div>
                </div>
              </section>
            )}

            {directPwdUserId !== null && (
              <form className={a.section} onSubmit={handleDirectPasswordReset}>
                <header className={a.sectionHead}>
                  <h2 className={a.sectionTitle}>Asignar nueva clave a usuario #{directPwdUserId}</h2>
                </header>
                <div className={a.sectionBody}>
                  <div className={a.toolbarInline}>
                    <input
                      type="password"
                      className={a.input}
                      required
                      placeholder="Nueva contraseña (mín. 8 chars, letras y números)"
                      value={directPwdValue}
                      onChange={(e) => setDirectPwdValue(e.target.value)}
                    />
                    <button type="submit" className={a.btnPrimary} disabled={busy}>
                      Guardar clave
                    </button>
                    <button
                      type="button"
                      className={a.btnGhost}
                      onClick={() => {
                        setDirectPwdUserId(null);
                        setDirectPwdValue('');
                      }}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              </form>
            )}

            <form className={a.section} onSubmit={handleCreateUser}>
              <header className={a.sectionHead}>
                <h2 className={a.sectionTitle}>Alta de usuario</h2>
              </header>
              <div className={a.sectionBody}>
                <div className={a.formGrid}>
                  <div className={a.field}>
                    <label className={a.label} htmlFor="u-name">
                      Nombre completo
                    </label>
                    <input
                      id="u-name"
                      className={a.input}
                      required
                      value={uName}
                      onChange={(e) => setUName(e.target.value)}
                    />
                  </div>
                  <div className={a.field}>
                    <label className={a.label} htmlFor="u-user">
                      Usuario
                    </label>
                    <input
                      id="u-user"
                      className={a.input}
                      required
                      value={uUsername}
                      onChange={(e) => setUUsername(e.target.value)}
                    />
                  </div>
                  <div className={a.field}>
                    <label className={a.label} htmlFor="u-email">
                      Email
                    </label>
                    <input
                      id="u-email"
                      type="email"
                      className={a.input}
                      required
                      value={uEmail}
                      onChange={(e) => setUEmail(e.target.value)}
                    />
                  </div>
                  <div className={a.field}>
                    <label className={a.label} htmlFor="u-pwd">
                      Contraseña inicial
                    </label>
                    <input
                      id="u-pwd"
                      type="password"
                      className={a.input}
                      required
                      value={uPassword}
                      onChange={(e) => setUPassword(e.target.value)}
                    />
                  </div>
                  <div className={a.field}>
                    <label className={a.label} htmlFor="u-role">
                      Rol
                    </label>
                    <select
                      id="u-role"
                      className={a.select}
                      value={uRole}
                      onChange={(e) => setURole(e.target.value as UserRole)}
                    >
                      <option value="VENDEDOR">VENDEDOR</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </div>
                </div>
                <div>
                  <button type="submit" className={a.btnPrimary} disabled={busy}>
                    Crear usuario
                  </button>
                </div>
              </div>
            </form>

            <section className={a.section}>
              <header className={a.sectionHead}>
                <h2 className={a.sectionTitle}>Personal registrado</h2>
              </header>
              <div className={a.tableWrap}>
                <table className={a.table}>
                  <thead>
                    <tr>
                      <th>Nombre</th>
                      <th>Usuario</th>
                      <th>Email</th>
                      <th>Rol</th>
                      <th>Estado</th>
                      <th className={a.right}>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => {
                      const isSelf = u.id === currentUser.id;
                      return (
                        <tr key={u.id} className={!u.active ? a.inactiveRow : undefined}>
                          <td>{u.name}</td>
                          <td className={a.mono}>{u.username}</td>
                          <td>{u.email}</td>
                          <td>
                            <span
                              className={a.badge}
                              data-tone={u.role === 'ADMIN' ? 'warn' : 'neutral'}
                            >
                              {u.role}
                            </span>
                          </td>
                          <td>
                            <span className={a.badge} data-tone={u.active ? 'ok' : 'danger'}>
                              {u.active ? 'Activo' : 'Inactivo'}
                            </span>
                          </td>
                          <td>
                            <div className={a.actionsCell}>
                              {u.active && (
                                <button
                                  type="button"
                                  className={`${a.btnPrimary} ${a.btnSmall}`}
                                  disabled={busy}
                                  onClick={() => void handleGenerateResetToken(u.id)}
                                >
                                  Código 30 min
                                </button>
                              )}
                              <button
                                type="button"
                                className={`${a.btnGhost} ${a.btnSmall}`}
                                onClick={() => {
                                  setDirectPwdUserId(u.id);
                                  setDirectPwdValue('');
                                }}
                              >
                                Clave
                              </button>
                              {!isSelf && (
                                <button
                                  type="button"
                                  className={`${u.active ? a.btnDanger : a.btnGhost} ${a.btnSmall}`}
                                  disabled={busy}
                                  onClick={async () => {
                                    setBusy(true);
                                    try {
                                      await updateUserApi(u.id, { activo: !u.active });
                                      await reloadAll();
                                    } catch (err) {
                                      setError(
                                        err instanceof Error ? err.message : 'Error actualizando usuario.',
                                      );
                                    } finally {
                                      setBusy(false);
                                    }
                                  }}
                                >
                                  {u.active ? 'Desactivar' : 'Activar'}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {!loading && tab === 'comunicados' && (
          <>
            <form className={a.section} onSubmit={handleSendEmail}>
              <header className={a.sectionHead}>
                <h2 className={a.sectionTitle}>Enviar correo y comunicado al personal</h2>
                <span className={a.sectionMeta}>
                  Bandeja interna + archivo .eml local (SMTP opcional sin bloquear offline)
                </span>
              </header>
              <div className={a.sectionBody}>
                <div className={a.toolbarInline}>
                  {EMAIL_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      className={`${a.btnGhost} ${a.btnSmall}`}
                      onClick={() => {
                        setMailPriority(tpl.prioridad);
                        setMailSubject(tpl.asunto);
                        setMailMessage(tpl.mensaje);
                      }}
                    >
                      Plantilla: {tpl.label}
                    </button>
                  ))}
                </div>

                <div className={a.formGrid}>
                  <div className={a.field}>
                    <label className={a.label} htmlFor="mail-scope">
                      Destinatarios
                    </label>
                    <select
                      id="mail-scope"
                      className={a.select}
                      value={mailScope}
                      onChange={(e) => {
                        const next = e.target.value as 'TODOS' | 'VENDEDORES' | 'INDIVIDUAL';
                        setMailScope(next);
                        if (next !== 'INDIVIDUAL') setMailDestId('');
                      }}
                    >
                      <option value="TODOS">
                        Todo el personal ({activeUsers.length})
                      </option>
                      <option value="VENDEDORES">
                        Solo vendedores / empleados ({activeVendedores.length})
                      </option>
                      <option value="INDIVIDUAL">Un empleado específico</option>
                    </select>
                  </div>

                  <div className={a.field}>
                    <label className={a.label} htmlFor="mail-prio">
                      Prioridad
                    </label>
                    <select
                      id="mail-prio"
                      className={a.select}
                      value={mailPriority}
                      onChange={(e) =>
                        setMailPriority(e.target.value as 'INFO' | 'AVISO' | 'URGENTE')
                      }
                    >
                      <option value="INFO">INFO</option>
                      <option value="AVISO">AVISO</option>
                      <option value="URGENTE">URGENTE</option>
                    </select>
                  </div>

                  <div className={a.field}>
                    <label className={a.label} htmlFor="mail-exp">
                      Expira en bandeja (opcional)
                    </label>
                    <input
                      id="mail-exp"
                      type="date"
                      className={a.input}
                      value={mailExpires}
                      onChange={(e) => setMailExpires(e.target.value)}
                    />
                  </div>

                  {mailScope === 'INDIVIDUAL' && (
                    <div className={`${a.field} ${a.fieldWide}`}>
                      <label className={a.label} htmlFor="mail-dest">
                        Empleado destinatario (con email)
                      </label>
                      <select
                        id="mail-dest"
                        className={a.select}
                        required
                        value={mailDestId}
                        onChange={(e) => setMailDestId(e.target.value)}
                      >
                        <option value="">Seleccionar empleado…</option>
                        {activeUsers.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name} ({u.username}) · {u.email} · {u.role}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className={`${a.field} ${a.fieldWide}`}>
                    <label className={a.label} htmlFor="mail-subj">
                      Asunto
                    </label>
                    <input
                      id="mail-subj"
                      className={a.input}
                      required
                      minLength={3}
                      maxLength={150}
                      value={mailSubject}
                      onChange={(e) => setMailSubject(e.target.value)}
                      placeholder="Ej.: Cambio de horario / Aviso de inventario / Cierre de caja"
                    />
                  </div>

                  <div className={`${a.field} ${a.fieldWide}`}>
                    <label className={a.label} htmlFor="mail-msg">
                      Mensaje
                    </label>
                    <textarea
                      id="mail-msg"
                      className={a.textarea}
                      required
                      minLength={3}
                      maxLength={2000}
                      value={mailMessage}
                      onChange={(e) => setMailMessage(e.target.value)}
                      placeholder="Redactá el motivo del correo o comunicado…"
                    />
                  </div>
                </div>

                <label className={a.checkboxRow}>
                  <input
                    type="checkbox"
                    checked={mailPublishInbox}
                    onChange={(e) => setMailPublishInbox(e.target.checked)}
                  />
                  Publicar también en la bandeja interna («Avisos») del empleado
                </label>

                <div className={a.toolbarInline}>
                  <button type="submit" className={a.btnPrimary} disabled={busy}>
                    {busy ? 'Despachando…' : 'Enviar correo y publicar'}
                  </button>
                  <span className={a.sectionMeta}>
                    Si no hay internet ni SMTP configurado, nunca falla: entrega en bandeja interna y guarda el .eml local.
                  </span>
                </div>
              </div>
            </form>

            <section className={a.section}>
              <header className={a.sectionHead}>
                <h2 className={a.sectionTitle}>
                  Historial de correos despachados ({sentEmails.length})
                </h2>
                <span className={a.sectionMeta}>Formato RFC-5322 descargable (.eml)</span>
              </header>
              {sentEmails.length === 0 ? (
                <p className={a.empty}>Todavía no se despacharon correos desde el panel.</p>
              ) : (
                <div className={a.tableWrap}>
                  <table className={a.table}>
                    <thead>
                      <tr>
                        <th>Fecha</th>
                        <th>Destinatarios</th>
                        <th>Asunto</th>
                        <th>Canal</th>
                        <th>Estado</th>
                        <th className={a.right}>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sentEmails.map((mail) => (
                        <tr key={mail.id}>
                          <td className={a.mono}>{dateTime(new Date(mail.creadoEn))}</td>
                          <td>
                            <strong>
                              {mail.alcance === 'GLOBAL'
                                ? 'Todo el personal'
                                : mail.alcance === 'VENDEDORES'
                                  ? 'Solo vendedores'
                                  : mail.destinatario?.name ?? 'Empleado'}
                            </strong>
                            <div className={a.sectionMeta}>
                              {mail.cantidadDestinatarios} dest. · {mail.destinatariosEmails.join(', ')}
                            </div>
                          </td>
                          <td>
                            <strong>{mail.asunto}</strong>
                            <div className={a.sectionMeta}>
                              <span
                                className={a.badge}
                                data-tone={
                                  mail.prioridad === 'URGENTE'
                                    ? 'danger'
                                    : mail.prioridad === 'AVISO'
                                      ? 'warn'
                                      : 'neutral'
                                }
                              >
                                {mail.prioridad}
                              </span>
                            </div>
                          </td>
                          <td>
                            <span
                              className={a.badge}
                              data-tone={mail.canal === 'SMTP' ? 'ok' : 'neutral'}
                            >
                              {mail.canal === 'SMTP' ? 'SMTP' : 'BUZÓN LOCAL'}
                            </span>
                          </td>
                          <td>
                            <span
                              className={a.badge}
                              data-tone={mail.estado === 'ENVIADO' ? 'ok' : 'warn'}
                            >
                              {mail.estado === 'ENVIADO' ? 'ENVIADO' : 'OFFLINE .EML'}
                            </span>
                          </td>
                          <td>
                            <div className={a.actionsCell}>
                              <button
                                type="button"
                                className={`${a.btnGhost} ${a.btnSmall}`}
                                onClick={() => setPreviewEmail(mail)}
                              >
                                Vista previa
                              </button>
                              {mail.archivoEml && (
                                <button
                                  type="button"
                                  className={`${a.btnPrimary} ${a.btnSmall}`}
                                  onClick={() =>
                                    void downloadEmailEmlApi(
                                      mail.id,
                                      mail.archivoEml ?? undefined,
                                    )
                                  }
                                >
                                  Descargar .eml
                                </button>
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

            <section className={a.section}>
              <header className={a.sectionHead}>
                <h2 className={a.sectionTitle}>Comunicados vigentes en bandeja interna</h2>
              </header>
              {sentNotifs.length === 0 ? (
                <p className={a.empty}>No hay comunicados activos enviados.</p>
              ) : (
                <div className={a.tableWrap}>
                  <table className={a.table}>
                    <thead>
                      <tr>
                        <th>Prioridad</th>
                        <th>Alcance</th>
                        <th>Título y mensaje</th>
                        <th className={a.right}>Lecturas</th>
                        <th className={a.right}>Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sentNotifs.map((n) => (
                        <tr key={n.id}>
                          <td>
                            <span
                              className={a.badge}
                              data-tone={
                                n.prioridad === 'URGENTE'
                                  ? 'danger'
                                  : n.prioridad === 'AVISO'
                                    ? 'warn'
                                    : 'neutral'
                              }
                            >
                              {n.prioridad}
                            </span>
                          </td>
                          <td>{n.destinatario ? n.destinatario.name : 'Todo el personal'}</td>
                          <td>
                            <strong>{n.titulo}</strong>
                            <div className={a.sectionMeta}>{n.mensaje}</div>
                          </td>
                          <td className={a.right}>{count(n.lecturasCount)}</td>
                          <td>
                            <div className={a.actionsCell}>
                              <button
                                type="button"
                                className={`${a.btnDanger} ${a.btnSmall}`}
                                disabled={busy}
                                onClick={async () => {
                                  setBusy(true);
                                  try {
                                    await deleteNotificationApi(n.id);
                                    await reloadAll();
                                  } catch (err) {
                                    setError(
                                      err instanceof Error ? err.message : 'Error eliminando aviso.',
                                    );
                                  } finally {
                                    setBusy(false);
                                  }
                                }}
                              >
                                Retirar
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {!loading && tab === 'auditoria' && (
          <>
            {auditSummary && (
              <>
                <section className={a.kpiGrid} aria-label="Resumen de auditoría últimas 24 horas">
                  <div className={a.kpiCell}>
                    <span className={a.kpiLabel}>Logins OK (24h)</span>
                    <span className={a.kpiValue} data-tone="ok">
                      {count(auditSummary.ultimas24h.loginsExitosos)}
                    </span>
                  </div>
                  <div className={a.kpiCell}>
                    <span className={a.kpiLabel}>Logins fallidos</span>
                    <span
                      className={a.kpiValue}
                      data-tone={auditSummary.ultimas24h.loginsFallidos >= 3 ? 'danger' : undefined}
                    >
                      {count(auditSummary.ultimas24h.loginsFallidos)}
                    </span>
                  </div>
                  <div className={a.kpiCell}>
                    <span className={a.kpiLabel}>Accesos 403</span>
                    <span
                      className={a.kpiValue}
                      data-tone={auditSummary.ultimas24h.accesosDenegados > 0 ? 'warn' : undefined}
                    >
                      {count(auditSummary.ultimas24h.accesosDenegados)}
                    </span>
                  </div>
                  <div className={a.kpiCell}>
                    <span className={a.kpiLabel}>Ventas / Anuladas</span>
                    <span className={a.kpiValue}>
                      {count(auditSummary.ultimas24h.ventasRegistradas)} /{' '}
                      {count(auditSummary.ultimas24h.ventasAnuladas)}
                    </span>
                  </div>
                  <div className={a.kpiCell}>
                    <span className={a.kpiLabel}>Ajustes / Fuera horario</span>
                    <span className={a.kpiValue}>
                      {count(auditSummary.ultimas24h.ajustesStock)} /{' '}
                      {count(auditSummary.ultimas24h.ventasFueraHorario)}
                    </span>
                  </div>
                </section>

                {auditSummary.alertasSeguridad.length > 0 && (
                  <section className={a.section}>
                    <header className={a.sectionHead}>
                      <h2 className={a.sectionTitle}>Alertas de actividad anómala (24h)</h2>
                    </header>
                    <div className={a.sectionBody}>
                      {auditSummary.alertasSeguridad.map((al) => (
                        <p
                          key={al.codigo}
                          className={al.severidad === 'ALTA' ? a.bannerError : a.bannerWarn}
                        >
                          <strong>[{al.severidad}]</strong> {al.mensaje}
                        </p>
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}

            <section className={a.section}>
              <header className={a.sectionHead}>
                <h2 className={a.sectionTitle}>
                  {auditSoloAccesos ? 'Logs de ingreso y sesiones' : 'Registro completo de auditoría'}{' '}
                  ({count(auditPagination.total)})
                </h2>
                <div className={a.toolbarInline}>
                  <button
                    type="button"
                    className={`${auditSoloAccesos ? a.btnPrimary : a.btnGhost} ${a.btnSmall}`}
                    onClick={() => {
                      setAuditSoloAccesos(true);
                      setAuditResultFilter('');
                      setAuditPage(1);
                      void reloadAll({ soloAccesos: true, resultado: '', page: 1 });
                    }}
                  >
                    Logs de ingreso y sesiones
                  </button>
                  <button
                    type="button"
                    className={`${!auditSoloAccesos && !auditResultFilter ? a.btnPrimary : a.btnGhost} ${a.btnSmall}`}
                    onClick={() => {
                      setAuditSoloAccesos(false);
                      setAuditResultFilter('');
                      setAuditPage(1);
                      void reloadAll({ soloAccesos: false, resultado: '', page: 1 });
                    }}
                  >
                    Todos los eventos
                  </button>
                  <button
                    type="button"
                    className={`${!auditSoloAccesos && auditResultFilter === 'DENEGADO' ? a.btnPrimary : a.btnGhost} ${a.btnSmall}`}
                    onClick={() => {
                      setAuditSoloAccesos(false);
                      setAuditResultFilter('DENEGADO');
                      setAuditPage(1);
                      void reloadAll({ soloAccesos: false, resultado: 'DENEGADO', page: 1 });
                    }}
                  >
                    Solo denegados
                  </button>
                  <button
                    type="button"
                    className={`${a.btnGhost} ${a.btnSmall}`}
                    onClick={() =>
                      void downloadAuditCsvApi({
                        soloAccesos: auditSoloAccesos || undefined,
                        resultado: auditResultFilter || undefined,
                        usuarioId: auditUserFilter ? Number(auditUserFilter) : undefined,
                        from: auditFrom || undefined,
                        to: auditTo || undefined,
                      })
                    }
                  >
                    Exportar CSV
                  </button>
                </div>
              </header>

              <div className={a.toolbar}>
                <div className={a.field}>
                  <label className={a.label} htmlFor="aud-user">
                    Usuario
                  </label>
                  <select
                    id="aud-user"
                    className={a.select}
                    value={auditUserFilter}
                    onChange={(e) => setAuditUserFilter(e.target.value)}
                  >
                    <option value="">Todos</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.username} ({u.name})
                      </option>
                    ))}
                  </select>
                </div>

                <div className={a.field}>
                  <label className={a.label} htmlFor="aud-result">
                    Resultado
                  </label>
                  <select
                    id="aud-result"
                    className={a.select}
                    value={auditResultFilter}
                    onChange={(e) =>
                      setAuditResultFilter(e.target.value as '' | 'OK' | 'ERROR' | 'DENEGADO')
                    }
                  >
                    <option value="">Todos</option>
                    <option value="OK">OK</option>
                    <option value="DENEGADO">DENEGADO</option>
                    <option value="ERROR">ERROR</option>
                  </select>
                </div>

                <div className={a.field}>
                  <label className={a.label} htmlFor="aud-from">
                    Desde
                  </label>
                  <input
                    id="aud-from"
                    type="date"
                    className={a.input}
                    value={auditFrom}
                    onChange={(e) => setAuditFrom(e.target.value)}
                  />
                </div>

                <div className={a.field}>
                  <label className={a.label} htmlFor="aud-to">
                    Hasta
                  </label>
                  <input
                    id="aud-to"
                    type="date"
                    className={a.input}
                    value={auditTo}
                    onChange={(e) => setAuditTo(e.target.value)}
                  />
                </div>

                <button
                  type="button"
                  className={a.btnPrimary}
                  onClick={() => {
                    setAuditPage(1);
                    void reloadAll({ page: 1 });
                  }}
                >
                  Filtrar
                </button>
              </div>

              <div className={a.tableWrap}>
                <table className={a.table}>
                  <thead>
                    <tr>
                      <th>Fecha / Hora</th>
                      <th>Usuario</th>
                      <th>Rol</th>
                      <th>Acción</th>
                      <th>Entidad</th>
                      <th>IP</th>
                      <th>Resultado</th>
                      <th>Detalle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className={a.mono}>{dateTime(new Date(log.at))}</td>
                        <td className={a.mono}>{log.username ?? '—'}</td>
                        <td className={a.mono}>{log.role ?? '—'}</td>
                        <td className={a.mono}>{log.action}</td>
                        <td className={a.mono}>
                          {log.entity}
                          {log.entityId ? ` #${log.entityId}` : ''}
                        </td>
                        <td className={a.mono}>{log.ip ?? '—'}</td>
                        <td>
                          <span
                            className={a.badge}
                            data-tone={
                              log.result === 'OK'
                                ? 'ok'
                                : log.result === 'DENEGADO'
                                  ? 'warn'
                                  : 'danger'
                            }
                          >
                            {log.result}
                          </span>
                        </td>
                        <td>{log.detail ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {auditTotalPages > 1 && (
                <div className={a.toolbar}>
                  <button
                    type="button"
                    className={`${a.btnGhost} ${a.btnSmall}`}
                    disabled={auditPage <= 1}
                    onClick={() => {
                      const next = auditPage - 1;
                      setAuditPage(next);
                      void reloadAll({ page: next });
                    }}
                  >
                    Anterior
                  </button>
                  <span className={a.sectionMeta}>
                    Página {auditPage} / {auditTotalPages}
                  </span>
                  <button
                    type="button"
                    className={`${a.btnGhost} ${a.btnSmall}`}
                    disabled={auditPage >= auditTotalPages}
                    onClick={() => {
                      const next = auditPage + 1;
                      setAuditPage(next);
                      void reloadAll({ page: next });
                    }}
                  >
                    Siguiente
                  </button>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {previewEmail && (
        <div
          className={a.modalBackdrop}
          role="presentation"
          onClick={() => setPreviewEmail(null)}
        >
          <div
            className={a.modalCard}
            role="dialog"
            aria-modal="true"
            aria-labelledby="email-preview-title"
            onClick={(e) => e.stopPropagation()}
          >
            <header className={a.modalHead}>
              <h2 className={a.modalTitle} id="email-preview-title">
                Vista previa de correo #{previewEmail.id}
              </h2>
              <button
                type="button"
                className={`${a.btnGhost} ${a.btnSmall}`}
                onClick={() => setPreviewEmail(null)}
              >
                Cerrar
              </button>
            </header>
            <div className={a.modalBody}>
              <p className={a.sectionMeta}>
                <strong>Asunto:</strong> {previewEmail.asunto}
              </p>
              <p className={a.sectionMeta}>
                <strong>De:</strong> {previewEmail.remitente.name} ·{' '}
                {dateTime(new Date(previewEmail.creadoEn))}
              </p>
              <p className={a.sectionMeta}>
                <strong>Para ({previewEmail.cantidadDestinatarios}):</strong>{' '}
                {previewEmail.destinatariosEmails.join(', ')}
              </p>
              <p className={a.sectionMeta}>
                <strong>Entrega:</strong> {previewEmail.detalleEntrega}
              </p>
              <div className={a.codeBox} style={{ whiteSpace: 'pre-wrap' }}>
                {previewEmail.mensaje}
              </div>
            </div>
            <footer className={a.modalFoot}>
              {previewEmail.archivoEml && (
                <button
                  type="button"
                  className={a.btnPrimary}
                  onClick={() =>
                    void downloadEmailEmlApi(
                      previewEmail.id,
                      previewEmail.archivoEml ?? undefined,
                    )
                  }
                >
                  Descargar archivo .eml
                </button>
              )}
              <button
                type="button"
                className={a.btnGhost}
                onClick={() => setPreviewEmail(null)}
              >
                Cerrar
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
