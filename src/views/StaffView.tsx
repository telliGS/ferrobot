import { useEffect, useState, type FormEvent } from 'react';
import s from './StaffView.module.css';
import p from '../styles/page.module.css';
import { AppShell } from '../components/AppShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useChrome } from '../app/chrome';
import { signalBug } from '../lib/bug';
import { count } from '../lib/format';
import { useStore } from '../store/useStore';
import type { Role, StaffMember } from '../store/types';

const roleLabel: Record<Role, string> = {
  administrador: 'Administración',
  vendedor: 'Mostrador',
};

function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '??';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

function blankMember(): StaffMember {
  return {
    id: `u-${Date.now()}`,
    name: '',
    role: 'vendedor',
    username: '',
    password: 'demo',
    initials: '??',
    active: true,
  };
}

type EditorState = {
  member: StaffMember;
  isNew: boolean;
};

export function StaffView() {
  const { state, dispatch } = useStore();
  const chrome = useChrome();
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [notice, setNotice] = useState('');
  const [pendingBaja, setPendingBaja] = useState<StaffMember | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const active = state.staff.filter((member) => member.active);
  const admins = state.staff.filter((member) => member.role === 'administrador').length;

  function saveMember(member: StaffMember) {
    const isNew = !state.staff.some((item) => item.id === member.id);
    dispatch({ type: 'staff/save', member });
    setNotice(
      isNew
        ? `Empleado ${member.name} agregado. Puede entrar con la clave demo.`
        : `Ficha de ${member.name} actualizada.`,
    );
    signalBug('happy', undefined, 1500);
    setEditor(null);
  }

  function reactivate(member: StaffMember) {
    dispatch({ type: 'staff/setActive', memberId: member.id, active: true });
    setNotice(`${member.name} quedó activo y puede volver a iniciar sesión.`);
    signalBug('happy', 'Empleado activo', 1500);
  }

  function confirmDeactivate() {
    if (!pendingBaja) return;
    dispatch({ type: 'staff/setActive', memberId: pendingBaja.id, active: false });
    setNotice(
      `${pendingBaja.name} quedó dado de baja. No puede iniciar sesión hasta reactivarlo.`,
    );
    signalBug('curious', undefined, 1400);
    setPendingBaja(null);
  }

  function resetPassword(member: StaffMember) {
    dispatch({ type: 'staff/resetPassword', memberId: member.id });
    setNotice(`Clave de ${member.name} restablecida a “demo”.`);
    signalBug('happy', undefined, 1400);
  }

  const guide = (
    <>
      <strong>{count(active.length)}</strong> activos ·{' '}
      <strong>{count(state.staff.length)}</strong> empleados · <strong>{count(admins)}</strong>{' '}
      administración
    </>
  );

  return (
    <AppShell section="Empleados" guide={guide}>
      <div className={p.page}>
        <div className={p.inner}>
          <header className={p.head}>
            <div className={p.headText}>
              <p className={p.kicker}>Administración · usuarios y roles</p>
              <h1 className={p.title}>Empleados</h1>
              <p className={p.lead}>
                Quién puede entrar y qué puede hacer. Administración ve Tablero,
                Inventario, Reportes, Backups y Empleados; Mostrador solo tiene el POS y la
                Ayuda. La autenticación sigue siendo simulada (D-03).
              </p>
            </div>
            <div className={p.actions}>
              <button
                type="button"
                className={p.button}
                onClick={() => setEditor({ member: blankMember(), isNew: true })}
              >
                Nuevo empleado
              </button>
            </div>
          </header>

          {notice && (
            <p className={p.notice} role="status">
              {notice}
            </p>
          )}

          <section
            className={`${p.panel} ${p.section}`}
            aria-label="Listado de empleados"
          >
            <div className={p.panelHead}>
              <h2 className={p.panelTitle}>Padrón de empleados</h2>
              <span className={p.panelMeta}>{count(state.staff.length)} usuarios</span>
            </div>

            <div className={p.tableWrap}>
              <table className={p.table}>
                <thead>
                  <tr>
                    <th scope="col">Empleado</th>
                    <th scope="col">Usuario</th>
                    <th scope="col">Rol</th>
                    <th scope="col">Estado</th>
                    <th scope="col">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {state.staff.map((member) => {
                    const isSelf = member.id === chrome.user.id;
                    return (
                      <tr key={member.id}>
                        <td>
                          <span className={s.person}>
                            <span className={s.avatar} aria-hidden="true">
                              {member.initials}
                            </span>
                            <span>
                              <span className={s.name}>{member.name}</span>
                              {isSelf && <span className={s.selfMark}>· vos</span>}
                            </span>
                          </span>
                        </td>
                        <td className={p.mono}>{member.username}</td>
                        <td>
                          <span
                            className={p.tag}
                            data-state={member.role === 'administrador' ? 'live' : undefined}
                          >
                            {roleLabel[member.role]}
                          </span>
                        </td>
                        <td>
                          <span
                            className={p.tag}
                            data-state={member.active ? 'ok' : undefined}
                          >
                            {member.active ? 'activo' : 'inactivo'}
                          </span>
                        </td>
                        <td>
                          <span className={s.rowActions}>
                            <button
                              type="button"
                              className={s.rowAction}
                              onClick={() =>
                                setEditor({
                                  member: { ...member },
                                  isNew: false,
                                })
                              }
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className={s.rowAction}
                              onClick={() => resetPassword(member)}
                              title="Vuelve la clave de demostración a “demo”"
                            >
                              Restablecer clave
                            </button>
                            {member.active ? (
                              <button
                                type="button"
                                className={`${s.rowAction} ${s.rowDanger}`}
                                onClick={() => setPendingBaja(member)}
                                disabled={isSelf}
                                title={
                                  isSelf
                                    ? 'No podés dar de baja tu propio usuario.'
                                    : 'Dar de baja'
                                }
                              >
                                Dar de baja
                              </button>
                            ) : (
                              <button
                                type="button"
                                className={s.rowAction}
                                onClick={() => reactivate(member)}
                              >
                                Reactivar
                              </button>
                            )}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <p className={s.footNote}>
            D-04 sigue como propuesta: los permisos se aplican por ruta en el prototipo. Un
            empleado dado de baja no inicia sesión; sus ventas y movimientos se conservan.
          </p>
        </div>
      </div>

      {editor && (
        <StaffEditor
          key={editor.member.id}
          member={editor.member}
          isNew={editor.isNew}
          isSelf={!editor.isNew && editor.member.id === chrome.user.id}
          existingUsernames={state.staff
            .filter((member) => member.id !== editor.member.id)
            .map((member) => member.username.toLowerCase())}
          onClose={() => setEditor(null)}
          onSave={saveMember}
        />
      )}

      {pendingBaja && (
        <ConfirmDialog
          title={`Dar de baja a ${pendingBaja.name}`}
          text="No va a poder iniciar sesión en la demo hasta que lo reactives. Las ventas, movimientos y comprobantes ya registrados se conservan."
          confirmLabel="Dar de baja"
          tone="danger"
          onCancel={() => setPendingBaja(null)}
          onConfirm={confirmDeactivate}
        />
      )}
    </AppShell>
  );
}

/* --- Ficha de empleado -------------------------------------------------- */

type StaffEditorProps = {
  member: StaffMember;
  isNew: boolean;
  isSelf: boolean;
  existingUsernames: string[];
  onClose: () => void;
  onSave: (member: StaffMember) => void;
};

function StaffEditor({
  member,
  isNew,
  isSelf,
  existingUsernames,
  onClose,
  onSave,
}: StaffEditorProps) {
  const [draft, setDraft] = useState<StaffMember>({ ...member });
  const [error, setError] = useState('');

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = draft.name.trim();
    const username = draft.username.trim().toLowerCase();

    if (!name) {
      setError('El empleado necesita un nombre.');
      return;
    }
    if (!username) {
      setError('El usuario es obligatorio para iniciar sesión.');
      return;
    }
    if (/\s/.test(username)) {
      setError('El usuario no puede tener espacios.');
      return;
    }
    if (existingUsernames.includes(username)) {
      setError(`Ya existe un empleado con el usuario “${username}”.`);
      return;
    }

    onSave({
      ...draft,
      name,
      username,
      initials: initialsOf(name),
    });
  }

  return (
    <div className={p.backdrop} role="presentation">
      <div
        className={p.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="staff-editor-title"
      >
        <header className={p.dialogHead}>
          <div>
            <p className={p.kicker}>{isNew ? 'Alta de empleado' : 'Ficha de empleado'}</p>
            <h2 className={p.dialogTitle} id="staff-editor-title">
              {isNew ? 'Nuevo empleado' : draft.name || 'Empleado sin nombre'}
            </h2>
            <p className={p.dialogText}>
              El rol define las secciones visibles. Las altas y bajas se aplican al
              instante en esta demo (D-03).
            </p>
          </div>
          <button type="button" className={p.close} onClick={onClose} aria-label="Cerrar">
            ×
          </button>
        </header>

        <form onSubmit={onSubmit}>
          <div className={p.dialogBody}>
            <div className={p.formGrid}>
              <label className={`${p.field} ${p.fieldWide}`}>
                <span className={p.label}>Nombre</span>
                <input
                  className={p.input}
                  value={draft.name}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, name: event.target.value }))
                  }
                  autoFocus
                />
              </label>

              <label className={p.field}>
                <span className={p.label}>Usuario</span>
                <input
                  className={p.input}
                  value={draft.username}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, username: event.target.value }))
                  }
                  autoComplete="off"
                  spellCheck={false}
                />
                <span className={p.fieldHint}>Se usa para entrar; sin espacios.</span>
              </label>

              <label className={p.field}>
                <span className={p.label}>Rol</span>
                <select
                  className={p.select}
                  value={draft.role}
                  disabled={isSelf}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      role: event.target.value as Role,
                    }))
                  }
                >
                  <option value="vendedor">Mostrador (POS y Ayuda)</option>
                  <option value="administrador">Administración (todo)</option>
                </select>
                <span className={p.fieldHint}>
                  {isSelf
                    ? 'No podés cambiar tu propio rol en la demo.'
                    : 'Los permisos se aplican por ruta en el prototipo.'}
                </span>
              </label>
            </div>

            {isNew && (
              <p className={p.notice} data-tone="warn">
                La clave inicial es “demo”. El restablecimiento de clave es simulado.
              </p>
            )}

            {error && (
              <p className={p.notice} data-tone="error" role="alert">
                {error}
              </p>
            )}
          </div>

          <footer className={p.dialogFoot}>
            <button type="button" className={p.ghost} onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className={p.button}>
              Guardar
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
