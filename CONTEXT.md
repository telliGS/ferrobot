# CONTEXT — Ferretería POS (Taller de Integración)

> Documento de contexto para retomar el proyecto en cualquier sesión. Actualizado: 15/12/2026.

## Visión general

Sistema de **gestión de inventario y punto de venta (POS) para ferretería**, con un **asistente de IA conversacional** como diferencial. Materia: Taller de Integración (Analista en Sistemas, UADER). Etapa actual: **prototipo de frontend completo con datos mock** (POS, Ferrobot global, Tablero ADMIN ampliado, Empleados, Mi turno, Inventario, Reportes, Backups y Ayuda). El backend `ferrobot-back` y el dump MySQL existen, pero **no están conectados**: Fran pidió el 15/12/2026 no conectarlos todavía.

Problema que resuelve (informe, §2.2):
1. Variantes difíciles de controlar (medidas, materiales, diámetros) → planillas manuales.
2. Stock mínimo sin control → reposición por revisión visual.
3. Trazabilidad difusa entre stock físico y digital.
4. Búsqueda lenta de precios/equivalencias en el mostrador.

## Equipo y roles (informe §8.2)

| Integrante | Rol |
|---|---|
| Valentino Martin | PM / Backend (API REST, MySQL, IA) |
| Francisco Restano | Frontend / UI-UX (SPA, POS, chat) |
| Guillermo Telli (usuario) | QA / Full Stack & Analytics (reportes, documentación) |

Regularidad: **aprobada**. Falta la instancia de **evaluación final del software**.

## Módulos (informe §5)

| Módulo | Caso de uso | Actor | Estado en el prototipo |
|---|---|---|---|
| Punto de Venta (POS) | CU-01 | Vendedor / Admin | Completo con datos mock; incluye franja y diálogo “Mi turno” |
| Asistente de IA | CU-02 | Todos | Ferrobot determinístico, solo catálogo; integrado en POS y como panel superpuesto en el resto de las vistas |
| Tablero ADMIN | CU-03 | Administrador | Cifras del día y del mes, arqueo por medio de pago, copias/rollback, logs de actividad, nuevos ingresos, 7 días, alertas y últimas ventas |
| Reportes y Alertas | CU-03 | Administrador | Tres reportes, CSV e impresión |
| Catálogo e Inventario | CU-04 | Administrador | ABM de productos, variantes y proveedores |
| Empleados | (prototipo, no listado en el informe) | Administrador | ABM de usuarios demo, baja lógica, reactivación y restablecimiento simulado de clave. `[Pendiente grupo]` alcance real |
| Backups | (exigido por cátedra) | Administrador | JSON descargable y restaurable |
| Ayuda / Documentación | (exigido por cátedra) | Todos | Guía, atajos, alcance y glosario |

## Stack definido en el informe

- Frontend: **Vite + React + TypeScript** (SPA), responsive.
- Backend: **Node.js + Express**, API REST, TS estricto, arquitectura por capas.
- BD: **MySQL** relacional (InnoDB) + tipo `VECTOR` para embeddings (RAG).
- IA: **Groq** (nube) con fallback a **Ollama** (local), patrón Strategy.
- Proceso: **Kanban / Trello**, reuniones semanales, Git institucional.
- Plan: 5 fases / 5 meses.

## Entidades mencionadas

Del texto (no de los diagramas, que son imágenes): `productos`, `variantes`, `categorías`, `ventas`, `detalle_venta`, `proveedores`, `base_conocimiento` (MER §6.2); `AlertaStock`, `ServicioIA`, `OrquestadorIA`, `GroqNubeStrategy`, `OllamaLocalStrategy`, `BaseConocimientoVectorial` (clases §4.2).

## Requisitos de la cátedra (evaluación final)

- Software al **95–100%**, todos los módulos funcionando.
- Debe correr **local en la PC de un integrante**; no se exige despliegue productivo.
- Si un módulo falla por depender de internet/servicios externos, **no se aprueba**.
- Obligatorio: Backups (BD + config), 3 reportes exportables Excel/CSV con logo, Ayuda integrada, README, datos de prueba masivos y creíbles, código en Git de la cátedra.
- Dictamen con 13 puntos; varios con `*` (obligatorios): investigación, exposición oral, justificación de IS, conocimiento del negocio, pruebas E2E, completitud, recuperación ante fallos, documentación.

## Estado del repositorio

- Ruta: `C:\Users\Guille\Documentos\Facultad\3er Año\tallerintegracion\ferreteria-pos`
- Vite 8 + React 19 + TS 6 + CSS Modules. Node 24.19, npm 11.17.
- **Compila** (`npm run build` OK), **lint limpio** (`npm run lint`) y corre en `http://localhost:5173/`.
- Sin dependencias agregadas al template: sin router, sin librería de UI, sin tests.
- **Es repositorio git** con remoto `origin` = `https://github.com/telliGS/ferrobot`.
  Rama de trabajo actual: `devstelli`. `main` no se tocó.
