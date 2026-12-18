# Ferretería POS — Frontend (`ferrobot`)

SPA web del sistema de gestión de inventario, Punto de Venta (POS) interno y asistente de mostrador (**Ferrobot IA**), construida bajo la dirección visual **Nonio** (`DESIGN.md`) y conectada íntegramente a la API `ferrobot-back` (Node.js + Express + MySQL 9 + Groq/Ollama).

- Materia: **Taller de Integración — Analista en Sistemas (UADER | FCyT)**.
- Requisito de la cátedra: **100% local y sin internet** para la defensa final.
- **Cobros y comprobantes internos:** no utiliza ninguna pasarela/API externa de pagos ni facturación fiscal AFIP; emite comprobantes internos de mostrador (`REM-XXXXXX`).

## Requisitos

- Node.js 20 o superior.
- Backend `ferrobot-back` corriendo en `http://localhost:3000` (configurable mediante `VITE_API_URL`) con MySQL 9 y Ollama local (`qwen2.5:3b` + `nomic-embed-text`).

## Cómo correrlo

```bash
npm install
npm run dev
```

Abrir `http://localhost:5173/`.

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga en caliente |
| `npm run build` | Chequeo de tipos (`tsc -b`) y build de producción en `dist/` |
| `npm run lint` | ESLint estricto sobre todo el proyecto |
| `npm run preview` | Sirve el build de producción |

Sin dependencias de runtime extra (`D-06`): React 19, TypeScript 6 y CSS Modules con fuentes del sistema offline.

## Módulos implementados (control de acceso y separación visual por rol)

- **Acceso y cuenta (`LoginGate`, `AccountModals`)**: autenticación vía cookie `HttpOnly` (`credentials: 'include'`), recuperación por código temporal de un solo uso (30 min), cambio de contraseña propia y bandeja de comunicados internos.
- **Separación visual Admin vs Empleado (`AppShell`)**:
  - **`VENDEDOR` (`MOSTRADOR · EMPLEADO`)**: abre directo el **POS** y solo ve `POS`, `CAJA`, `IA` y `AYU`.
  - **`ADMIN` (`MODO ADMIN`)**: abre directo el **Dashboard de Administración** (`F9`), con marca visual superior, acceso rápido `← Dashboard` / `Ir al POS (F1)` y acceso completo a todos los módulos.
- **`ADM` — Dashboard de Administración con Flags (`ADMIN`)**: estado en vivo de MySQL, IA (Groq/Ollama/Offline) y modo local, 6 KPIs consolidados, alertas prioritarias, **13 tarjetas/flags de acceso a todos los módulos**, tabla en vivo de **últimos logs de ingreso** y **envío rápido de correo/comunicado al personal**.
- **`POS` — Punto de venta (`VENDEDOR` y `ADMIN`)**: búsqueda instantánea, regla de medidas Nonio, cantidades editables, cálculo interno de efectivo (descuento y vuelto), transferencia y tarjeta (1/3/6 cuotas internas), emisión de remito interno imprimible (`ReceiptSheet`) y asistente **Ferrobot** (`F5`).
- **`CAJA` — Ventas y cierre de caja (`VENDEDOR` y `ADMIN`)**: arqueo diario por forma de pago (acotado al usuario para vendedor; global + desglose por vendedor y anulación con reintegro de stock para admin) y reimpresión de remitos.
- **`CAT` — Catálogo (`ADMIN`)**: ABM completo con baja lógica de productos, variantes (con costo y margen internos), categorías, marcas, reglas IA y refresco de caché vectorial.
- **`INV` — Inventario (`ADMIN`)**: movimientos de stock (`INGRESO`, `EGRESO`, `AJUSTE`), alertas de stock mínimo y ABM de proveedores.
- **`REP` — 3 Reportes Oficiales (`ADMIN`)**: exportación en **Excel con logo (`.xls`)** y **CSV** de Ventas por período, Reposición a proveedores e Inventario valorado.
- **`SIS` — Sistema (`ADMIN`)**: Backups de BD + configuración (`.enc` cifrado AES-256-GCM, `.json`, `.sql`) con descarga y restauración transaccional, ABM de usuarios + códigos de recuperación, **Correos y Comunicados** (bandeja interna + `.eml` RFC-5322 offline-safe + SMTP opcional) y **Logs de Ingreso y Auditoría** con filtros por acceso/usuario/fecha y exportación CSV.
- **`AYU` — Manual de Usuario integrado (`VENDEDOR` y `ADMIN`)**: pestañas diferenciadas (**Manual del Administrador**, **Manual del Empleado** y **Atajos, Pagos y Modo Offline**) con impresión / guardado a PDF. También versionados en [docs/MANUAL_USUARIO.md](docs/MANUAL_USUARIO.md), [docs/MANUAL_USUARIO_EMPLEADO.md](docs/MANUAL_USUARIO_EMPLEADO.md) y [docs/MANUAL_USUARIO_ADMIN.md](docs/MANUAL_USUARIO_ADMIN.md).

## Atajos de teclado

- `F1`: ir al Punto de Venta (`POS`).
- `F2`: enfocar el buscador del catálogo.
- `↓ / ↑` y `← / →`: recorrer productos y medidas.
- `Enter`: agregar la variante seleccionada.
- `Ctrl + Enter`: emitir el remito interno.
- `F5` / `Escape`: abrir o cerrar **Ferrobot**.
- `F9`: volver al Dashboard de Administración (solo `ADMIN`).
