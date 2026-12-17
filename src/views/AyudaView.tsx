import { useEffect, useState } from 'react';
import { fetchHelpApi, type HelpResponseDto } from '../lib/api';
import a from '../styles/admin.module.css';

export function AyudaView() {
  const [help, setHelp] = useState<HelpResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchHelpApi()
      .then((data) => {
        if (!cancelled) setHelp(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'No se pudo cargar la guía funcional.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className={a.page}>
      <div className={a.scroll}>
        {error && <p className={a.bannerError}>{error}</p>}
        {loading && <p className={a.empty}>Cargando ayuda funcional…</p>}

        {help && (
          <>
            <section className={a.section}>
              <header className={a.sectionHead}>
                <h2 className={a.sectionTitle}>{help.sistema.nombre}</h2>
                <span className={a.badge}>Guía activa para rol {help.rol}</span>
              </header>
              <div className={a.sectionBody}>
                <p>
                  <strong>Comprobantes y cobros internos:</strong> {help.sistema.comprobante}
                </p>
                <p>
                  <strong>Operación local sin internet:</strong> {help.sistema.modoOffline}
                </p>
              </div>
            </section>

            <div className={a.helpGrid}>
              <section className={a.section}>
                <header className={a.sectionHead}>
                  <h2 className={a.sectionTitle}>Atajos de teclado del mostrador</h2>
                </header>
                <div className={a.tableWrap}>
                  <table className={a.table}>
                    <thead>
                      <tr>
                        <th>Tecla</th>
                        <th>Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {help.atajosTeclado.map((shortcut) => (
                        <tr key={shortcut.tecla}>
                          <td>
                            <kbd>{shortcut.tecla}</kbd>
                          </td>
                          <td>{shortcut.accion}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className={a.section}>
                <header className={a.sectionHead}>
                  <h2 className={a.sectionTitle}>Reglas internas de caja y Ferrobot IA</h2>
                </header>
                <div className={a.sectionBody}>
                  <p>
                    <strong>Efectivo:</strong> {help.mediosPago.efectivo.discountPct}% de descuento
                    interno con cálculo automático de vuelto.
                  </p>
                  <p>
                    <strong>Transferencia:</strong> ajuste {help.mediosPago.transferencia.adjustmentPct}
                    % (solo registro interno de caja).
                  </p>
                  <p>
                    <strong>Tarjeta (registro interno):</strong>{' '}
                    {help.mediosPago.tarjeta.installments
                      .map((i) => `${i.count} cuota${i.count > 1 ? 's' : ''} (+${i.surchargePct}%)`)
                      .join(' · ')}
                  </p>
                  <p>
                    <strong>Motor IA:</strong> {help.asistenteIA.estrategia} (
                    <span className={a.mono}>{help.asistenteIA.modeloNube}</span> →{' '}
                    <span className={a.mono}>{help.asistenteIA.modeloLocal}</span> +{' '}
                    <span className={a.mono}>{help.asistenteIA.modeloEmbeddings}</span>).
                  </p>
                  <p className={a.sectionMeta}>{help.asistenteIA.alcance}</p>
                </div>
              </section>
            </div>

            <div className={a.helpGrid}>
              {help.secciones.map((sec) => (
                <section key={sec.id} className={a.section}>
                  <header className={a.sectionHead}>
                    <h2 className={a.sectionTitle}>{sec.titulo}</h2>
                    {sec.rolMinimo === 'ADMIN' && (
                      <span className={a.badge} data-tone="warn">
                        Solo Admin
                      </span>
                    )}
                  </header>
                  <div className={a.sectionBody}>
                    <p className={a.sectionMeta}>{sec.resumen}</p>
                    <ol className={a.stepList}>
                      {sec.pasos.map((paso, idx) => (
                        <li key={idx}>{paso}</li>
                      ))}
                    </ol>
                  </div>
                </section>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