- `.gitignore` excluye `node_modules`, `dist`, `.playwright-mcp/`, `.impeccable/`, `.rederive/`
  y archivos `.env`. `README.md` es propio del proyecto (ya no el template de Vite).
- Documentación de apoyo: `docs/decisiones.md`, `docs/seguridad.md` (checklist para la etapa backend),
  `docs/referencias-ia.md` (herramientas de IA evaluadas) y `docs/analisis-rama-fran.md`
  (qué trae la rama de Francisco y, desde el 15/12/2026, anexo con `ferrobot-back` y el dump MySQL).
- Backend y dump **fuera del repo del frontend**: clon temporal de `ferrobot-back` en
  `C:\Users\Guille\AppData\Local\Temp\opencode\ferrobot-back` y dump en
  `C:\Users\Guille\Documentos\Facultad\3er Año\tallerintegracion\ferreteria_pos_init.sql`.

## Cómo entrar a la demo

```powershell
npm install
npm run dev
```

Abrir `http://localhost:5173/`.

| Usuario | Clave | Empleado | Rol | Rutas |
|---|---|---|---|---|
| `admin` | `demo` | Guillermo Telli | Administración | POS, Tablero, Inventario, Reportes, Backups, Empleados y Ayuda |
| `vendedor` | `demo` | Lucía Fernández | Mostrador | POS y Ayuda |
| `pedro` | `demo` | Pedro Gómez | Mostrador (inactivo) | Rechazado: “Ese usuario está dado de baja…” |

- El login se resuelve contra `state.staff`; los accesos rápidos muestran solo empleados activos.
- La sesión se guarda en `sessionStorage` (`ferrobot.session.v1`) y solo se restaura si el empleado sigue activo.
- El **estado del store vive en memoria**: al recargar, el catálogo, las ventas, los movimientos,
  los empleados y las copias vuelven al mock inicial. No hay persistencia real.
- Las credenciales son de demostración y no protegen ningún dato real (D-03).

## Estado de la UI (15/12/2026)

Dirección visual: **Nonio** (metrología de taller). Contrato completo en `DESIGN.md`.

| Pieza | Archivo | Estado |
|---|---|---|
| Tokens y base | `src/styles/tokens.css`, `base.css` | listo |
| Riel + banda de guía | `src/components/AppShell.tsx` | listo; riel por rol, sección EMP/F9 |
| Marca geométrica | `src/components/BrandMark.tsx` | provisional hasta D-09 |
| Arranque (nonio) | `src/components/BootDial.tsx` | listo; invisible si el SO tiene movimiento reducido |
| Login | `src/views/LoginView.tsx` | simulado; resuelve contra `state.staff`, bloquea inactivos |
| Raíz y navegación | `src/app/AppRoot.tsx`, `src/app/chrome.ts` | sesión, rutas, atajos, overlay de Ferrobot y `posReveal` |
| Store compartido | `src/store/` | tipos, reducer, estado inicial (`staff` incluido), selectores y provider |
| POS completo | `src/views/PosView.tsx` | búsqueda, nota persistente, “Mi turno”, cobro y comprobante |
| Mi turno | `src/components/ShiftDialog.tsx`, franja en `PosView` | ventas de hoy del vendedor, totales, desglose y comprobantes |
| Comprobante | `src/components/ReceiptSheet.tsx` | trampa de foco e impresión |
| Tablero | `src/views/DashboardView.tsx` | ADMIN: cifras, arqueo por medio de pago, alertas, últimas ventas, copias, logs, nuevos ingresos, 7 días y salud del inventario |
| Empleados | `src/views/StaffView.tsx` | alta/edición, baja lógica, reactivación y clave `demo` simulada |
| Inventario | `src/views/InventoryView.tsx` | ABM de productos, variantes y proveedores; `initialNewProduct` desde Tablero |
| Reportes | `src/views/ReportsView.tsx` | ventas, stock crítico y rotación; CSV e impresión |
| Backups | `src/views/BackupsView.tsx` | descarga y restauración validada |
| Ayuda | `src/views/HelpView.tsx` | guía, atajos por rol, FAQ y glosario; menciona F9, Empleados, Mi turno y Ferrobot global |
| Datos ficticios | `src/data/catalog.ts`, `history.ts`, `shop.ts` | 12 productos, 46 variantes, 8 ventas, 27 movimientos, 6 proveedores, 5 backups, 3 empleados |
| Actividad | `src/data/activity.ts` | 4 sesiones mock + ventas, movimientos y copias derivados del estado |
| Búsqueda y stock | `src/lib/search.ts` | busca por nombre, código o medida |
| Formato es-AR | `src/lib/format.ts` | moneda, fecha y cantidades |
| Ferrobot: motor | `src/lib/ferrobot.ts` | determinístico, parametrizado por catálogo |
| Ferrobot: conversación | `src/lib/useFerrobot.ts` | turnos, borrador y consulta simulada de 320 ms |
| Ferrobot: panel | `src/components/FerrobotPanel.tsx`, `FerrobotPanel.module.css` | integrado en POS y overlay global (`overlay`, `revealLabel`) |
| CSV | `src/lib/csv.ts` | BOM UTF-8 y separador `;` |
| Backup JSON | `src/lib/backup.ts` | formato versionado, validación y restauración |

