# Arquitectura Actual, Código y Diseño para Búsqueda Secuencial

> Mapa vivo del repositorio (`/home/francisco/ferrobot`, rama `fran`) cubriendo el frontend React/Vite, el prototipo offline Python/SQLite/Ollama y las pautas de BD y seguridad para la etapa backend.

---

## 1. Mapa del Frontend (`src/`)

Stack: **Vite 8.3.6 + React 19.3 + TypeScript 6.0 + CSS Modules**. Cero librerías de UI, cero router, cero dependencias de runtime fuera de React. Sin llamadas de red ni fuentes externas.

| Ruta | Qué hace |
|---|---|
| `src/App.tsx` | Monta `<BootDial />` y `<PosView />`. |
| `src/components/AppShell.tsx` | Riel izquierdo fijo (72 px: `POS` listo; `CAT`, `INV`, `REP` marcados como pendientes; botón `IA` / `F5`) + banda guía superior (52 px con reloj y rol actual). |
| `src/components/BootDial.tsx` | Animación de arranque Nonio (620 ms); se omite con `prefers-reduced-motion`. |
| `src/views/PosView.tsx` | POS completo: búsqueda instantánea, lista con fila expandible y regla de medidas (`measure`) o fichas (`option`), carrito con `QtyField` editable en vivo (`Escape` revierte, recorta al stock), formas de pago propuestas (`efectivo`, `transferencia`, `tarjeta`) y cobro (`Ctrl+Enter`). |
| `src/components/ReceiptSheet.tsx` | Comprobante interno no fiscal imprimible (`@media print`), trampa de foco y cierre con `Escape`. |
| `src/components/FerrobotPanel.tsx` | Panel lateral no modal `role="log"` (`aria-live="polite"`). En ≥1201 px vive entre catálogo y ticket; en 901–1200 px toma columna propia de 380 px; en ≤900 px ocupa el ancho del POS. Botón "Ver en el catálogo" abre la variante exacta en el POS. |
| `src/data/catalog.ts` | 12 productos, ~45 variantes mock (`Product` + `Variant` con `label`, `order`, `price`, `stock`, `minStock`, `brand`, `description`, `kind`). |
| `src/data/sale.ts` | Tipos `PaymentMethod`, `SaleLine` (con `unitPrice` congelado), `Sale`. |
| `src/lib/search.ts` | `normalize()`, `searchProducts()` (busca por nombre, marca, código y medida; preselecciona la variante más cercana) y `stockState()` (`out` / `low` / `ok`). |
| `src/lib/ferrobot.ts` | Motor determinístico local actual del frontend: normalización de fracciones (`½`, `5/16`), detección de intenciones fuera de alcance (`OUT_OF_SCOPE`: AFIP/IVA, proveedores, costos/márgenes, ventas/reportes, backups, usuarios), rechazo explícito a modificar/cobrar el ticket, y respuestas ancladas a tarjetas de variantes (`FerrobotReply`). |
| `src/lib/useFerrobot.ts` | Estado de conversación de Ferrobot (`turns`, `draft`, `thinking` de 320 ms, `send`). Punto natural para conectar `fetch('/api/ia/consulta')` cuando exista backend. |
| `src/lib/format.ts` | Formateo `es-AR` (`money`, `count`, `numericDate`, `time`, `receiptNumber`). |
| `src/styles/tokens.css`, `base.css` | Tokens de diseño **Nonio** y estilos base + `@media print`. |

### Atajos de teclado activos en POS
- `↓` / `↑`: recorrer productos (`scrollIntoView({ block: 'nearest' })`).
- `←` / `→`: recorrer variantes/medidas de la fila activa.
- `Enter`: agregar variante seleccionada al ticket.
- `Ctrl+Enter`: cobrar la nota completa.
- `F5`: abrir/cerrar Ferrobot.
- `Escape`: cerrar Ferrobot/comprobante (o revertir cantidad) y devolver el foco al buscador.

---

## 2. Prototipo de IA Local + Búsqueda Secuencial (`init_db.py`, `ferreteria_ai.py`)

Prueba funcional 100% offline con librería estándar de Python + SQLite (`ferreteria.db`, 43 artículos) + Ollama local (`llama3.2:3b`).

### Cómo funciona el pipeline
1. **Tokenización + Sinónimos (`tokenizar`):**
   - Normaliza acentos, minúsculas, conserva números y fracciones (`/`).
   - Elimina `STOPWORDS` coloquiales (*che, coso, cosito, necesito, quiero, rompio, tenes...*).
   - Lematización liviana de plurales (`-es`, `-s`).
   - Expande `SINONIMOS` de mostrador (`moladora` -> `amoladora`, `palo`/`mango` -> `cabo`, `fierro` -> `hierro`/`metal`, `gotera`/`pierde` -> `cuerito`/`canilla`/`teflon`/`sellador`, `enchufe` -> `tomacorriente`, `foco` -> `lampara`/`led`, `broca` -> `mecha`, `sierrita` -> `sierra`, `pegar` -> `pegamento`/`adhesivo`, `agujero` -> `enduido`/`tarugo`/`mecha`).
2. **Búsqueda secuencial ponderada (`busqueda_secuencial`, ~2 ms):**
   - Recorre registros y puntúa cada token:
     - Palabra exacta en `nombre`: `+6` (substring `+3`)
     - Palabra exacta en `tags`: `+5` (substring `+2`)
     - Match en `categoria`: `+2`
     - Match en `descripcion`: `+1`
   - Ordena por `(-puntaje, stock == 0, sku)`, filtra por `>= 50%` del puntaje máximo y devuelve top `limite=4`.
