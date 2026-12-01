# Informe Académico y Diagramas — Taller de Integración (UADER)

> Resumen técnico fiel de `Informe_ Taller de Integración.docx` y transcripción textual completa de sus 6 diagramas (Casos de Uso, Clases, Secuencia, MER, DER y Gantt), incluyendo las brechas detectadas frente a la implementación real.

---

## 1. Caso de Negocio y Problemas del Sector

Sistema web de gestión de inventario y punto de venta (POS) para ferretería, con asistente virtual conversacional y operativo basado en IA.

Problemas operativos que resuelve (§2.2):
1. **Manejo complejo de variantes:** un mismo artículo (tornillos, mechas, clavos) varía en medida, material o diámetro; el control manual en planillas falla.
2. **Descontrol de stock mínimo:** reposición a proveedores por revisión visual manual.
3. **Cortes de caja y trazabilidad difusos:** desfases entre inventario físico y digital.
4. **Búsqueda lenta en mostrador:** demoras consultando precios, existencias o equivalencias frente al cliente.

---

## 2. Requerimientos del Informe (§2.3)

### Funcionales (8)
1. **Gestión de Catálogo:** alta, baja lógica, modificación y consulta de productos, categorías y variantes (medidas, materiales, presentaciones).
2. **Control de Inventario y Movimientos:** ingresos por compras a proveedores, egresos por ventas y ajustes manuales, con validación contra existencias negativas.
3. **Punto de Venta (POS Interno):** notas de venta, comprobantes internos de mostrador (remitos no fiscales), subtotales, formas de pago e impacto inmediato en stock por variante.
4. **Asistente de IA:** consultas en lenguaje natural sobre stock disponible, precios, productos similares y métricas comerciales.
5. **Alertas Automatizadas:** avisos al perforar el stock mínimo configurable de una variante.
6. **Módulo de Reportes:** 3 reportes exportables a Excel/CSV con formato limpio y logo institucional:
   - Ventas por período
   - Reposición a proveedores
   - Inventario valorado
7. **Módulo de Backups:** copias de seguridad de la base de datos y de la configuración del sistema.
8. **Ayuda y Documentación:** guía funcional integrada dentro de la aplicación.

### No Funcionales y Requisitos de Cátedra
- **Frontend:** Vite + React + TypeScript, SPA responsive.
- **Backend:** Node.js + Express + TypeScript estricto, API RESTful, arquitectura limpia por capas.
- **BD:** MySQL InnoDB (ACID, FK, row-level locking). El informe menciona tipo `VECTOR` y `VECTOR_DISTANCE` (riesgo `D-14`: MySQL Community local vs HeatWave cloud).
- **IA:** Groq (nube) + fallback HTTP local a Ollama (patrón Strategy).
- **Seguridad:** autenticación basada en roles (`Administrador/Dueño` y `Vendedor`).
- **Resiliencia:** el POS y el stock deben seguir funcionando si la API de IA cae.
- **Evaluación final (cátedra):** software al 95–100%, corriendo **local en la PC de un integrante sin depender de internet**, datos de prueba masivos y creíbles, pruebas E2E, recuperación ante fallos y código en Git.

---

## 3. Transcripción de los 6 Diagramas del Informe

### 3.1 Diagrama de Casos de Uso (§4.1)
Actores: **Vendedor**, **Administrador / Dueño**, y `<<Sistema Externo>>` **Servicio IA Híbrido (Groq / Ollama)**.

- **CU-01: Registrar Venta en Mostrador (POS)** — Actores: Vendedor, Administrador/Dueño.
  - `<<include>>` Buscar Producto / Stock.
  - `<<extend>>` Disparar Alerta Stock Crítico.
- **Consultar Existencias y Precios** — Actor: Vendedor.
- **Gestionar Proveedores y Compras** — Actor: Administrador/Dueño.
- **CU-02: Consulta Inteligente de Catálogo** — Actores: Vendedor, Administrador/Dueño.
  - `<<include>>` Procesar Inferencia RAG (MySQL VECTOR) <-> conectado a `Servicio IA Híbrido (Groq / Ollama)`.
- **CU-03: Gestión de Reportes y Alertas** — Actor: Administrador/Dueño.
  - `<<include>>` Generar Reportes.