Cada producto lleva `brand` (D-29), `description` para el asistente (D-25) y `image` opcional (D-30).
Mientras D-30 no se resuelva, la fila muestra una **estampa de dos letras** de la marca en lugar de foto.

La cantidad de cada línea del ticket es **editable** (`QtyField`): al enfocar se selecciona, escribe
en vivo, recorta al stock y `Escape` revierte. Se conservan `−` / `+`.

La rueda de medidas se probó y se descartó (Guille): no deja ver la escalera completa ni volver a
una medida anterior sin recorrer las intermedias. Queda la **fila que se abre** con la regla completa.

### Store y flujo de venta

- `src/store/` concentra catálogo, ticket, ventas, movimientos, proveedores, backups y sesión.
- El ticket **ya no vive en `PosView`**: sobrevive a la navegación entre módulos.
- Al cobrar: se descuenta stock, se registran movimientos, se emite el comprobante y avanza el
  número de comprobante (mock inicial: próximo 43).
- El precio de la línea se congela al agregarla: un cambio posterior de precio no altera el ticket.
- Ferrobot consulta el **catálogo vivo** del store: después de una venta informa el stock actual.

### Ferrobot

- Abre con `F5` o con el riel **IA**; `Escape` (desde cualquier control) o `F5` cierran y devuelven el
  foco al buscador. Al abrir, el foco cae en el campo de consulta.
- **Dentro del POS** es no modal: desde 1201 px se ancla a la izquierda del ticket (420 px; 380 px
  ≤1266). Entre 901 y 1200 px el POS apila catálogo y nota, y el panel recibe una **columna propia de
  380 px** para no tapar la nota ni el botón de cobrar. A ≤900 px ocupa el ancho del POS.
- **Fuera del POS** (15/12/2026) se abre como panel superpuesto fijo (`overlay`, clase `panelOverlay`):
  `top: var(--guide-h)`, `right: 0`, `width: min(420px, calc(100vw - var(--rail-w)))`, 380 px ≤1266,
  borde izquierdo y sombra. No cambia la ruta actual: `toggleAssistant` solo alterna el panel y `F5`
  fuera de POS hace lo mismo. `navigate` cierra el asistente si cambia la ruta. Solo existe una
  instancia de `#ferrobot` por vez: en POS lo monta `PosView`; en el resto lo monta `AppRoot`.
- Registro `role="log"` sin burbujas ni avatar; cada respuesta se apoya en una tarjeta de variante con
  medida, precio y estado de stock. En POS la tarjeta dice “Ver en el catálogo” y selecciona la
  variante exacta, cierra el panel y enfoca el buscador.
- **Tarjeta fuera del POS**: dice “Ver en el POS”; elegirla llama `revealInPos`, guarda
  `posReveal { productId, variantId, productCode }`, cierra el asistente y navega a POS. `PosView`
  arranca con `query = productCode`, `listFocused = true`, la variante fijada en `variantByProduct` y
  foco en el buscador. Es el **único** salto al POS: consultar no redirige. `navigate` y login/logout
  limpian `posReveal`.
- Motor determinístico local: solo catálogo; no toca el ticket, no muestra costo/margen (D-28) ni
  ventas/reportes (D-04), y no inventa precios ni stock. Alcance y nombre: D-33/D-34.
- Consultas probadas: `clavo 2`, `5/16`, bajo mínimo, sin stock, "agregá", "cobrame", "¿qué falta?",
  "agotado" y fuera de alcance.

### Tablero ADMIN

- Cifras superiores: ventas de hoy, recaudación del mes (comprobantes y ticket promedio),
  inventario valorizado a precio de venta (D-11) y alertas de stock (bajo mínimo / sin stock).
- **Tablero en dos columnas**, cuatro paneles: **Arqueo y medios de pago** (tabla por Efectivo /
  Transferencia / Tarjeta con comprobantes y total, más ventas por vendedor y acceso a Reportes),
  **Alertas de reposición** (producto, código, medida, stock / mínimo, marca y acceso a Inventario),
  **Últimas ventas · trazabilidad** y **Acciones de administración y logs**.
- **Acciones**: **Preguntar a Ferrobot** (abre el overlay sin cambiar de ruta), **Abrir POS**,
  **+ Nuevo producto** (abre Inventario con el diálogo “Alta de producto” mediante
  `initialNewProduct`), **Exportar CSV** del mes, **Crear backup** (descarga el JSON y registra la
  copia) y **Restaurar backup** (abre Backups).
