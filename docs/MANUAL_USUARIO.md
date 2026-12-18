# Manual de Usuario — Ferretería POS · Ferrobot

> Sistema interno de gestión de inventario, punto de venta (POS) y asistente de mostrador con IA local (**Groq → Ollama `qwen2.5:3b`**).  
> Cátedra: **Taller de Integración — Analista en Sistemas (UADER | FCyT)**.  
> Operación **100% local y sin internet** (sin pasarelas de pago externas ni facturación fiscal AFIP).

## Manuales por Perfil

1. **[Manual del Empleado / Vendedor (Mostrador)](./MANUAL_USUARIO_EMPLEADO.md)**  
   Guía paso a paso para iniciar sesión, operar el POS, usar la escala de medidas, consultar Ferrobot IA, registrar cobros internos y remitos `REM-XXXXXX`, controlar el cierre de caja personal, leer comunicados internos y cambiar la contraseña.
2. **[Manual del Administrador / Dueño](./MANUAL_USUARIO_ADMIN.md)**  
   Guía completa del Centro de Control (Dashboard Admin con 13 tarjetas/flags), gestión de catálogo/variantes/costos, inventario/alertas/proveedores, los 3 reportes oficiales exportables (Excel con logo / CSV), logs de ingreso y auditoría, envío de correos y comunicados offline-safe (`.eml` + bandeja interna + SMTP opcional), usuarios/códigos temporales, backups cifrados con restauración y reglas IA.

> Ambos manuales también están disponibles **integrados dentro de la aplicación** en la sección **`AYU`** del riel izquierdo, con opción **Imprimir / Guardar PDF**.

---

## Diferenciación Visual de Roles en la Interfaz

- **Empleado (`VENDEDOR`)**:
  - Al ingresar abre directamente el **Mostrador (POS)**.
  - La barra superior muestra el indicador **`MOSTRADOR · EMPLEADO`**.
  - El riel izquierdo solo expone: `POS`, `CAJA`, `IA`, `AYU`.
  - No puede ver costos ni proveedores, ni ventas de otros vendedores, ni pantallas administrativas.
- **Administrador (`ADMIN`)**:
  - Al ingresar abre automáticamente el **Dashboard de Administración** (atajo `F9` desde cualquier pantalla).
  - El riel izquierdo y la cabecera llevan marca superior `--live` y el indicador **`MODO ADMIN`**, con acceso rápido **`← Dashboard`** / **`Ir al POS (F1)`**.
  - El riel expone: `ADM`, `POS`, `CAJA`, `CAT`, `INV`, `REP`, `SIS`, `IA`, `AYU`.

---

## Matriz de Permisos (`VENDEDOR` vs `ADMIN`)

| Módulo / Funcionalidad | Empleado (`VENDEDOR`) | Administrador (`ADMIN`) |
|---|---|---|
| Dashboard con flags y KPIs | No | Sí (inicio automático / `F9`) |
| Punto de Venta (POS) y remito `REM` | Sí | Sí (`F1`) |
| Asistente Ferrobot IA (sin costos) | Sí | Sí |
| Caja y cierre diario | Solo sus propias ventas | Global + desglose por vendedor + anulación |
| Catálogo, precios, costos y márgenes | Consulta sin costos ni proveedor | ABM completo + baja lógica |
| Inventario, alertas y proveedores | No | ABM completo + movimientos |
| 3 Reportes oficiales (Excel c/ logo / CSV) | No | Sí |
| Logs de ingreso y auditoría | No | Sí + filtros + alertas 24h + CSV |
| Correos y comunicados al personal | Solo lectura de sus avisos | Envío a todos, vendedores o empleado + `.eml` |
| Usuarios y códigos de recuperación (30 min) | Solo cambio de clave propia | ABM completo + reset + códigos temporales |
| Backups cifrados y restauración | No | Sí (`.enc`, `.json`, `.sql` + restore transaccional) |
| Manual de usuario integrado | Manual del Empleado | Manual Admin + Manual Empleado |

---

## Atajos de Teclado Globales y de Mostrador

| Tecla | Acción |
|---|---|
| `F1` | Ir al Punto de Venta (`POS`) |
| `F2` | Enfocar y seleccionar el buscador del catálogo |
| `↓` / `↑` | Recorrer productos en el listado del POS |
| `←` / `→` | Elegir variante o medida en la escala Nonio |
| `Enter` | Agregar la variante seleccionada a la nota de venta |
| `Ctrl + Enter` | Emitir el remito interno y cobrar la venta actual |
| `F5` | Abrir o cerrar el asistente Ferrobot IA |
| `F9` | Volver al Dashboard de Administración (solo `ADMIN`) |
| `Escape` | Limpiar búsqueda, cerrar Ferrobot o cancelar edición de cantidad |
