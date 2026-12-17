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

## Módulos implementados (control de acceso por rol)

- **Acceso y cuenta (`LoginGate`, `AccountModals`)**: autenticación vía cookie `HttpOnly` (`credentials: 'include'`), recuperación por código temporal de un solo uso (30 min), cambio de contraseña propia y bandeja de comunicados internos.
- **`POS` — Punto de venta (`VENDEDOR` y `ADMIN`)**: búsqueda instantánea, regla de medidas Nonio, cantidades editables, cálculo interno de efectivo (descuento y vuelto), transferencia y tarjeta (1/3/6 cuotas internas), emisión de remito interno imprimible (`ReceiptSheet`) y asistente **Ferrobot** (`F5`).
- **`CAJA` — Ventas y cierre de caja (`VENDEDOR` y `ADMIN`)**: arqueo diario por forma de pago (acotado al usuario para vendedor; global + desglose por vendedor y anulación con reintegro de stock para admin) y reimpresión de remitos.
- **`CAT` — Catálogo (`ADMIN`)**: ABM completo con baja lógica de productos, variantes (con costo y margen internos), categorías, marcas, reglas IA y refresco de caché vectorial.
- **`INV` — Inventario (`ADMIN`)**: movimientos de stock (`INGRESO`, `EGRESO`, `AJUSTE`), alertas de stock mínimo y ABM de proveedores.
- **`REP` — Dashboard y 3 Reportes Oficiales (`ADMIN`)**: KPIs consolidados y exportación en **Excel con logo (`.xls`)** y **CSV** de Ventas por período, Reposición a proveedores e Inventario valorado.
- **`SIS` — Sistema (`ADMIN`)**: Backups de BD + configuración (`.enc` cifrado AES-256-GCM, `.json`, `.sql`) con descarga y restauración transaccional, ABM de usuarios + generador de códigos de recuperación, envío de comunicados y auditoría con alertas de actividad anómala.
- **`AYU` — Ayuda funcional (`VENDEDOR` y `ADMIN`)**: guía operativa, atajos de teclado y reglas del sistema consumidas desde `GET /api/ayuda`.

## Atajos de teclado

- `F1`: volver al Punto de Venta (`POS`).
- `F2`: enfocar el buscador del catálogo.
- `↓ / ↑` y `← / →`: recorrer productos y medidas.
- `Enter`: agregar la variante seleccionada.
- `Ctrl + Enter`: emitir el remito interno.
- `F5` / `Escape`: abrir o cerrar **Ferrobot**.