- **Franja de copias**: última copia con fecha, hora y estado, contador (“5 copias”) y estado vacío
  “Todavía no hay ninguna copia registrada.”
- **Logs de actividad**: `src/data/activity.ts` combina 4 sesiones mock con ventas, movimientos y
  copias derivados del estado; hora relativa/corta y etiquetas por tipo (`sesión`, `venta`, `stock`,
  `respaldo`) con tonos.
- **Nuevos ingresos a la base**: movimientos `entrada` o `ajuste` positivo, ordenados por fecha, con
  producto, medida, cantidad, motivo y quién registró.
- Además: gráfico de últimos 7 días y salud de inventario en dos columnas al pie.
- **Alcance (16/12/2026):** el tablero y sus acciones de herramientas (CSV, backups, alta rápida) son
  de prueba; cuando llegue la base de datos real se pueden borrar o reemplazar por los reportes del
  backend.

### Empleados (pantalla de prueba, descartable)

- Ruta `staff` solo para Administración (`F9`, sección EMP del riel). Tabla con avatar, nombre, usuario,
  rol, estado y acciones.
- Convenio del prototipo: usuario único sin espacios; clave inicial siempre `demo`; alta/edición con
  validación de duplicados; **baja lógica** (no borra ventas, movimientos ni comprobantes) y
  reactivación; restablecimiento de clave **simulado**.
- Protecciones: no se puede dar de baja al propio usuario ni cambiar el propio rol.
- Datos mock en `src/data/shop.ts` (`initialStaff`): Guillermo Telli (`admin`, administrador), Lucía
  Fernández (`vendedor`, vendedor), Pedro Gómez (`pedro`, vendedor **inactivo**).
- **Alcance (16/12/2026):** pantalla de prueba para operar la demo. Cuando el grupo entregue la base de
  datos real se borra y se reemplaza por el ABM de usuarios del backend; no condiciona el modelo ni
  los permisos definitivos.
- `[Pendiente grupo]` si el Administrador también vende desde el POS (hoy puede abrir POS con “Abrir POS”).

### Mi turno

- Franja fija bajo la cabecera de la nota de venta (`PosView`, `shiftBar`) con borde izquierdo vivo:
  “MI TURNO · HOY” + `${n} ventas · $ total` o “Sin ventas todavía” + botón “Ver detalle”.
  Se calcula con `salesWithin(state.sales, 1, new Date())` filtrado por el vendedor logueado.
- Al hacer clic abre `ShiftDialog`: ventas de hoy del vendedor (hora, comprobante, forma de pago,
  artículos, total), totales, desglose Efectivo/Transferencia/Tarjeta (incluye ceros) y lista de
  comprobantes; estado vacío “Todavía no hay ventas en tu turno”. Cierra con `Escape`, clic afuera o
  botón; foco atrapado.
- El cierre de turno real (persistencia, arqueo) queda para el backend (`[Pendiente grupo]`).

### Mascota: el bicho de taller

- `src/components/FerroBug.tsx` dibuja a Ferrobot en SVG puro, sin imágenes ni dependencias: cuerpo de
  tuerca, patas de varilla roscada, nivel de burbuja en el pecho, cinta métrica por antena y llave en
  la mano. La primera versión (insecto tipo cucaracha) se descartó por pedido de Guille.
- Vive en el **riel**, entre la navegación y la versión, para estar en toda la app sin tapar catálogo,
  ticket ni cobro. Al hacer clic abre Ferrobot (`F5`); el login usa una instancia decorativa y el panel
  una miniatura en la cabecera.
- `src/lib/bug.ts` es un bus mínimo (`signalBug` / `onBugSignal`): las vistas avisan y el bicho
  reacciona. No mueve controles, no cambia el foco ni dispara acciones.
- Estados: `idle`, `curious`, `happy`, `alert`, `talk`. Vida de reposo: respiración, parpadeo irregular,
  antena y brazos con vaivén, burbuja del nivel que deriva y ojos que siguen el puntero como máximo
  2,2 px. `prefers-reduced-motion` apaga todo.
- Señales conectadas: cambio de ruta (`curious`), búsqueda (`curious`), sin resultados (`alert`),
  agregar variante (`happy` o `alert` si queda poco/sin stock), cobro (`happy`, "¡Cobrado!"), abrir
  Ferrobot (`talk`), guardar producto/proveedor, exportar CSV, backup y errores de archivo.
- Tamaño: 64 px en el riel (54/46 px por altura), 76 px en el login y 44 px en el panel.

### Navegación, roles y atajos

- Navegación por **estado**, sin router (D-05 sigue pendiente). Los permisos se aplican en
  `AppRoot.navigate` (`allowedRoutes`): un enlace interno no puede abrir una ruta que el rol no tiene.
