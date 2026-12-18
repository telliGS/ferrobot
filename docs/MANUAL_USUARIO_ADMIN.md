# Manual de Usuario — Administrador / Dueño

> Aplicable al rol **`ADMIN`** en **Ferretería POS · Ferrobot**.  
> También accesible dentro del sistema en **`AYU` → Manual del Administrador**.

---

## 1. Ingreso y Panel de Administración (Dashboard Admin)

1. Al iniciar sesión como **`ADMIN`**, el sistema abre automáticamente el **Panel de Administración** (podés volver en cualquier momento con **`F9`** o el botón **`← Dashboard`** desde cualquier otra sección).
2. La interfaz se diferencia claramente del mostrador de empleado mediante el indicador **`MODO ADMIN`**, la franja superior y el ítem **`ADM`** en el riel izquierdo.
3. En la cabecera tenés el **estado en vivo** de forma minimalista (`MySQL OK / Error` e `IA Groq nube / Ollama local / Offline`), el botón **`Manual de usuario`** (también accesible desde `AYU` en el riel) y el botón **`Actualizar`**.
4. Debajo se muestra una franja con **4 indicadores clave**: recaudación de hoy, recaudación del mes, alertas de stock (acceso directo a `INV → Alertas`) y seguridad 24h (acceso directo a `SIS → Logs`). Si hay alertas de seguridad activas, aparece una única línea compacta para revisar logs.
5. Para navegar sin ruido visual, usá la **barra de flags de categoría** (`Todos`, `Operación`, `Catálogo y Stock`, `Reportes y Control`, `Equipo y Sistema`, y `Atención` solo cuando hay excepciones pendientes) y elegí cualquiera de las **tarjetas**.

### Tarjetas por Flag de Categoría (12 Módulos)
| Categoría | Flag | Módulo | Qué permite |
|---|---|---|---|
| Operación | `POS` | Punto de Venta | Operar el mostrador igual que un vendedor (`F1`). |
| Operación | `CAJA` | Caja y Ventas | Arqueo global, desglose por vendedor y anulación con reintegro de stock. |
| Catálogo y Stock | `CAT` | Catálogo y Variantes | ABM con baja lógica de productos, variantes, costos, categorías y marcas. |
| Catálogo y Stock | `INV` | Movimientos de Stock | Registrar `INGRESO`, `EGRESO` y `AJUSTE` de stock. |
| Catálogo y Stock | `ALE` | Alertas de Stock | Revisar y atender variantes bajo mínimo o sin stock. |
| Catálogo y Stock | `PRV` | Proveedores | ABM de proveedores con validación de CUIT y baja lógica. |
| Reportes y Control | `REP` | Reportes Oficiales | Vista previa y descarga en Excel con logo (`.xls`) y CSV. |
| Reportes y Control | `LOG` | Logs y Auditoría | Historial de logins, fallidos, cierres de sesión, 403 RBAC, IP y CSV. |
| Equipo y Sistema | `MAIL` | Correos y Comunicados | Envío a todo el personal, solo vendedores o empleado puntual (`.eml` + bandeja). |
| Equipo y Sistema | `USR` | Usuarios y Claves | Alta/baja de cuentas, cambio de clave y códigos temporales (30 min, 1 uso). |
| Equipo y Sistema | `BCK` | Backups y Restore | Copias `.enc` (AES-256-GCM), `.json`, `.sql` y restauración transaccional. |
| Equipo y Sistema | `IA` | Ferrobot IA y Reglas | Sinónimos, jerga ferretera y refresco de caché vectorial. |

---

## 2. Catálogo, Variantes y Costos (`CAT`)

- **La variante es la unidad de verdad:** precio de venta, **costo interno** (oculto al vendedor y a la IA), SKU, stock actual, stock mínimo y ubicación viven en la variante.
- Usá las pestañas **`Productos`**, **`Categorías`**, **`Marcas`** y **`Reglas IA`**.
- Todas las bajas son **lógicas** (`activo = 0`) para no romper el historial de remitos.
- Al crear o modificar productos/variantes, el backend sincroniza automáticamente los embeddings de Ferrobot en segundo plano.

---

## 3. Inventario, Alertas y Proveedores (`INV`)

- **Movimientos de stock:**
  - `INGRESO`: compras o reposiciones.
  - `EGRESO`: roturas, mermas o devoluciones a proveedor.
  - `AJUSTE`: corrección absoluta según conteo físico (el sistema bloquea stock negativo).
- **Alertas de stock mínimo:** se crean automáticamente al perforar `stock_minimo` en una venta o movimiento; marcalas como **Atendida** luego de reponer.
- **Proveedores:** registrá razón social, CUIT válido (`XX-XXXXXXXX-X` u 11 dígitos), teléfono, email y dirección.

---

## 4. Los 3 Reportes Oficiales Exportables (`REP`)