3. **Guardrails determinísticos (0 ms, 0% alucinación):**
   - `0 hits` -> `"No tenemos disponible un producto para esa consulta."` (no llama al LLM).
   - Todos los hits con `stock == 0` -> `"Justo ahora no tenemos stock de: ..."` (no llama al LLM).
4. **Clasificación estricta con Ollama (`seleccionar_skus_con_ia`):**
   - Endpoint: `POST http://127.0.0.1:11434/api/chat`, `model: "llama3.2:3b"`, `temperature: 0.0`, `num_ctx: 512`, `num_predict: 22`, `stop: ["\n"]`, `keep_alive: "30m"`.
   - Prompt estricto: decide si lo pedido existe realmente en los candidatos (evita falsos positivos como pedir *"amoladora Bosch"* cuando solo hay discos de corte). Responde únicamente `NO` o `SI: SKU1, SKU2`.
   - El código cruza los SKUs devueltos contra los registros reales y arma la respuesta (`formatear_respuesta_bot`) con precio, stock y ubicación reales.

---

## 3. Diseño Objetivo de la Base de Datos (Unificando Informe + Búsqueda Secuencial + Roles)

Para pasar del prototipo plano de `init_db.py` al esquema real del proyecto (MySQL InnoDB, testeable también en SQLite):

### Tablas núcleo
1. **`usuarios`**: `id`, `nombre`, `username`/`email` (único), `password_hash` (bcrypt/argon2), `rol` (`ENUM('ADMIN','VENDEDOR')`), `activo`, `creado_en`.
2. **`categorias`**: `id`, `nombre`, `activo`.
3. **`marcas`**: `id`, `nombre`, `activo` (`D-29`).
4. **`proveedores`**: `id`, `razon_social`, `cuit`, `telefono`, `email`, `activo`.
5. **`productos`**: `id`, `codigo_base`, `nombre`, `categoria_id` (FK), `marca_id` (FK), `proveedor_id` (FK), `tipo_variante` (`'measure'` | `'option'`), `descripcion` (`NULL`, opcional para no obligar a tipear), `descripcion_ia` (autogenerada en segundo plano por `OrquestadorIA.enriquecerProducto`, `D-25`), `tags` (autogenerables por IA o editables), `imagen` (ruta local opcional, `D-30`), `activo`.
6. **`variantes`** *(o `producto_variante` según nomenclatura del grupo)*: `id`, `producto_id` (FK), `sku` (único), `atributo` (ej. `2"`, `8 × 1"`), `orden` (numérico para la regla Nonio), `precio_venta`, `costo` (solo `ADMIN`), `stock_actual`, `stock_minimo`, `ubicacion` (pasillo/estante), `tags_extra`, `activo`.
7. **`ventas`**: `id`, `numero_remito`, `fecha`, `usuario_id` (FK), `forma_pago`, `total`, `estado`.
8. **`detalle_venta`**: `id`, `venta_id` (FK), `variante_id` (FK), `cantidad`, `precio_unitario` (congelado al vender, `D-20`), `subtotal`.
9. **`movimientos_stock`**: `id`, `variante_id` (FK), `usuario_id` (FK), `tipo` (`INGRESO` | `EGRESO` | `AJUSTE`), `cantidad`, `motivo`, `venta_id` (FK nullable), `fecha`.
10. **`alertas_stock`**: `id`, `variante_id` (FK), `estado` (`PENDIENTE` | `ATENDIDA`), `fecha_creacion`, `fecha_resolucion`.
11. **`reglas_de_negocio`** (o **`sinonimos_busqueda`**): `id`, `termino`, `equivalentes` (o `correccion`), `activa` (`D-24`).

### Clave para que la búsqueda secuencial vuele sobre el modelo normalizado
Crear una vista SQL **`v_catalogo_busqueda`** que una `variantes` + `productos` + `categorias` + `marcas` (filtrando `activo = 1`), exponiendo en una fila por variante:
`variante_id`, `producto_id`, `sku`, `nombre_producto`, `atributo`, `marca`, `categoria`, `precio_venta`, `stock_actual`, `stock_minimo`, `ubicacion`, `tags` (`CONCAT_WS(' ', p.tags, v.tags_extra)`), `descripcion`.

Beneficios:
- Cumple 3FN y el DER/Diagrama de Clases de la cátedra.
- Permite correr exactamente el mismo algoritmo de `busqueda_secuencial` + clasificación de SKUs con Ollama/Groq, pero **resolviendo variantes concretas** (medida, precio y stock exactos) y devolviendo `{ productId, variantId }` directo para las tarjetas de `FerrobotPanel.tsx`.
- Escala a miles de variantes sin necesidad de MySQL HeatWave (`D-14`).

---

## 4. Reglas de Seguridad Obligatorias en Etapa Backend (`docs/seguridad.md`)

- Contraseñas con `bcrypt` o `argon2`; sesión `HttpOnly` + `SameSite=Lax/Strict`; mensajes de login genéricos.
- Autorización por rol **en middleware de servidor** (el `VENDEDOR` nunca recibe `costo`, margen, reportes, backups ni rutas de administración).
- Consultas SQL 100% parametrizadas (`?` en `mysql2`); la IA jamás genera ni ejecuta SQL.
- Recalcular precios y validar stock en servidor dentro de una transacción ACID (`venta` + `detalle_venta` + descuento de `variantes.stock_actual` + `movimientos_stock` + evaluación de `alertas_stock`).
- Secretos (Groq API key, credenciales MySQL) solo en `.env` del servidor (nunca en variables `VITE_*` ni en Git).
- Rate limit en `/api/auth/login` y `/api/ia/consulta`.