- Administración: `['pos','dashboard','inventory','reports','backups','staff','help']`.
  Mostrador: `['pos','help']`. El administrador conserva POS accesible como “Abrir POS”
  (`[Pendiente grupo]` si corresponde que venda).
- Atajos: `F1` POS, `F2` buscador, `F3` Inventario, `F4` Reportes, `F5` Ferrobot (en POS integrado; en
  el resto overlay sobre la vista actual), `F6` Ayuda, `F7` Tablero, `F8` Backups, `F9` Empleados.
  `Ctrl+Enter` cobra; `Esc` cierra.
- En Ayuda, los atajos de administración se marcan como "solo administración" cuando el usuario
  es vendedor, y el botón "Abrir Inventario" no se muestra.

## Verificación (05/12/2026 y 07/12/2026)

- `npm run build` y `npm run lint` verdes después del fix de `bestVariant` y del ajuste responsive.
- Navegador (1447×904): Tablero con 19 alertas (2 sin stock, 17 bajo mínimo), 8 ventas y consola limpia.
- POS: `clavo 2` selecciona la variante de 2" ($24, 150 unidades); `Enter` agrega; `Ctrl+Enter`
  cobra el comprobante 43 y deja el siguiente en 44; el ticket sobrevive a `F3` → `F1`; el stock
  pasa de 150 a 149 y Ferrobot informa 149.
- Ferrobot: responde la variante exacta con precio, stock y mínimo; "Ver en el catálogo" cierra el
  panel, busca por código y deja la variante seleccionada.
- Inventario: ajuste 149 → 150 con aviso y movimiento; alta "Mazo de goma" (`TEST-900`, 500 g,
  $8.500, stock 6); baja lógica, filtro "Archivados" y reactivación; 6 proveedores.
- Reportes: 9 ventas tras la prueba, total $232.524, 764 artículos; CSV con BOM, `;` y totales
  crudos; hoja imprimible presente.
- Backups: JSON de 31.328 bytes con 13 productos, 47 variantes, 9 ventas, 30 movimientos y próximo
  44; archivo inválido muestra "El archivo no es JSON válido."; restauración confirmada e historial
  de 7 copias.
- Roles: como vendedor solo aparecen POS y Ayuda; los atajos de administración quedan marcados.

### Responsive

Probado con un iframe de ancho controlado (la ventana del navegador está maximizada y `resizeTo`
no cambia el ancho):

| Ancho | Resultado |
|---:|---|
| 1447 | POS en dos columnas (catálogo + ticket); sin desborde |
| 1200 | POS apila catálogo y nota; con Ferrobot abierto, 748 + 380 px |
| 1081–1200 | Fila de una línea; nombres largos en dos líneas con Ferrobot abierto |
| 901–1080 | Con Ferrobot abierto, fila en dos bandas (identidad arriba, datos abajo); sin desborde |
| 900 | POS a ancho completo; fila de una línea |
| 721 | Sin desborde de página; nombres con elipsis |
| ≤720 | Nombres en dos líneas; Ferrobot ocupa el ancho del POS |

- En todas las vistas, `document.documentElement.scrollWidth` coincide con el ancho del viewport.
- La tabla de Inventario usa scroll horizontal interno (`overflow-x: auto`), no desborda la página.
- A 901 px con Ferrobot abierto, la fila pasó de 472 px mínimos a dos bandas para no perder el
  nombre ni el botón AGREGAR.

### Mascota (07/12/2026)

- `npm run build` y `npm run lint` verdes.
- Navegador: el bicho se lee a 64 px en el riel y a 44 px en el panel; login y POS sin desborde.
- Reacciones verificadas: búsqueda, sin resultados, agregar con stock bajo ("Queda poco stock") y
  cobro. El clic en el riel abre Ferrobot y el hover muestra "Ferrobot · F5".
- La primera pasada del SVG se vio oscura porque faltaban los estilos de las capas nuevas; se
  reescribió `FerroBug.module.css` con metal claro, cara de papel y acentos medidos.

### Tablero, Empleados, Mi turno y Ferrobot global (15/12/2026)

- `npm run build` y `npm run lint` verdes tras todos los cambios.
- Tablero ADMIN (navegador admin): flag “Copias de seguridad · rollback” con “Última copia” y “5
  copias”; balance mensual con reparto Efectivo/Transferencia/Tarjeta; logs de actividad con sesiones,
  ventas y respaldo; “Nuevos ingresos a la base” con las 5 entradas de stock; últimas ventas; sin
  desborde horizontal (`overflowX = false`). Nota del balance alineada al cuerpo tras corregir doble
  padding (`.panelNoteInset`).