1. **Ventas por período** (filtros: `Desde`, `Hasta`, `Forma de pago`).
2. **Reposición a proveedores** (filtro: `Proveedor`; muestra sugerido a reponer y costo estimado).
3. **Inventario valorado** (filtro: `Categoría`; muestra valor a costo, venta y margen estimado).

Todos se exportan en:
- **Excel con logo (`.xls`)** con encabezado institucional y tabla de resumen.
- **CSV** limpio y protegido contra Formula Injection.

---

## 5. Logs de Ingreso y Auditoría de Seguridad (`SIS → Logs de Ingreso y Auditoría`)

- Ingresá desde el indicador **`Seguridad 24h`** o la tarjeta **`Logs y Auditoría`** del Dashboard.
- En **`SIS → Logs de Ingreso y Auditoría`** podés:
  - Alternar entre **`Logs de ingreso y sesiones`**, **`Todos los eventos`** y **`Solo denegados`**.
  - Filtrar por **Usuario**, **Resultado** (`OK` / `DENEGADO` / `ERROR`) y rango de fechas (**`Desde` / `Hasta`**).
  - Revisar **Alertas de actividad anómala (24h)** (intentos fallidos reiterados, accesos 403, ajustes manuales y ventas fuera de horario comercial).
  - Exportar exactamente los registros filtrados con **`Exportar CSV`**.

---

## 6. Enviar Correos y Comunicados al Personal (`SIS → Correos y Comunicados`)

Podés enviar avisos por **cualquier cuestión** (horarios, inventario, urgencias, cierres de caja, novedades) ingresando desde la tarjeta **`Correos y Comunicados`** del Dashboard o desde **`SIS → Correos y Comunicados`**:

1. Elegí **Destinatarios**:
   - **Todo el personal** (`GLOBAL`).
   - **Solo vendedores / empleados** (`VENDEDORES`).
   - **Un empleado específico** (`INDIVIDUAL`, mostrando nombre, usuario, **email** y rol).
2. Opcionalmente usá una **Plantilla rápida** (`Horario / Turno`, `Inventario`, `Aviso urgente`, `Cierre de caja`).
3. Completá **Prioridad** (`INFO` / `AVISO` / `URGENTE`), **Asunto**, **Mensaje** y fecha de expiración opcional.
4. Dejá marcado **«Publicar también en la bandeja interna (Avisos)»** para que el empleado lo vea al ingresar al sistema con confirmación de lectura.
5. **Cómo funciona la entrega (100% offline-safe):**
   - Siempre genera y guarda un archivo de correo estándar **RFC-5322 (`.eml`)** en el buzón local del servidor (`outbox/`), descargable desde el historial (**`Descargar .eml`**) y previsualizable con **`Vista previa`**.
   - Si en `ferrobot-back/.env` se configuran variables `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS`, además intenta enviarlo por correo externo.
   - **Si no hay internet o falla SMTP, nunca se bloquea ni tira error:** entrega automáticamente en la bandeja interna y respalda el `.eml` local.

---

## 7. Gestión de Usuarios y Recuperación (`SIS → Usuarios`)

- Creá empleados o administradores, editá sus datos o desactivalos (no se permite desactivar ni quitar `ADMIN` a tu propia cuenta).
- **Código temporal de recuperación (30 min, 1 uso):** si un empleado olvida su clave, tocá **`Código 30 min`**, entregale el código generado y el empleado podrá definir una nueva clave desde el login sin enviarla en texto plano.
- **Reset directo:** también podés asignar una nueva clave manualmente (revoca todas las sesiones previas del usuario).

---

## 8. Backups de BD + Configuración y Restauración (`SIS → Backups`)

1. Generá copias de seguridad desde **`SIS → Backups`**:
   - **`.enc` (recomendado):** respaldo completo de BD + configuración operativa **cifrado AES-256-GCM**.
   - **`.json`:** respaldo estructurado restaurable.
   - **`.sql`:** dump SQL legible.
2. Podés descargar cualquier archivo desde la tabla de respaldos (almacenados fuera de rutas públicas).
3. **Restaurar:** seleccioná **`Restaurar`** en un backup `.enc` o `.json`, escribí exactamente **`RESTAURAR`** y confirmá. La restauración se ejecuta dentro de una transacción InnoDB y refresca automáticamente la caché vectorial de IA.

---

## 9. Checklist Operativo Antes de la Defensa o Turno Crítico

1. Verificar en el Dashboard que **BD MySQL: OK** y **IA: Groq nube / Ollama local**.
2. Confirmar que exista al menos un **backup `.enc` reciente** generado.
3. Revisar **Alertas de stock mínimo** y **Alertas de actividad anómala (24h)**.
4. Comprobar en modo sin internet que el POS sigue cobrando, el correo guarda `.eml` + aviso interno y Ferrobot cae a **Ollama local**.
