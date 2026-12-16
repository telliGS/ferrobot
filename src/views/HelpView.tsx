import s from './HelpView.module.css';
import p from '../styles/page.module.css';
import { AppShell } from '../components/AppShell';
import { BrandMark } from '../components/BrandMark';
import { useChrome } from '../app/chrome';
import { shop } from '../data/shop';

const shortcuts = [
  { keys: 'F1', action: 'Abrir el punto de venta', adminOnly: false },
  { keys: 'F2', action: 'Enfocar el buscador del POS', adminOnly: false },
  { keys: 'F3', action: 'Abrir Inventario', adminOnly: true },
  { keys: 'F4', action: 'Abrir Reportes', adminOnly: true },
  { keys: 'F5', action: 'Abrir o cerrar Ferrobot', adminOnly: false },
  { keys: 'F6', action: 'Abrir esta ayuda', adminOnly: false },
  { keys: 'F7', action: 'Abrir el Tablero', adminOnly: true },
  { keys: 'F8', action: 'Abrir Backups', adminOnly: true },
  { keys: 'F9', action: 'Abrir Empleados', adminOnly: true },
  { keys: '↓ / ↑', action: 'Recorrer los resultados del POS', adminOnly: false },
  { keys: '← / →', action: 'Cambiar de medida en la fila activa', adminOnly: false },
  { keys: 'Enter', action: 'Agregar la variante al ticket', adminOnly: false },
  { keys: 'Ctrl + Enter', action: 'Cobrar la nota de venta', adminOnly: false },
  { keys: 'Esc', action: 'Cerrar el panel o el diálogo activo', adminOnly: false },
];

const modules = [
  {
    id: 'pos',
    code: 'CU-01',
    title: 'Punto de venta',
    text: 'Buscá por nombre, código o medida. Elegí la variante, agregala con Enter y cobrá con Ctrl+Enter. La nota se conserva si cambiás de módulo. Con «Mi turno» controlás tus ventas del día y el desglose por forma de pago.',
  },
  {
    id: 'ferrobot',
    code: 'CU-02',
    title: 'Ferrobot',
    text: 'Responde precio, stock y medidas del catálogo local. Se abre sobre la vista actual sin cambiar de módulo; elegir una tarjeta es lo que lleva al POS con esa variante señalada. No modifica el ticket, no inventa datos y no habla de ventas ni proveedores.',
  },
  {
    id: 'inventario',
    code: 'CU-04',
    title: 'Inventario',
    text: 'Alta, edición y baja lógica de productos. El stock y el mínimo viven en cada variante; cada ajuste genera un movimiento trazable.',
  },
  {
    id: 'reportes',
    code: 'CU-03',
    title: 'Reportes',
    text: 'Ventas, stock crítico y rotación. Exportá CSV para Excel o imprimí la hoja con la marca de la demo para guardar como PDF.',
  },
  {
    id: 'backups',
    code: '—',
    title: 'Backups',
    text: 'Descarga un JSON con catálogo, ventas, movimientos y proveedores. La restauración valida el archivo antes de reemplazar los datos.',
  },
  {
    id: 'tablero',
    code: 'CU-03',
    title: 'Tablero',
    text: 'Vista de Administración: balance del mes, flag de copias (rollback), logs de actividad, ingresos recientes, evolución de siete días, alertas y salud del inventario. Desde acá se sube un producto o se abre Ferrobot.',
  },
  {
    id: 'empleados',
    code: '—',
    title: 'Empleados',
    text: 'Padrón de usuarios con rol de Administración o Mostrador. Permite altas, edición, baja lógica, reactivación y restablecer la clave de demostración. Solo lo ve Administración.',
  },
];