- “Subir producto” abre Inventario con el diálogo “Alta de producto / Nuevo producto”.
- Ferrobot fuera del POS: “Preguntar a Ferrobot” desde Tablero abre el overlay (420 px, fijo arriba a
  la derecha, `x=1500`, `y=52`) sin cambiar la ruta; enfoca `#ferrobot-input`. Consulta `clavo 2\"`
  responde y muestra tarjeta “Ver en el POS”. Elegirla navega a POS con `FIJ-CLA-001` en el buscador,
  la variante 2\" (150 unidades, $24) seleccionada y foco en `#pos-search`; el overlay queda cerrado.
  `F5` abre/cierra desde Tablero; `Esc` cierra. En POS, `F5` sigue abriendo el panel integrado
  (420 px) y cerrándolo devuelve foco a `#pos-search`. Sin errores de consola.
- Empleados: alta de “Ana Prueba / ana” con aviso de alta y fila en la tabla; usuario duplicado rechazado
  con “Ya existe un empleado con el usuario 'ana'”; baja con diálogo de confirmación y estado
  `inactivo`. Login de `pedro` (inactivo) rechazado con “Ese usuario está dado de baja. Pedí a
  administración que lo reactive.”; la sesión no se guarda. Restablecimiento de clave y reactivación
  verificados (“Clave de Ana Prueba restablecida a 'demo'.” / “Pedro Gómez quedó activo…”);
  autobaja deshabilitada.
- Vendedor Lucía: riel solo POS, AYU e IA; franja “MI TURNO · HOY · 2 ventas · $ 24.040,00 · Ver
  detalle”; diálogo con las 2 ventas de hoy (11:51 Efectivo 250 art. $6.500; 09:21 Tarjeta 4 art.
  $17.540). Tras cobrar Clavo cabeza plana 2\" ×2 ($48), la franja pasa en vivo a “3 ventas ·
  $ 24.088,00” y el diálogo lista el comprobante 0001-00000043.
- Responsive del POS con la franja nueva y del overlay: media queries ya previstas (380 px ≤1266 para
  el overlay; franja con texto que envuelve y botón fijo); sin desborde en 1920×943.

### Tablero ADMIN, nueva composición (16/12/2026)

- `npm run build` y `npm run lint` verdes.
- Composición revisada en 1920×1000, 1440×900, 1100×900 y 700×900: cuatro cifras arriba (2×2 por
  debajo de 1100 y una columna por debajo de 640), tablero de dos columnas que pasa a una; sin
  desborde horizontal (`docW = winW`) ni errores de consola.
- Las seis acciones entran en una fila a 1440: “Preguntar a Ferrobot” abre el overlay sin cambiar de
  título ni de ruta y `Esc` lo cierra; “Abrir POS” navega al mostrador.
- Copias: “Última copia: 15 de dic de 2026 · 21:45 · completa” con contador “5 copias”.
- Al abrir la demo el 16/12 el store en memoria arranca sin ventas del día: “Ventas hoy” muestra
  $ 0,00 y la barra de “hoy” queda vacía; las 8 ventas históricas siguen contando en el mes.

## Decisiones implementadas en el prototipo (sujetas a aprobación)

Ninguna de estas reemplaza al registro `docs/decisiones.md`; son el estado **de la demo**, no una
decisión del grupo.

- **D-03:** login simulado contra `state.staff` (3 empleados demo, uno inactivo); capa de sesión reemplazable.
- **D-04:** propuesta de permisos: Administración ve todo; Mostrador solo POS y Ayuda (y “Mi turno” dentro del POS).
- **D-05:** navegación por estado mientras el router definitivo sigue pendiente.
- **D-06:** CSS Modules + tokens, sin dependencias nuevas.
- **D-10:** proveedores como pestaña dentro de Inventario.
- **D-12:** stock mínimo por variante.
- **D-13:** formas de pago Efectivo, Transferencia y Tarjeta; comprobante interno sin validez fiscal.
- **D-27:** backups y ayuda implementados como prototipo.
- **D-31:** cantidad editable en la línea del ticket.
- **D-33:** Ferrobot solo consulta el catálogo; no modifica la nota de venta.
- **Mascota:** bicho de taller en el riel; reacciona con señales y no modifica la interfaz.
- **Tablero ADMIN (15/12/2026, recompuesto 16/12/2026):** cuatro cifras, tablero de dos columnas
  (arqueo por medio de pago, alertas, últimas ventas y auditoría), franja de copias/rollback, logs de
  actividad y “Nuevos ingresos a la base”; acciones Preguntar a Ferrobot, Abrir POS, Nuevo producto,
  Exportar CSV, Crear backup y Restaurar backup.
- **Empleados (15/12/2026):** prototipo admin-only con baja lógica, reactivación, clave `demo` y
  restablecimiento simulado; alcance real `[Pendiente grupo]`.
- **Mi turno (15/12/2026):** franja visible en la nota de venta y diálogo con ventas de hoy, totales,
  desglose por forma de pago y comprobantes.
- **Ferrobot global (15/12/2026):** overlay en la vista actual sin redirigir; solo la tarjeta “Ver en el
  POS” lleva al POS con la variante revelada.