- **CU-04: Gestionar Catálogo e Inventario** — Actor: Administrador/Dueño.

### 3.2 Diagrama de Clases (§4.2)
- `abstract Usuario`: `id: Int`, `nombre: String`, `email: String`, `rol: String` | `+login(): Boolean`
  - Subclase `Administrador`: `+gestionarUsuarios()`, `+configurarSistema()`
  - Subclase `Vendedor`: `+operarPOS()`, `+consultarIA()` — `1` registra `0..*` `Venta`
- `Venta`: `id: Int`, `fecha: DateTime`, `total: Float` | `+calcularTotal()`, `+confirmarTransaccion()`
  - Composición `1` contiene `1..*` `DetalleVenta`: `cantidad: Int`, `subtotal: Float`
  - `DetalleVenta` (`0..*`) sobre (`1`) `Variante`
- `Categoria`: `id: Int`, `nombre: String` (`1` — `0..*` `Producto`)
- `Proveedor`: `id: Int`, `razonSocial: String`, `cuit: String` | `+generarOrdenReposicion()` (`1` — `0..*` `Producto`)
- `Producto`: `id: Int`, `codigoUnico: String`, `nombre: String`, `descripcionEnriquecidaIA: String` | `+solicitarDescripcionIA()`
  - Composición `1` posee `1..*` `Variante`
  - Dependencia hacia `OrquestadorIA` (`solicita descripcion`)
- `Variante`: `id: Int`, `atributo: String <<ej: 1 pulgada, T2>>`, `precio: Float`, `stockActual: Int`, `stockMinimo: Int` | `+descontarStock(cantidad: Int)`, `+evaluarStockCritico(): Boolean`
  - `1` dispara `0..*` `AlertaStock`: `id: Int`, `fechaCreacion: Date`, `estado: String` | `+notificarAdministrador()`
- `BaseConocimientoVectorial`: `idVector: Int`, `variante_id: Int`, `embedding: Vector`, `textoContexto: String` | `+buscarSimilitud(queryVector: Vector): List<Variante>`, `+vectorizarTexto(texto: String): Vector` (`1` representa `1` `Variante`)
- `OrquestadorIA`: `+procesarConsultaCliente(texto: String): String`, `+enriquecerProducto(prod: Producto)`
  - Consulta `BaseConocimientoVectorial`
  - Agregación (`usa (Fallback)`) hacia `<<interface>> ServicioIA`: `+generarRespuestaComercial(prompt: String): String`, `+generarDescripcionTecnica(datosBase: String): String`
    - Implementa `GroqNubeStrategy` (`apiKey: String`, `timeoutMs: Int`)
    - Implementa `OllamaLocalStrategy` (`localhostUrl: String`, `modelo: String`)

### 3.3 Diagrama de Secuencia — Consulta IA (§4.3)
1. Vendedor ingresa consulta en Frontend (React).
2. Frontend -> `POST /api/ia/consulta { prompt }` al Backend API (Node/TS).
3. Backend genera embedding (o tokens en búsqueda secuencial) de la consulta.
4. Backend consulta a MySQL los top 5 ítems relevantes con stock real.
5. Backend consulta `SELECT correccion FROM reglas_de_negocio WHERE activa = true` (reglas y jerga ferretera).
6. Backend ensambla System Prompt (rol de experto + contexto de stock real + reglas de negocio).
7. `alt`:
   - **[Conexión a Internet Disponible]**: `POST /chat/completions` a API Groq (milisegundos).
   - **[Falla de Red / Timeout]**: `POST /api/generate` (o `/api/chat`) a Ollama Local (segundos).
8. Backend responde `200 OK { respuesta, productosContexto }`.
9. Frontend muestra respuesta comercial y tarjetas con stock real.

