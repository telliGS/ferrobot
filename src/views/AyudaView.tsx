import { useEffect, useState } from 'react';
import { fetchHelpApi, type HelpResponseDto, type UserRole } from '../lib/api';
import a from '../styles/admin.module.css';

type ManualTab = 'admin' | 'empleado' | 'referencia';

type ManualBlock = {
  id: string;
  code: string;
  title: string;
  summary: string;
  steps: string[];
};

const EMPLOYEE_BLOCKS: ManualBlock[] = [
  {
    id: 'emp-acceso',
    code: '01',
    title: 'Inicio de sesión y cierre seguro',
    summary: 'Cada empleado ingresa con su usuario o email y su contraseña personal.',
    steps: [
      'Ingresá tu usuario o email y contraseña en la pantalla de acceso.',
      'El sistema abre directamente el Mostrador (POS) y muestra en la barra superior el rótulo MOSTRADOR · EMPLEADO.',
      'Si olvidaste tu contraseña, pedile al administrador un código temporal (válido por 30 minutos y de un solo uso) y usá «Tengo un código de recuperación».',
      'Al terminar tu turno, presioná Salir para revocar la sesión y evitar que otra persona registre ventas a tu nombre.',
    ],
  },
  {
    id: 'emp-pos',
    code: '02',
    title: 'Punto de Venta (POS) y regla de medidas',
    summary: 'Búsqueda instantánea, selección por variante exacta y armado de nota de venta.',
    steps: [
      'Presioná F2 para ir al buscador y escribí el producto, código o medida (por ejemplo: clavo 2, 5/16, cinta).',
      'Recorré productos con ↓ y ↑. Al seleccionar un producto con medidas, usá ← y → para elegir la variante exacta en la escala.',
      'Presioná Enter para agregar al ticket. Podés editar la cantidad directamente haciendo clic sobre el número; Escape cancela la edición.',
      'Las variantes sin stock siguen visibles pero tachadas para que puedas informar al cliente o buscar una alternativa.',
    ],
  },
  {
    id: 'emp-cobro',
    code: '03',
    title: 'Medios de pago internos y remito REM',
    summary: 'Todos los cobros son de registro interno de mostrador (no usa pasarelas externas ni AFIP).',
    steps: [
      'Elegí el medio de pago interno: Efectivo (con descuento automático y cálculo de vuelto), Transferencia o Tarjeta (1, 3 o 6 cuotas internas).',
      'Si el cliente paga en efectivo, ingresá con cuánto abona para calcular el vuelto exacto.',
      'Presioná Cobrar o Ctrl + Enter. El servidor recalcula totales, descuenta stock y emite el comprobante no fiscal REM-XXXXXX.',
      'Desde la vista del comprobante podés imprimirlo o cerrarlo para atender al siguiente cliente.',
    ],
  },
  {
    id: 'emp-ia',
    code: '04',
    title: 'Asistente de mostrador Ferrobot (IA)',
    summary: 'Copiloto acoplado a la izquierda del POS para consultar medidas, stock y alternativas sin tocar el ticket.',
    steps: [
      'Al iniciar sesión como empleado en escritorio (> 900 px), Ferrobot abre automáticamente en la columna izquierda (IA → Catálogo → Nota de venta).',
      'Podés ocultarlo o mostrarlo con F5, el botón IA del riel o el botón «Ferrobot IA» junto al buscador.',
      'Hacé consultas reales o enviá una búsqueda sin coincidencias directo con «Consultar … con Ferrobot IA →», y tocá «Ver en catálogo →» para posicionar esa variante.',
      'Usá «Nueva consulta» para limpiar la conversación entre clientes. Ferrobot no modifica la nota de venta ni expone costos internos; sin internet usa Ollama local automáticamente.',
    ],
  },
  {
    id: 'emp-caja',
    code: '05',
    title: 'Mi Caja y cierre diario',
    summary: 'Consultá únicamente tus propios remitos y tu arqueo por forma de pago.',
    steps: [
      'Abrí CAJA en el riel izquierdo. El filtro inicia en el día de hoy.',
      'Revisá el total confirmado y los subtotales de efectivo, transferencia y tarjeta de tus ventas.',
      'Usá «Ver remito» para reimprimir cualquier comprobante REM-XXXXXX propio.',
      'Si hubo un error de cobro, avisale al administrador: solo el rol ADMIN puede anular una venta y reintegrar el stock.',
    ],
  },
  {
    id: 'emp-avisos',
    code: '06',
    title: 'Bandeja de avisos y cambio de clave',
    summary: 'Recibí comunicados y correos internos enviados por el administrador y cuidá tu contraseña.',
    steps: [
      'Cuando tengas mensajes pendientes, el botón «Avisos (N)» de la barra superior se resalta.',
      'Abrilo, leé el comunicado y tocá «Marcar leído» para confirmar recepción.',
      'Para cambiar tu contraseña actual, hacé clic en «Clave» en la barra superior. Al guardarla se cierra la sesión para volver a ingresar con la nueva.',
    ],
  },
];

