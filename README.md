# Ferretería POS — prototipo de interfaz

Punto de venta para una ferretería de barrio, con un asistente de mostrador
(**Ferrobot**) que responde sobre el catálogo local. Este repositorio contiene
**solo el frontend**: no hay backend, base de datos ni autenticación real
todavía. Todo el estado vive en memoria y los datos son ficticios.

- Materia: Taller de Integración — Analista en Sistemas (UADER).
- Etapa: prototipo de interfaz e identidad visual.
- Requisito de la cátedra: la demo debe funcionar **local y sin internet**.

## Requisitos

- Node.js 20 o superior (probado con Node 24.19).
- npm 10 o superior (probado con npm 11.17).

## Cómo correrlo

```bash
npm install
npm run dev
```

Abrir `http://localhost:5173/`.

| Comando | Qué hace |
|---|---|
| `npm run dev` | servidor de desarrollo con recarga en caliente |
| `npm run build` | chequeo de tipos y build de producción en `dist/` |
| `npm run lint` | ESLint sobre todo el proyecto |
| `npm run preview` | sirve el build de producción |

No se agregaron dependencias al template de Vite: React 19, TypeScript y CSS
Modules. Las fuentes son del sistema, así que no hay pedidos externos.

## Acceso a la demo

| Usuario | Clave | Empleado | Rol | Qué ve |
|---|---|---|---|---|
| `admin` | `demo` | Guillermo Telli | Administración | POS, Tablero, Inventario, Reportes, Backups, Empleados y Ayuda |
| `vendedor` | `demo` | Lucía Fernández | Mostrador | POS y Ayuda |
| `pedro` | `demo` | Pedro Gómez | Mostrador (inactivo) | Rechazado por estar dado de baja |

La sesión se guarda en `sessionStorage` y solo se restaura si el empleado sigue activo. El catálogo,
las ventas, los empleados y los movimientos vuelven al mock inicial en cada recarga.

## Qué se puede probar

- **POS:** buscar por nombre, código o medida (`clavo 2`, `5/16`), elegir una
  variante, agregarla a la nota, ajustar cantidades con el teclado y cobrar. La
  franja “Mi turno” muestra las ventas de hoy del vendedor y abre el detalle con
  totales, desglose por forma de pago y comprobantes.
- **Ticket persistente:** la nota sobrevive a la navegación entre módulos; el
  precio se congela al agregar la línea.
- **Ferrobot:** abrir con el riel `IA`, el bicho del riel o `F5`; preguntar por
  precio, stock, mínimo o medidas. Fuera del POS se abre superpuesto sobre la
  vista actual sin cambiar de ruta; elegir una tarjeta “Ver en el POS” lleva al
  POS con la variante señalada. El bicho reacciona a la búsqueda, al stock y al
  cobro.
- **Tablero ADMIN:** cuatro cifras (ventas de hoy, recaudación del mes,
  inventario valorado y alertas), tablero en dos columnas con arqueo por medio de
  pago, alertas de reposición, últimas ventas y auditoría, más copias de
  seguridad/rollback, nuevos ingresos, últimos 7 días y salud del inventario.
  Acciones “Preguntar a Ferrobot”, “Abrir POS”, “Nuevo producto”, “Exportar CSV”,
  “Crear backup” y “Restaurar backup”.
- **Inventario:** alta, edición y baja lógica de productos y variantes; ajustes
  de stock con movimiento trazable; ABM de proveedores.
- **Empleados:** alta, edición, baja lógica, reactivación y restablecimiento
  simulado de clave; no permite autobaja ni autocambio de rol.
- **Pantallas de prueba:** el Tablero ADMIN y Empleados son de la demo. Cuando
  el grupo entregue la base de datos real se pueden borrar y reemplazar por los
  módulos del backend.
- **Reportes:** ventas, stock crítico y rotación; exportación CSV (BOM UTF-8,
  separador `;`) y hoja imprimible.
- **Backups:** descarga de un JSON versionado y restauración con validación y
  confirmación.
- **Ayuda:** primeros pasos, atajos por rol, alcance real de la demo y glosario.

Atajos: `F1` POS, `F2` buscador, `F3` Inventario, `F4` Reportes, `F5` Ferrobot,
`F6` Ayuda, `F7` Tablero, `F8` Backups, `F9` Empleados. `Ctrl+Enter` cobra;
`Esc` cierra.

## Estructura

```
src/
  app/          sesión, rutas por estado, atajos y overlay de Ferrobot (AppRoot, chrome)
  components/   AppShell, BrandMark, FerroBug, FerrobotPanel, ReceiptSheet, ShiftDialog, BootDial
  store/        tipos, reducer, estado inicial, selectores y provider
  views/        Login, POS, Tablero, Inventario, Reportes, Backups, Empleados, Ayuda
  lib/          búsqueda, formato es-AR, Ferrobot, señales del bicho, CSV y backup JSON
  data/         catálogo, historial de ventas, proveedores, usuarios y actividad mock
  styles/       tokens, base y estilos compartidos de página
docs/
  decisiones.md         registro D-01…
  analisis-rama-fran.md análisis de la rama de Francisco, backend ferrobot-back y dump MySQL
  seguridad.md          checklist para la etapa backend
  referencias-ia.md     herramientas de IA evaluadas (no adoptadas)
```

## Documentación

- `DESIGN.md` — contrato visual y de interacción.
- `PRODUCT.md` — usuarios, alcance y reglas del producto.
- `CONTEXT.md` — estado, pruebas y pendientes para retomar el proyecto.
- `docs/decisiones.md` — decisiones abiertas y cerradas.
- `docs/analisis-rama-fran.md` — qué trae `fran`, qué corregir, qué decidir y anexo del backend
  `ferrobot-back` + dump MySQL.

## Estado y pendientes

- Prototipo de frontend completo con datos mock (incluye Tablero ADMIN, Empleados, Mi turno y
  Ferrobot global); build y lint limpios.
- `[Pendiente grupo]` backend, MySQL, autenticación real y RAG; `ferrobot-back` y el dump existen
  pero están congelados hasta que Fran lo pida.
- `[Pendiente grupo]` integración de la rama `fran`: catálogo, seed y
  persistencia (MySQL vs. SQLite).
- `[Pendiente grupo]` alcance del asistente (D-33) y nombre definitivo (D-34).
- `[Pendiente grupo]` test runner del frontend (D-16): hoy no hay tests.
- `[Pendiente grupo]` acceso al Git de la cátedra; el remoto actual es
  `telliGS/ferrobot`.

## Ramas

- `main` — línea principal.
- `devstelli` — rama personal de Guillermo Telli.
