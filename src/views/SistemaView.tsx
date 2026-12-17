import { useEffect, useState, type FormEvent } from 'react';
import {
  createBackupApi,
  createNotificationApi,
  createUserApi,
  deleteBackupApi,
  deleteNotificationApi,
  downloadAuditCsvApi,
  downloadBackupApi,
  fetchAuditLogsApi,
  fetchAuditSummaryApi,
  fetchBackupsApi,
  fetchSentNotificationsApi,
  fetchUsersApi,
  generateUserResetTokenApi,
  resetUserPasswordDirectApi,
  restoreBackupApi,
  updateUserApi,
  type AdminUserDto,
  type AuditLogDto,
  type AuditSummaryDto,
  type BackupMetadataDto,
  type GeneratedResetTokenDto,
  type PaginationMeta,
  type SentNotificationDto,
  type SessionUser,
  type UserRole,
} from '../lib/api';
import { count, dateTime } from '../lib/format';
import a from '../styles/admin.module.css';

type SysTab = 'backups' | 'usuarios' | 'comunicados' | 'auditoria';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type SistemaViewProps = {
  currentUser: SessionUser;
};

export function SistemaView({ currentUser }: SistemaViewProps) {
  const [tab, setTab] = useState<SysTab>('backups');
  const [backups, setBackups] = useState<BackupMetadataDto[]>([]);
  const [users, setUsers] = useState<AdminUserDto[]>([]);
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

  // Comunicados
  const [nTitle, setNTitle] = useState('');
  const [nMessage, setNMessage] = useState('');
  const [nPriority, setNPriority] = useState<'INFO' | 'AVISO' | 'URGENTE'>('INFO');
  const [nDestId, setNDestId] = useState('');
  const [nExpires, setNExpires] = useState('');

  // Auditoría filtros
  const [auditResultFilter, setAuditResultFilter] = useState<'' | 'OK' | 'ERROR' | 'DENEGADO'>('');

  async function reloadAll(auditResFilter = auditResultFilter) {
    setError(null);
    try {
      const [bks, usrs, notifs, audSum, audList] = await Promise.all([
        fetchBackupsApi(),
        fetchUsersApi(),
        fetchSentNotificationsApi(),
        fetchAuditSummaryApi(),
        fetchAuditLogsApi({
          resultado: auditResFilter || undefined,
          page: 1,
          limit: 30,
        }),
      ]);
      setBackups(bks);
      setUsers(usrs);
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
      fetchSentNotificationsApi(),
      fetchAuditSummaryApi(),
      fetchAuditLogsApi({ page: 1, limit: 30 }),
    ])
      .then(([bks, usrs, notifs, audSum, audList]) => {
        if (cancelled) return;
        setBackups(bks);
        setUsers(usrs);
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
  }, []);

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

  async function handleCreateNotification(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await createNotificationApi({
        titulo: nTitle.trim(),
        mensaje: nMessage.trim(),
        prioridad: nPriority,
        destinatarioId: nDestId ? Number(nDestId) : null,
        expiraEn: nExpires || null,
      });
      setNTitle('');
      setNMessage('');
      setNDestId('');
      setNExpires('');
      setNotice('Comunicado interno enviado.');
      await reloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar el comunicado.');
    } finally {
      setBusy(false);
    }
  }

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
            Comunicados ({sentNotifs.length})
          </button>
          <button
            type="button"
            className={a.subtab}
            data-active={tab === 'auditoria'}
            onClick={() => setTab('auditoria')}
          >
            Auditoría y Seguridad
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
            <form className={a.section} onSubmit={handleCreateNotification}>
              <header className={a.sectionHead}>
                <h2 className={a.sectionTitle}>Enviar comunicado interno al personal</h2>
              </header>
              <div className={a.sectionBody}>
                <div className={a.formGrid}>
                  <div className={a.field}>
                    <label className={a.label} htmlFor="n-title">
                      Título
                    </label>
                    <input
                      id="n-title"
                      className={a.input}
                      required
                      value={nTitle}
                      onChange={(e) => setNTitle(e.target.value)}
                      placeholder="Ej.: Horario especial de inventario"
                    />
                  </div>
                  <div className={a.field}>
                    <label className={a.label} htmlFor="n-prio">
                      Prioridad
                    </label>
                    <select
                      id="n-prio"
                      className={a.select}
                      value={nPriority}
                      onChange={(e) =>
                        setNPriority(e.target.value as 'INFO' | 'AVISO' | 'URGENTE')
                      }
                    >
                      <option value="INFO">INFO</option>
                      <option value="AVISO">AVISO</option>
                      <option value="URGENTE">URGENTE</option>
                    </select>
                  </div>
                  <div className={a.field}>
                    <label className={a.label} htmlFor="n-dest">
                      Destinatario
                    </label>
                    <select
                      id="n-dest"
                      className={a.select}
                      value={nDestId}
                      onChange={(e) => setNDestId(e.target.value)}
                    >
                      <option value="">Todo el personal (Global)</option>
                      {users
                        .filter((u) => u.active)
                        .map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name} ({u.username})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className={a.field}>
                    <label className={a.label} htmlFor="n-exp">
                      Expira (opcional)
                    </label>
                    <input
                      id="n-exp"
                      type="date"
                      className={a.input}
                      value={nExpires}
                      onChange={(e) => setNExpires(e.target.value)}
                    />
                  </div>
                  <div className={`${a.field} ${a.fieldWide}`}>
                    <label className={a.label} htmlFor="n-msg">
                      Mensaje
                    </label>
                    <textarea
                      id="n-msg"
                      className={a.textarea}
                      required
                      value={nMessage}
                      onChange={(e) => setNMessage(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <button type="submit" className={a.btnPrimary} disabled={busy}>
                    Publicar comunicado
                  </button>
                </div>
              </div>
            </form>

            <section className={a.section}>
              <header className={a.sectionHead}>
                <h2 className={a.sectionTitle}>Comunicados vigentes</h2>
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
                  Registro de auditoría ({count(auditPagination.total)})
                </h2>
                <div className={a.toolbarInline}>
                  <select
                    className={a.select}
                    value={auditResultFilter}
                    onChange={(e) => {
                      const next = e.target.value as '' | 'OK' | 'ERROR' | 'DENEGADO';
                      setAuditResultFilter(next);
                      void reloadAll(next);
                    }}
                  >
                    <option value="">Todos los resultados</option>
                    <option value="OK">OK</option>
                    <option value="DENEGADO">DENEGADO</option>
                    <option value="ERROR">ERROR</option>
                  </select>
                  <button
                    type="button"
                    className={`${a.btnGhost} ${a.btnSmall}`}
                    onClick={() =>
                      void downloadAuditCsvApi({
                        resultado: auditResultFilter || undefined,
                      })
                    }
                  >
                    Exportar CSV
                  </button>
                </div>
              </header>

              <div className={a.tableWrap}>
                <table className={a.table}>
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Usuario</th>
                      <th>Acción</th>
                      <th>Entidad</th>
                      <th>Resultado</th>
                      <th>Detalle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className={a.mono}>{dateTime(new Date(log.at))}</td>
                        <td className={a.mono}>{log.username ?? '—'}</td>
                        <td className={a.mono}>{log.action}</td>
                        <td className={a.mono}>
                          {log.entity}
                          {log.entityId ? ` #${log.entityId}` : ''}
                        </td>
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
            </section>
          </>
        )}
      </div>
    </div>
  );
}