const ADMIN_BLOCKS: ManualBlock[] = [
  {
    id: 'adm-dashboard',
    code: '01',
    title: 'Dashboard de Administración y flags de categoría',
    summary: 'Pantalla inicial exclusiva del rol ADMIN con 4 indicadores, flags de filtro y 12 tarjetas limpias.',
    steps: [
      'Al ingresar como ADMIN se abre automáticamente el Panel de Administración (atajo F9 o botón «← Dashboard» desde cualquier otra vista).',
      'La cabecera muestra el estado en vivo de MySQL e IA (Groq / Ollama local / Offline), el botón «Manual de usuario» (también en AYU del riel) y Actualizar.',
      'La franja superior resume 4 indicadores: recaudación de hoy, recaudación del mes, alertas de stock y seguridad 24h (estas dos abren su sección al hacer clic).',
      'Usá los flags de categoría (Todos, Operación, Catálogo y Stock, Reportes y Control, Equipo y Sistema, y Atención cuando hay excepciones) para filtrar las tarjetas.',
      'Cada tarjeta muestra una excepción solo cuando requiere atención y te lleva directamente al módulo y pestaña correspondiente.',
    ],
  },
  {
    id: 'adm-catalogo',
    code: '02',
    title: 'Catálogo, variantes, precios y costos (CAT)',
    summary: 'La variante es la unidad de verdad: precio, costo interno, SKU, stock actual y mínimo.',
    steps: [
      'Entrá a CAT para administrar Productos y Variantes, Categorías, Marcas y Reglas IA.',
      'Al crear o editar variantes cargá precio de venta y costo interno (este dato jamás se expone al vendedor ni a la IA).',
      'Las bajas son lógicas (activo/inactivo) para conservar el historial de ventas y remitos anteriores.',
      'Cada cambio en productos o variantes sincroniza automáticamente el índice vectorial del asistente IA.',
    ],
  },
  {
    id: 'adm-inventario',
    code: '03',
    title: 'Inventario, alertas de mínimo y proveedores (INV)',
    summary: 'Control total de movimientos manuales, reposición y proveedores con validación de CUIT.',
    steps: [
      'En INV → Movimientos registrá INGRESO (compras), EGRESO (mermas/roturas) o AJUSTE (conteo físico); el sistema bloquea stock negativo.',
      'En INV → Alertas revisá las variantes que perforaron stock mínimo y marcalas como atendidas luego de reponer.',
      'En INV → Proveedores administrá razón social, CUIT, teléfono, email y dirección con baja lógica.',
    ],
  },
  {
    id: 'adm-reportes',
    code: '04',
    title: '3 Reportes oficiales exportables con logo (REP)',
    summary: 'Generación y descarga en Excel con logo (.xls) y CSV limpio.',
    steps: [
      'Reporte 1 — Ventas por período: filtrable por rango de fechas y medio de pago.',
      'Reporte 2 — Reposición a proveedores: variantes en o debajo de stock mínimo con cantidad sugerida y costo estimado.',
      'Reporte 3 — Inventario valorado: valuación a costo, precio de venta y margen estimado por categoría.',
    ],
  },
  {
    id: 'adm-logs',
    code: '05',
    title: 'Logs de ingreso y auditoría de seguridad (SIS → Logs)',
    summary: 'Trazabilidad completa de inicios de sesión, fallidos, bloqueos 403 y operaciones críticas.',
    steps: [
      'Desde el indicador «Seguridad 24h» o la tarjeta «Logs y Auditoría» del Dashboard entrás directo al historial de accesos.',
      'En SIS → Logs de Ingreso y Auditoría alterná entre «Logs de ingreso y sesiones», «Todos los eventos» y «Solo denegados».',
      'Filtrá por usuario, resultado o rango de fechas y exportá la vista filtrada a CSV.',
      'Revisá el bloque de Alertas de actividad anómala (24h): logins fallidos reiterados, accesos 403, ajustes manuales y ventas fuera de horario.',
    ],
  },
  {
    id: 'adm-correos',
    code: '06',
    title: 'Envío de correos y comunicados al personal (SIS → Correos)',
    summary: 'Despacho a todo el personal, solo vendedores o un empleado puntual, 100% offline-safe.',
    steps: [
      'Ingresá desde la tarjeta «Correos y Comunicados» del Dashboard o desde SIS → Correos y Comunicados.',
      'Elegí destinatarios (Todos, Solo vendedores o Empleado individual con su email visible), prioridad y plantilla opcional.',
      'Cada envío queda publicado en la bandeja interna «Avisos» del empleado (con seguimiento de lecturas) y genera un archivo RFC-5322 (.eml) descargable.',
      'Si configurás SMTP en el servidor (.env), además intenta enviarlo por correo externo; si no hay internet o falla SMTP, nunca se bloquea ni pierde el mensaje.',
    ],
  },
  {
    id: 'adm-backups',
    code: '07',
    title: 'Backups cifrados (BD + config) y usuarios (SIS)',
    summary: 'Contingencia real verificable y administración segura de cuentas.',
    steps: [
      'En SIS → Backups generá respaldos .enc (cifrado AES-256-GCM), .json o .sql fuera de las rutas públicas.',
      'Para restaurar un archivo .json o .enc, confirmá escribiendo exactamente RESTAURAR; la operación es transaccional.',
      'En SIS → Usuarios podés crear cuentas, activar/desactivar personal (no podés desactivarte a vos mismo), cambiar claves o generar códigos temporales de recupero (1 uso, 30 min).',
    ],
  },
  {
    id: 'adm-ia',
    code: '08',
    title: 'Reglas de negocio y caché IA (CAT → Reglas)',
    summary: 'Mejorá las respuestas de Ferrobot con sinónimos y jerga ferretera del local.',
    steps: [
      'Cargá términos locales en SINONIMO, JERGA o REGLA (ej.: «chapa acanalada», «precinto»).',
      'Usá «Refrescar caché IA» después de cambios masivos o restauraciones de backup.',
    ],
  },
];