## Rama `fran`

`docs/analisis-rama-fran.md` resume la rama de Francisco: esquema MySQL, seed masivo, permisos,
prototipo Python y skill del proyecto. **No se mergeó** en `devstelli` ni en `main`.

Hallazgos principales:
- El seed tiene 26 productos y 80 variantes; el frontend, 12 y 46. Solo 4 productos coinciden.
- La variante 75 salta de 60 a 52 (faltan 8 unidades); 67 de 80 variantes con stock no tienen
  movimientos; 10 variantes bajo mínimo no generan alerta y la 26 tiene alerta estando OK.
- El producto 6 mezcla dos palas, un martillo y una maza.
- `ferreteria.db` está versionado y `.agents` incluye correos de docentes en un repo público.
- Los hashes de contraseña son placeholders: el login no funciona tal cual.

Recomendación: integrar en una rama de trabajo, corregir el seed con un script, unificar el catálogo
y recién después abrir un PR a `main` cuando el grupo apruebe.

## Backend `ferrobot-back` y dump MySQL (15/12/2026)

- Repo oficial a futuro: `https://github.com/FranciscoRestano/ferrobot-back`. Clon local en
  `C:\Users\Guille\AppData\Local\Temp\opencode\ferrobot-back` (`main` en `f2ca8ae`).
- Stack: Express + TypeScript + JWT/RBAC, módulos de catálogo, ventas, stock, alertas, reportes,
  auditoría, backups y RAG (Groq/Ollama), con tests.
- **Bloqueante del backend**: en un clon limpio no compila porque `src/routes/index.ts(5,31)` importa
  `../modules/backups` y `.gitignore` línea 10 (`backups/`) ignora `src/modules/backups/`. Fix
  recomendado: cambiar a `/backups/` y `git add -f src/modules/backups` (o quitar el import). Fran dijo
  que no es prioridad.
- Dump `ferreteria_pos_init.sql` (MySQL 9.7.4) en
  `C:\Users\Guille\Documentos\Facultad\3er Año\tallerintegracion\ferreteria_pos_init.sql`: UTF-8
  válido, 12 tablas + vista; usuarios `admin`, `fran`, `guille` activos y `pedro` inactivo. Los bytes
  aparentemente raros en el dump son embeddings `_binary`.
- **Integración congelada** hasta que Fran lo pida (“no lo conectes todavía”, WhatsApp 15/12/2026
  1:00 p. m.): no se tocó Docker, MySQL, login real ni API. Docker Desktop 29.4.3 está detenido, MySQL
  no instalado y Ollama sin confirmar.
- `[Pendiente grupo]` MySQL vs. SQLite, catálogo fuente de verdad (26 productos/80 variantes del dump
  vs. 12/46 del mock), corrección del seed, permisos, credenciales, D-36, D-04/D-05/D-06/D-09…D-13,
  D-16, D-19, D-27, D-33/D-34; si el admin también vende desde POS; si “nuevos ingresos a BD” eran
  altas de productos; margen con costo (D-11/D-28).

## Herramientas de proceso (05/12/2026)

Ninguna de estas herramientas forma parte del entregable ni agrega dependencias al `package.json`:
son skills globales de OpenCode, instaladas fuera del repositorio.

| Herramienta | Estado | Nota |
|---|---|---|
| `ub-mode` (Uncle Bob) | instalada en `C:\Users\Guille\.config\opencode\skills\ub-mode` | TDD, refactor y commits chicos. Sus jueces `crapper`, `dryer` y `mutator` **no** están instalados y el proyecto no tiene test runner (D-16/D-06): hoy se usa como disciplina, no como gate automático |
| `security-audit` (Cloudflare) | instalada en `C:\Users\Guille\.config\opencode\skills\security-audit` | MIT, agent-neutral. Se ejecutará cuando exista backend. Sin sandbox en Windows, limitarse a auditoría de fuente y marcar `needs_validation` |
| `rederive` | evaluada, **no instalada** | Útil para la defensa oral (re-derivar decisiones). Requiere `python3` y bash; la PC tiene Python 3.14 vía `py` y Git Bash, pero no el comando `python3` |
| ECC (72 agentes) y 99 skills | no adoptadas | Demasiado alcance para el proyecto; ver `docs/referencias-ia.md` |

## Referencias visuales (23/11/2026)

