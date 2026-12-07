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

| Usuario | Clave | Rol | Qué ve |
|---|---|---|---|
| `admin` | `demo` | Administración | POS, Tablero, Inventario, Reportes, Backups y Ayuda |
| `vendedor` | `demo` | Mostrador | POS y Ayuda |

La sesión se guarda en `sessionStorage`; recargar no la pierde. El catálogo, las
ventas y los movimientos vuelven al mock inicial en cada recarga.

## Qué se puede probar

- **POS:** buscar por nombre, código o medida (`clavo 2`, `5/16`), elegir una
  variante, agregarla a la nota, ajustar cantidades con el teclado y cobrar.
- **Ticket persistente:** la nota sobrevive a la navegación entre módulos; el
  precio se congela al agregar la línea.
- **Ferrobot:** abrir con el riel `IA`, el bicho del riel o `F5`; preguntar por
  precio, stock, mínimo o medidas; "Ver en el catálogo" deja la variante
  seleccionada. El bicho reacciona a la búsqueda, al stock y al cobro.
- **Tablero:** métricas del día, ventas de los últimos 7 días, alertas de stock
  y últimas ventas.
- **Inventario:** alta, edición y baja lógica de productos y variantes; ajustes
  de stock con movimiento trazable; ABM de proveedores.
- **Reportes:** ventas, stock crítico y rotación; exportación CSV (BOM UTF-8,
  separador `;`) y hoja imprimible.
- **Backups:** descarga de un JSON versionado y restauración con validación y
  confirmación.
- **Ayuda:** primeros pasos, atajos por rol, alcance real de la demo y glosario.

Atajos: `F1` POS, `F2` buscador, `F3` Inventario, `F4` Reportes, `F5` Ferrobot,
`F6` Ayuda, `F7` Tablero, `F8` Backups. `Ctrl+Enter` cobra; `Esc` cierra.

## Estructura

```
src/
  app/          sesión, rutas por estado y atajos (AppRoot, chrome)
  components/   AppShell, BrandMark, FerroBug, FerrobotPanel, ReceiptSheet, BootDial
  store/        tipos, reducer, estado inicial, selectores y provider
  views/        Login, POS, Tablero, Inventario, Reportes, Backups, Ayuda
  lib/          búsqueda, formato es-AR, Ferrobot, señales del bicho, CSV y backup JSON
  data/         catálogo, historial de ventas, proveedores y usuarios mock
  styles/       tokens, base y estilos compartidos de página
docs/
  decisiones.md         registro D-01…
  analisis-rama-fran.md análisis de la rama de Francisco y plan de integración
  seguridad.md          checklist para la etapa backend
  referencias-ia.md     herramientas de IA evaluadas (no adoptadas)
```

## Documentación

- `DESIGN.md` — contrato visual y de interacción.
- `PRODUCT.md` — usuarios, alcance y reglas del producto.
- `CONTEXT.md` — estado, pruebas y pendientes para retomar el proyecto.
- `docs/decisiones.md` — decisiones abiertas y cerradas.
- `docs/analisis-rama-fran.md` — qué trae `fran`, qué corregir y qué decidir.

## Estado y pendientes

- Prototipo de frontend completo con datos mock; build y lint limpios.
- `[Pendiente grupo]` backend, MySQL, autenticación real y RAG.
- `[Pendiente grupo]` integración de la rama `fran`: catálogo, seed y
  persistencia (MySQL vs. SQLite).
- `[Pendiente grupo]` alcance del asistente (D-33) y nombre definitivo (D-34).
- `[Pendiente grupo]` test runner del frontend (D-16): hoy no hay tests.
- `[Pendiente grupo]` acceso al Git de la cátedra; el remoto actual es
  `telliGS/ferrobot`.

## Ramas

- `main` — línea principal.
- `devstelli` — rama personal de Guillermo Telli.