const ROLE_MATRIX: Array<{ module: string; vendedor: string; admin: string }> = [
  { module: 'Dashboard con flags y KPIs', vendedor: 'No', admin: 'Sí (inicio automático / F9)' },
  { module: 'POS y emisión de remito REM', vendedor: 'Sí', admin: 'Sí (F1)' },
  { module: 'Asistente Ferrobot IA (sin costos)', vendedor: 'Sí', admin: 'Sí' },
  { module: 'Caja y cierre diario', vendedor: 'Solo sus ventas', admin: 'Global + desglose + anulación' },
  { module: 'Catálogo, costos y márgenes', vendedor: 'Consulta sin costos ni proveedor', admin: 'ABM completo + baja lógica' },
  { module: 'Stock, alertas y proveedores', vendedor: 'No', admin: 'ABM completo + movimientos' },
  { module: '3 Reportes (Excel con logo / CSV)', vendedor: 'No', admin: 'Sí' },
  { module: 'Logs de ingreso y auditoría', vendedor: 'No', admin: 'Sí + alertas 24h + CSV' },
  { module: 'Enviar correos y comunicados', vendedor: 'Solo lectura de sus avisos', admin: 'Envío individual / grupal + .eml' },
  { module: 'Usuarios y códigos temporales 30 min', vendedor: 'Solo cambio de clave propia', admin: 'ABM completo + recupero' },
  { module: 'Backups cifrados y restore', vendedor: 'No', admin: 'Sí (.enc / .json / .sql)' },
  { module: 'Manual de usuario', vendedor: 'Manual de Empleado', admin: 'Manual Admin + Manual Empleado' },
];

type AyudaViewProps = {
  role: UserRole;
};