export function HelpView() {
  const chrome = useChrome();

  return (
    <AppShell section="Ayuda" guide="Guía funcional · atajos · alcance de la demo">
      <div className={p.page}>
        <div className={p.inner}>
          <header className={p.head}>
            <div className={p.headText}>
              <p className={p.kicker}>Documentación integrada</p>
              <h1 className={p.title}>Ayuda</h1>
              <p className={p.lead}>
                Guía del prototipo para el mostrador y para la defensa. Todo lo que se
                describe acá funciona sin internet y con datos ficticios.
              </p>
            </div>
            <div className={p.actions}>
              <button type="button" className={p.ghost} onClick={() => chrome.navigate('pos')}>
                Ir al POS
              </button>
              {chrome.user.role === 'administrador' && (
                <button
                  type="button"
                  className={p.button}
                  onClick={() => chrome.navigate('inventory')}
                >
                  Abrir Inventario
                </button>
              )}
            </div>
          </header>

          <div className={s.layout}>
            <nav className={s.index} aria-label="Contenido de la ayuda">
              <p className={s.indexTitle}>Contenido</p>
              <a href="#primeros-pasos">Primeros pasos</a>
              <a href="#atajos">Atajos de teclado</a>
              <a href="#modulos">Módulos</a>
              <a href="#preguntas">Preguntas frecuentes</a>
              <a href="#alcance">Alcance de la demo</a>
              <a href="#glosario">Glosario</a>
            </nav>

            <div className={s.content}>
              <section className={s.block} id="primeros-pasos">
                <p className={s.blockKicker}>En cinco minutos</p>
                <h2 className={s.blockTitle}>Primeros pasos</h2>

                <ol className={s.steps}>
                  <li>
                    <span className={s.stepNumber}>01</span>
                    <div>
                      <p className={s.stepTitle}>Entrá con un perfil</p>
                      <p className={s.stepText}>
                        Administración ve todo; Mostrador solo POS y Ayuda. La
                        autenticación es simulada (D-03): las credenciales están en la
                        pantalla de acceso.
                      </p>
                    </div>
                  </li>
                  <li>
                    <span className={s.stepNumber}>02</span>
                    <div>
                      <p className={s.stepTitle}>Buscá y agregá</p>
                      <p className={s.stepText}>
                        En el POS escribí <code>clavo 2</code>, <code>5/16</code> o el
                        código. Con <kbd>↓</kbd> recorrés, con <kbd>←</kbd>/
                        <kbd>→</kbd> cambiás de medida y con <kbd>Enter</kbd> agregás.
                      </p>
                    </div>
                  </li>
                  <li>
                    <span className={s.stepNumber}>03</span>
                    <div>
                      <p className={s.stepTitle}>Cobrá</p>
                      <p className={s.stepText}>
                        Elegí la forma de pago y usá <kbd>Ctrl</kbd>+<kbd>Enter</kbd>. El
                        comprobante se imprime; no es una factura fiscal.
                      </p>
                    </div>
                  </li>
                  <li>
                    <span className={s.stepNumber}>04</span>
                    <div>
                      <p className={s.stepTitle}>Mirá el impacto</p>
                      <p className={s.stepText}>
                        La venta descuenta stock, deja un movimiento y actualiza el
                        tablero, los reportes y las alertas. Todo sale del mismo store.
                      </p>
                    </div>
                  </li>
                </ol>
              </section>

              <section className={s.block} id="atajos">
                <p className={s.blockKicker}>Teclado primero</p>
                <h2 className={s.blockTitle}>Atajos de teclado</h2>
                <p className={s.blockLead}>
                  El mostrador se usa sin mouse. Los atajos de sección no se disparan
                  dentro de un campo de texto, salvo <kbd>F5</kbd> y <kbd>F6</kbd>.
                </p>

                <div className={s.shortcutTable}>
                  {shortcuts.map((item) => (
                    <div className={s.shortcutRow} key={item.keys}>
                      <span className={s.keys}>
                        {item.keys.split(' / ').map((key) => (
                          <kbd key={key}>{key}</kbd>
                        ))}
                      </span>
                      <span className={s.shortcutAction}>
                        {item.action}
                        {item.adminOnly && (
                          <span className={p.tag} data-state="warn">
                            solo administración
                          </span>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className={s.block} id="modulos">
                <p className={s.blockKicker}>Mapa del sistema</p>
                <h2 className={s.blockTitle}>Módulos</h2>

                <div className={s.moduleGrid}>
                  {modules.map((module) => (
                    <article className={s.module} key={module.id}>
                      <p className={s.moduleCode}>{module.code}</p>
                      <h3 className={s.moduleTitle}>{module.title}</h3>
                      <p className={s.moduleText}>{module.text}</p>
                    </article>
                  ))}
                </div>
              </section>

              <section className={s.block} id="preguntas">
                <p className={s.blockKicker}>Dudas de mostrador</p>
                <h2 className={s.blockTitle}>Preguntas frecuentes</h2>

                <div className={s.faqList}>
                  <details className={s.faq}>
                    <summary>¿La nota de venta se pierde si cambio de módulo?</summary>
                    <p>
                      No. El ticket vive en el store compartido y se conserva al ir a
                      Inventario o Reportes. Volvé al POS y la nota sigue ahí.
                    </p>
                  </details>

                  <details className={s.faq}>
                    <summary>¿Qué muestra “Mi turno”?</summary>
                    <p>
                      Las ventas de hoy registradas a tu nombre: cantidad, artículos, total
                      y desglose por forma de pago. Se abre desde el botón en la cabecera
                      de la nota de venta y coincide con el cierre de caja del backend.
                    </p>
                  </details>

                  <details className={s.faq}>
                    <summary>¿Ferrobot puede agregar productos o cobrar?</summary>
                    <p>
                      No. Consulta el catálogo y muestra tarjetas; el ticket se maneja
                      solo desde el POS. El alcance definitivo es D-33, pendiente del
                      grupo.
                    </p>
                  </details>

                  <details className={s.faq}>
                    <summary>¿Qué pasa si la copia de seguridad está dañada?</summary>
                    <p>
                      La restauración valida la marca, la versión, los productos y las
                      ventas antes de abrir la confirmación. Si algo falta, muestra el
                      error y no toca los datos actuales.
                    </p>
                  </details>

                  <details className={s.faq}>
                    <summary>¿Por qué el precio de una venta vieja no cambia?</summary>
                    <p>
                      El precio se congela al agregar la línea (D-20). Si el catálogo se
                      actualiza, el comprobante y los reportes conservan el precio que se
                      cobró.
                    </p>
                  </details>

                  <details className={s.faq}>
                    <summary>¿Los reportes salen con logo?</summary>
                    <p>
                      La hoja imprimible y el PDF muestran la marca provisional. El CSV
                      incluye nombre, reporte y fecha, pero no puede incrustar imágenes.
                      [Pendiente grupo] Definir el formato oficial.
                    </p>
                  </details>
                </div>
              </section>

              <section className={s.block} id="alcance">
                <p className={s.blockKicker}>Honestidad de prototipo</p>
                <h2 className={s.blockTitle}>Alcance de la demo</h2>

                <div className={s.scope}>
                  <div className={s.scopeRow}>
                    <span>Interfaz y navegación</span>
                    <span className={p.tag} data-state="ok">
                      funcionando
                    </span>
                  </div>
                  <div className={s.scopeRow}>
                    <span>Datos de catálogo, ventas y movimientos</span>
                    <span className={p.tag} data-state="live">
                      ficticios, en memoria
                    </span>
                  </div>
                  <div className={s.scopeRow}>
                    <span>Autenticación</span>
                    <span className={p.tag}>simulada (D-03)</span>
                  </div>
                  <div className={s.scopeRow}>
                    <span>Backend, MySQL y API REST</span>
                    <span className={p.tag} data-state="warn">
                      pendiente
                    </span>
                  </div>
                  <div className={s.scopeRow}>
                    <span>Backups</span>
                    <span className={p.tag}>JSON del prototipo</span>
                  </div>
                  <div className={s.scopeRow}>
                    <span>Ferrobot con IA real / RAG</span>
                    <span className={p.tag} data-state="warn">
                      motor determinístico local
                    </span>
                  </div>
                  <div className={s.scopeRow}>
                    <span>Logo y nombre definitivos</span>
                    <span className={p.tag}>D-09 pendiente</span>
                  </div>
                </div>

                <div className={s.contact}>
                  <BrandMark size="sm" />
                  <p>
                    {shop.name} · {shop.subtitle}. Prototipo de Taller de Integración
                    (UADER). Los datos no pertenecen a ninguna ferretería real.
                  </p>
                </div>
              </section>

              <section className={s.block} id="glosario">
                <p className={s.blockKicker}>Vocabulario</p>
                <h2 className={s.blockTitle}>Glosario</h2>

                <dl className={s.glossary}>
                  <div>
                    <dt>Variante</dt>
                    <dd>
                      La unidad que se vende y se cuenta: 2", 5/16", 500 ml. Tiene precio,
                      stock y mínimo propios.
                    </dd>
                  </div>
                  <div>
                    <dt>Stock mínimo</dt>
                    <dd>
                      Umbral de reposición por variante. Si el stock queda en o por debajo,
                      aparece una alerta.
                    </dd>
                  </div>
                  <div>
                    <dt>Movimiento</dt>
                    <dd>
                      Entrada, salida, ajuste o venta que explica por qué cambió el stock.
                      Sin movimientos, el inventario no es trazable.
                    </dd>
                  </div>
                  <div>
                    <dt>Comprobante interno</dt>
                    <dd>
                      Remito no fiscal de mostrador. No reemplaza una factura ni se envía
                      a AFIP.
                    </dd>
                  </div>
                  <div>
                    <dt>Valorización</dt>
                    <dd>
                      Dinero inmovilizado en stock. La demo usa precio de venta porque el
                      costo no está en el MER (D-11).
                    </dd>
                  </div>
                  <div>
                    <dt>D-xx</dt>
                    <dd>
                      Número del registro de decisiones del proyecto, en{' '}
                      <code>docs/decisiones.md</code>. Sirve para defender qué está
                      cerrado y qué falta acordar.
                    </dd>
                  </div>
                </dl>
              </section>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