| Fuente | Qué sirve para este proyecto | Qué no |
|---|---|---|
| [Hallmark](https://www.usehallmark.com/) | Disciplina de tema (papel, tipografía, paleta, foto) y la regla de **pedir material real, no inventarlo**. El linter en navegador es el mismo hábito que ya usamos. | Sus 50 temas y la generación automática de páginas: acá el diseño es uno y se defiende. |
| [Evil Buttons](https://www.evilbuttons.com/) | Catálogo de micro-interacciones (hold, slide) para estudiar tiempos y estados. | Botones con giro, glitch o "detonar": en un POS que se usa con el cliente adelante, el adorno cuesta ventas. |
| [Componentry](https://componentry.dev/docs) | El **Lens Clock** como referencia de dial con lupa; la idea de anotaciones dibujadas para la ayuda. | WebGL, partículas y carruseles: peso, dependencias y cero valor operativo. |
| [Loading UI](https://www.loading-ui.com/) | Loaders CSS para el asistente de IA y la generación de reportes, cuando existan. | Loaders en el POS: buscar y cobrar son instantáneos; un spinner ahí sería mentira. |
| [Reglas de diseño para apps con IA](https://www.instagram.com/p/DfDJm7qI8XV/) | Jerarquía, responsive, accesibilidad y cuándo un skeleton tiene sentido. | Skeleton con datos locales y la estética genérica de IA (gradientes, burbujas). |

Criterio: se toma lo que ayuda a **vender más rápido y con menos errores**. Todo lo que sea
decoración con movimiento queda fuera del POS; si se usa, va en la ayuda o en el asistente.

## Rutas del prototipo

```
/            login simulado (estado, sin URL)
/dashboard   métricas, balance, logs, backups y alertas [Admin]
/pos         POS + Mi turno [Vendedor/Admin]
/inventory   catálogo y variantes [Admin]
/reports     reportes exportables [Admin]
/backups     copias de seguridad [Admin]
/staff       empleados [Admin]
/help        guía funcional [Vendedor/Admin]
```

La navegación es por estado: las rutas son conceptuales y no cambian la URL. El overlay de Ferrobot
no navega; solo la tarjeta “Ver en el POS” lleva a `/pos`.

## Riesgos abiertos

1. **MySQL `VECTOR`**: la doc oficial ubica el tipo `VECTOR` y las funciones de distancia en **MySQL HeatWave (cloud)**. Choca con "correr local sin internet". Alternativa: embeddings en `BLOB`/`JSON` y similitud calculada en Node.
2. **Embeddings**: Groq no documenta endpoint de embeddings; probablemente los genere Ollama (`nomic-embed-text` u otro). Definir antes de fase 4.
3. **Alcance**: 6 módulos + RAG + reportes + backups en 5 meses con 3 personas. La IA es el mayor riesgo de demo.
4. **Demo local**: Groq depende de internet; el camino de demo debe ser Ollama. Verificar que la PC de demo soporte MySQL + Node + Chrome + Ollama.
5. **MER incompleto**: no incluye usuarios/roles (aunque hay auth por roles), ni movimientos de stock, ni alertas.
6. **Identidad visual definida (Nonio); falta nombre y logo aprobados** por el grupo (D-09).
7. **Sin test runner** (D-16): build y lint no reemplazan pruebas E2E.
8. **Git de la cátedra**: falta pedir acceso; `telliGS/ferrobot` no es el repositorio institucional.

## Decisiones pendientes

> Registro detallado con estado y responsable: `docs/decisiones.md`.

- Nombre y logo del sistema.
- Matriz rol → ruta → acción (y qué ve el Vendedor en el dashboard).
- Empleados: si el ABM de usuarios entra en el alcance real y si el Administrador también vende desde el POS.
- Cierre de turno real (“Mi turno”): persistencia y arqueo en backend.
- Formas de pago y datos del comprobante interno (remito no fiscal).
- Administración de proveedores: ¿módulo propio o pestaña dentro de Inventario?
- Criterio de valorización para "inventario valorado".
- Marca (D-29) e imagen de producto (D-30): no existen en el MER ni en los diagramas.
- Stock mínimo: ¿por variante o por producto?
- Estrategia de estilos (CSS Modules + tokens vs. Tailwind) y de iconos/fuentes (self-hosted por el requisito offline).
- Router definitivo (`react-router-dom` vs. navegación por estado).
- Alcance del asistente (D-33) y nombre "Ferrobot" (D-34).
- Integración de la rama `fran` y del backend `ferrobot-back`: MySQL vs. SQLite, catálogo fuente de
  verdad y corrección del seed; congelada hasta que Fran lo pida.
- Herramientas de IA para el proceso: `ub-mode` y `security-audit` instaladas como skills globales;
  ECC, `rederive` y los repos de 99 skills, no adoptados. Ver `docs/referencias-ia.md`.

## Comandos

```powershell
npm install
npm run dev
npm run build
npm run lint
npm run preview
```

## Fuentes

- `C:\Users\Guille\Documentos\Facultad\3er Año\Informe_ Taller de Integración.pdf`
- `C:\Users\Guille\Documentos\Facultad\3er Año\Dictamen - TI - EXAMEN FINAL.pdf`
- `C:\Users\Guille\Documentos\Facultad\3er Año\TALLER INTEGRACIÓN. Puntos y criterios.pdf`
