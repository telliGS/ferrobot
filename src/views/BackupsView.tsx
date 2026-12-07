import { useRef, useState } from 'react';
import s from './BackupsView.module.css';
import p from '../styles/page.module.css';
import { AppShell } from '../components/AppShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { shop } from '../data/shop';
import { count, dateTime } from '../lib/format';
import { signalBug } from '../lib/bug';
import {
  buildBackup,
  formatSize,
  parseBackup,
  serializeBackup,
  type BackupFile,
} from '../lib/backup';
import { useStore } from '../store/useStore';
import type { BackupRecord } from '../store/types';

type PendingRestore = {
  backup: BackupFile;
  fileName: string;
  sizeKb: number;
};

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

export function BackupsView() {
  const { state, dispatch } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState<PendingRestore | null>(null);

  const last = state.backups[0];
  const totalSize = state.backups.reduce((sum, backup) => sum + backup.sizeKb, 0);

  function generateBackup() {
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
      note: 'Copia manual descargada · catálogo, ventas, movimientos y proveedores',
    };
    dispatch({ type: 'backup/add', backup: record });
    setError('');
    setNotice(`Copia descargada (${formatSize(sizeKb)}) y registrada en el historial.`);
    signalBug('happy', 'Copia lista', 1800);
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError('');
    setNotice('');

    const text = await file.text();
    const result = parseBackup(text);

    if (!result.ok) {
      setError(result.error);
      signalBug('alert', 'Archivo inválido', 2000);
      return;
    }

    setPending({
      backup: result.backup,
      fileName: file.name,
      sizeKb: Math.max(1, Math.round(file.size / 1024)),
    });
    signalBug('curious', undefined, 1200);
  }

  function confirmRestore() {
    if (!pending) return;

    dispatch({
      type: 'backup/restore',
      products: pending.backup.data.products,
      sales: pending.backup.data.sales,
      movements: pending.backup.data.movements,
      suppliers: pending.backup.data.suppliers,
      nextSequence: pending.backup.data.nextSequence,
    });
    dispatch({
      type: 'backup/add',
      backup: {
        id: `b-${Date.now()}`,
        at: new Date().toISOString(),
        sizeKb: pending.sizeKb,
        kind: 'manual',
        status: 'ok',
        note: `Restauración desde ${pending.fileName}`,
      },
    });

    setNotice(
      `Datos restaurados desde ${pending.fileName}: ${count(
        pending.backup.data.products.length,
      )} productos y ${count(pending.backup.data.sales.length)} ventas.`,
    );
    setPending(null);
  }

  const guide = (
    <>
      {state.backups.length} copias · última {dateTime(new Date(last.at))} ·{' '}
      {formatSize(totalSize)}
    </>
  );

  return (
    <AppShell section="Backups" guide={guide}>
      <div className={p.page}>
        <div className={p.inner}>
          <header className={p.head}>
            <div className={p.headText}>
              <p className={p.kicker}>Respaldo y recuperación</p>
              <h1 className={p.title}>Backups</h1>
              <p className={p.lead}>
                Copia completa del estado de la demo en un archivo JSON. Se descarga,
                se guarda fuera del proyecto y se puede restaurar en esta misma PC sin
                internet.
              </p>
            </div>
            <div className={p.actions}>
              <button
                type="button"
                className={p.ghost}
                onClick={() => fileRef.current?.click()}
              >
                Restaurar desde archivo
              </button>
              <button type="button" className={p.button} onClick={generateBackup}>
                Descargar copia
              </button>
            </div>
          </header>

          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="sr-only"
            aria-label="Archivo de copia de seguridad para restaurar"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              void onFile(file);
            }}
          />

          {notice && (
            <p className={p.notice} role="status">
              {notice}
            </p>
          )}

          {error && (
            <p className={p.notice} data-tone="error" role="alert">
              {error}
            </p>
          )}

          <section className={p.metricGrid} aria-label="Estado de las copias">
            <article className={p.metric}>
              <p className={p.metricLabel}>Última copia</p>
              <p className={p.metricValue}>{last.kind}</p>
              <p className={p.metricNote}>{dateTime(new Date(last.at))}</p>
            </article>

            <article className={p.metric}>
              <p className={p.metricLabel}>Copias retenidas</p>
              <p className={p.metricValue}>{count(state.backups.length)}</p>
              <p className={p.metricNote}>de un máximo de 20 en la demo</p>
            </article>

            <article className={p.metric}>
              <p className={p.metricLabel}>Espacio ocupado</p>
              <p className={p.metricValue}>{formatSize(totalSize)}</p>
              <p className={p.metricNote}>archivos JSON del prototipo</p>
            </article>

            <article className={p.metric}>
              <p className={p.metricLabel}>Estado</p>
              <p className={p.metricValue} data-state={last.status === 'ok' ? undefined : 'warn'}>
                {last.status === 'ok' ? 'Al día' : 'Parcial'}
              </p>
              <p className={p.metricNote}>
                {last.status === 'ok' ? 'lista para restaurar' : 'revisar la última copia'}
              </p>
            </article>
          </section>

          <div className={p.twoCol}>
            <section className={p.panel} aria-labelledby="history-title">
              <div className={p.panelHead}>
                <h2 className={p.panelTitle} id="history-title">
                  Historial de copias
                </h2>
                <span className={p.panelMeta}>más reciente primero</span>
              </div>

              <div className={p.tableWrap}>
                <table className={p.table}>
                  <thead>
                    <tr>
                      <th scope="col">Fecha</th>
                      <th scope="col">Tipo</th>
                      <th scope="col" className={p.num}>
                        Tamaño
                      </th>
                      <th scope="col">Estado</th>
                      <th scope="col">Detalle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.backups.map((backup) => (
                      <tr key={backup.id}>
                        <td className={p.mono}>{dateTime(new Date(backup.at))}</td>
                        <td>{backup.kind}</td>
                        <td className={p.num}>{formatSize(backup.sizeKb)}</td>
                        <td>
                          <span
                            className={p.tag}
                            data-state={backup.status === 'ok' ? 'ok' : 'warn'}
                          >
                            {backup.status === 'ok' ? 'completa' : 'parcial'}
                          </span>
                        </td>
                        <td className={p.muted}>{backup.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className={p.panel} aria-labelledby="policy-title">
              <div className={p.panelHead}>
                <h2 className={p.panelTitle} id="policy-title">
                  Política de la demo
                </h2>
                <span className={p.panelMeta}>propuesta</span>
              </div>

              <dl className={s.policy}>
                <div className={s.policyRow}>
                  <dt>Frecuencia</dt>
                  <dd>Automática diaria, 22:00</dd>
                </div>
                <div className={s.policyRow}>
                  <dt>Retención</dt>
                  <dd>30 días</dd>
                </div>
                <div className={s.policyRow}>
                  <dt>Destino</dt>
                  <dd>Carpeta local del equipo</dd>
                </div>
                <div className={s.policyRow}>
                  <dt>Incluye</dt>
                  <dd>Catálogo, ventas, movimientos y proveedores</dd>
                </div>
                <div className={s.policyRow}>
                  <dt>No incluye</dt>
                  <dd>Usuarios ni contraseñas (D-03)</dd>
                </div>
                <div className={s.policyRow}>
                  <dt>Formato actual</dt>
                  <dd>JSON del prototipo, versionado</dd>
                </div>
              </dl>

              <div className={s.policyNote}>
                <p>
                  En la etapa backend este mismo flujo ejecutará el dump de MySQL y
                  copiará la configuración. La pantalla no cambia: cambiará el archivo
                  que produce.
                </p>
                <p>
                  <strong>[Pendiente grupo]</strong> D-27: definir si Backups entra en el
                  alcance de la demo y quién puede restaurar.
                </p>
              </div>
            </section>
          </div>

          <p className={s.footNote}>
            {shop.name} · los datos restaurados reemplazan el estado en memoria de esta
            pestaña. Si querés volver al estado inicial, recargá la página.
          </p>
        </div>
      </div>

      {pending && (
        <ConfirmDialog
          title="Restaurar copia de seguridad"
          text={`Se van a reemplazar los datos actuales por ${count(
            pending.backup.data.products.length,
          )} productos, ${count(pending.backup.data.sales.length)} ventas y ${count(
            pending.backup.data.movements.length,
          )} movimientos del archivo ${pending.fileName} (${formatSize(
            pending.sizeKb,
          )}). Esta acción no se puede deshacer dentro de la demo.`}
          confirmLabel="Restaurar"
          onCancel={() => setPending(null)}
          onConfirm={confirmRestore}
        />
      )}
    </AppShell>
  );
}