### 3.4 MER Conceptual (§6.2 / Captura 21-24-51)
- `USUARIO` (`id_usuario` PK, `rol`) — `(1,1)` registra `(1,n)` — `VENTA` (`id_venta` PK, `total`)
- `VENTA` — `(1,n)` incluye (`subtotal`, `cantidad`) `(1,n)` — `VARIANTE` (`id_variante` PK, `nombre`, `stock_actual`)
- `PROVEEDOR` (`id_proveedor` PK, `nombre`) — `(1,1)` provee `(1,n)` — `PRODUCTO` (`id_producto` PK, `nombre`)
- `PRODUCTO` — `(1,1)` posee `(1,n)` — `VARIANTE`
- `PRODUCTO` — `(1,n)` pertenece `(1,1)` — `CATEGORIA` (`id_categoria` PK)
- `PRODUCTO` — `(1,1)` vectoriza `(1,1)` — `BASE_CONOCIMIENTO` (`id_vector` PK, `embedding`)

### 3.5 Modelo Relacional / DER (§4.4 / Captura 21-25-14)
Tablas actuales del diagrama (versión inicial a refinar):
- `Usuario` (`id_usuario` PK, `nombre`, `rol`)
- `Venta` (`id_venta` PK, `total`, `id_vendedor` FK)
- `Resumen` (`id_resumen` PK, `cantidad`, `subtotal`, `id_venta` FK, `id_producto_variante` FK) *(nota: el diagrama dibujó `1..1` entre Venta y Resumen y `1..n` hacia Producto_Variante; en la BD real debe ser `Venta 1..n Detalle_Venta n..1 Producto_Variante`)*
- `Proveedor` (`id_proveedor` PK, `nombre`)
- `Categoría` (`id_categoria` PK, `nombre`)
- `Producto` (`id_producto` PK, `nombre`, `id_proveedor` FK, `id_categoria` FK)
- `Variante` (`id_variante` PK, `nombre`)
- `Producto_Variante` (`id_producto_variante` PK, `stock_actual`, `id_producto` FK, `id_variante` FK)
- `Base_Conocimiento` (`id_vector` PK, `embedding`, `id_producto` FK)

### 3.6 Plan de 5 Fases (Gantt — §9)
- **Fase 1 (Mes 1):** Relevamiento, arquitectura, MER/DDL MySQL, setup entorno (Valentino).
- **Fase 2 (Mes 2):** Backend base, CRUD catálogo/inventario, movimientos de stock, alertas (Valentino + Guillermo).
- **Fase 3 (Mes 3):** Frontend web y módulo POS mostrador (Francisco + Guillermo).
- **Fase 4 (Mes 4):** Asistente Virtual IA, búsqueda/vectores, reglas, chat frontend (Valentino + Francisco).
- **Fase 5 (Mes 5):** Reportes Excel/CSV, backups, QA/resiliencia, ayuda e informe final (Guillermo + equipo).

---

## 4. Discrepancias del MER/DER que Deben Corregirse al Crear la BD Real

Documentadas en `docs/decisiones.md` y confirmadas al revisar las capturas:
- **`D-20`:** `DetalleVenta` / `Resumen` no guarda `precio_unitario` — agregarlo para congelar el precio histórico de cada venta.
- **`D-21`:** Al MER/DER le faltan `precio_venta`, `costo`, `stock_minimo`, `sku`/`codigo`, `fecha`, `forma_pago`, `email`/`username`, `password_hash`, `activo` (baja lógica) y cardinalidad corregida `Venta 1 — 1..* DetalleVenta`.
- **`D-22`:** `BASE_CONOCIMIENTO` apunta a `PRODUCTO` en el MER/DER, pero a `Variante` en el Diagrama de Clases — unificar sobre la variante (`producto_variante` o `variantes`), que es la unidad de stock y precio.
- **`D-23`:** Falta la tabla `movimientos_stock` (tipo `INGRESO`/`EGRESO`/`AJUSTE`, cantidad, fecha, usuario, motivo) y `alertas_stock`.
- **`D-24`:** `reglas_de_negocio` (sinónimos/jerga ferretera) aparece en el Diagrama de Secuencia pero no en el MER/DER — incluirla como tabla editable o seed.
- **`D-29` / `D-30`:** `marca` (tabla `marcas`) e `imagen` (ruta local, sin CDN) no están en el MER; propuestas activas en el frontend.
- **`D-14` / `D-15`:** Si MySQL local no soporta `VECTOR`/`VECTOR_DISTANCE` sin HeatWave, usar búsqueda secuencial (como `ferreteria_ai.py`) / `FULLTEXT` o embeddings en `JSON`/`BLOB` calculados en Node.