export function AyudaView({ role }: AyudaViewProps) {
  const isAdmin = role === 'ADMIN';
  const [tab, setTab] = useState<ManualTab>(isAdmin ? 'admin' : 'empleado');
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

  function handlePrintManual() {
    document.body.dataset.printingManual = 'true';
    const cleanup = () => {
      delete document.body.dataset.printingManual;
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1000);
  }

  return (
    <div className={a.page}>
      <nav className={a.subnav} aria-label="Manuales de usuario">
        <div className={a.subnavTabs}>
          {isAdmin && (
            <button
              type="button"
              className={a.subtab}
              data-active={tab === 'admin'}
              onClick={() => setTab('admin')}
            >
              Manual del Administrador
            </button>
          )}
          <button
            type="button"
            className={a.subtab}
            data-active={tab === 'empleado'}
            onClick={() => setTab('empleado')}
          >
            Manual del Empleado (Mostrador)
          </button>
          <button
            type="button"
            className={a.subtab}
            data-active={tab === 'referencia'}
            onClick={() => setTab('referencia')}
          >
            Atajos, Pagos y Modo Offline
          </button>
        </div>

        <div className={a.toolbarInline}>
          <button
            type="button"
            className={`${a.btnPrimary} ${a.btnSmall}`}
            onClick={handlePrintManual}
          >
            Imprimir / Guardar PDF
          </button>
        </div>
      </nav>

      <div className={a.scroll} data-print-manual>
        {error && <p className={a.bannerError}>{error}</p>}
        {loading && <p className={a.empty}>Cargando manual de usuario…</p>}

        {!loading && (
          <>
            <section className={a.section}>
              <header className={a.sectionHead}>
                <h2 className={a.sectionTitle}>
                  {tab === 'admin'
                    ? 'Manual del Administrador · Ferretería POS'
                    : tab === 'empleado'
                      ? 'Manual del Empleado (Mostrador) · Ferretería POS'
                      : 'Referencia Rápida: Atajos, Pagos e IA Offline'}
                </h2>
                <span className={a.badge} data-tone={isAdmin ? 'warn' : 'ok'}>
                  Sesión actual: {role}
                </span>
              </header>
              <div className={a.sectionBody}>
                <p>
                  <strong>Comprobantes y cobros internos:</strong>{' '}
                  {help?.sistema.comprobante ??
                    'Comprobante interno de mostrador (remito no fiscal REM-XXXXXX). No emite facturación fiscal AFIP.'}
                </p>
                <p>
                  <strong>Operación local sin internet:</strong>{' '}
                  {help?.sistema.modoOffline ??
                    'Opera 100% local con MySQL 9 y Ollama. Si la IA o SMTP no están disponibles, ventas, stock y avisos internos siguen funcionando.'}
                </p>
              </div>
            </section>

            {tab === 'admin' && isAdmin && (
              <>
                <div className={a.helpGrid}>
                  {ADMIN_BLOCKS.map((block) => (
                    <section key={block.id} className={a.section}>
                      <header className={a.sectionHead}>
                        <h3 className={a.sectionTitle}>
                          {block.code} · {block.title}
                        </h3>
                        <span className={a.badge} data-tone="warn">
                          ADMIN
                        </span>
                      </header>
                      <div className={a.sectionBody}>
                        <p className={a.sectionMeta}>{block.summary}</p>
                        <ol className={a.stepList}>
                          {block.steps.map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    </section>
                  ))}
                </div>

                <section className={a.section}>
                  <header className={a.sectionHead}>
                    <h3 className={a.sectionTitle}>Matriz de permisos por rol (VENDEDOR vs ADMIN)</h3>
                  </header>
                  <div className={a.tableWrap}>
                    <table className={a.table}>
                      <thead>
                        <tr>
                          <th>Módulo / Función</th>
                          <th>Empleado (VENDEDOR)</th>
                          <th>Administrador (ADMIN)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ROLE_MATRIX.map((row) => (
                          <tr key={row.module}>
                            <td>{row.module}</td>
                            <td>{row.vendedor}</td>
                            <td>{row.admin}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}

            {tab === 'empleado' && (
              <div className={a.helpGrid}>
                {EMPLOYEE_BLOCKS.map((block) => (
                  <section key={block.id} className={a.section}>
                    <header className={a.sectionHead}>
                      <h3 className={a.sectionTitle}>
                        {block.code} · {block.title}
                      </h3>
                      <span className={a.badge} data-tone="ok">
                        Mostrador
                      </span>
                    </header>
                    <div className={a.sectionBody}>
                      <p className={a.sectionMeta}>{block.summary}</p>
                      <ol className={a.stepList}>
                        {block.steps.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  </section>
                ))}
              </div>
            )}

            {tab === 'referencia' && help && (
              <>
                <div className={a.helpGrid}>
                  <section className={a.section}>
                    <header className={a.sectionHead}>
                      <h3 className={a.sectionTitle}>Atajos de teclado</h3>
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
                      <h3 className={a.sectionTitle}>Reglas internas de caja y Ferrobot IA</h3>
                    </header>
                    <div className={a.sectionBody}>
                      <p>
                        <strong>Efectivo:</strong> {help.mediosPago.efectivo.discountPct}% de
                        descuento interno con cálculo automático de vuelto.
                      </p>
                      <p>
                        <strong>Transferencia:</strong> ajuste{' '}
                        {help.mediosPago.transferencia.adjustmentPct}% (registro interno de caja).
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
                        <h3 className={a.sectionTitle}>{sec.titulo}</h3>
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
          </>
        )}
      </div>
    </div>
  );
}
