---
name: ferrobot-project
description: >-
  Complete domain, architecture, academic report, database/ER diagrams, UI contract (Nonio),
  and local AI (Ollama + sequential search) context for the Ferretería POS / Ferrobot project
  (Taller de Integración, UADER). Activate this skill whenever working on code, database schema,
  backend API, Ollama/Groq AI assistant, React/Vite frontend, reports, or documentation in this repository.
---

# Ferretería POS — Ferrobot (Contexto Integral del Proyecto)

Sistema de **gestión de inventario y punto de venta (POS) para ferretería**, con un **asistente de IA conversacional de mostrador** (nombre de trabajo: **Ferrobot**).
Materia: **Taller de Integración** — Analista en Sistemas (UADER). Regularidad aprobada; objetivo actual: **evaluación final del software (95–100% funcional)**.

## Equipo y Roles

| Integrante | Rol | Responsabilidad |
|---|---|---|
| **Valentino Martin** | PM / Backend Engineer | Arquitectura, MySQL, API REST (Node/TS), integración IA |
| **Francisco Restano** | Frontend Engineer / UI-UX | SPA React/Vite/TS, POS rápido de mostrador, chat Ferrobot (y prototipo actual de IA local/Ollama) |
| **Guillermo Telli** | QA / Full Stack & Analytics | Pruebas de integración/resiliencia, reportes Excel/CSV, documentación |

Docentes: Mg. Santiago Raúl Diaz (`diaz.santiago@uader.edu.ar`), An. Marcos Elias Rios Nuñez (`rios.marcos@uader.edu.ar`), Lic. Martín Arrejin (`arrejin.martin@uader.edu.ar`). Metodología: **Kanban (Trello)**, reuniones semanales, plan de 5 fases / 5 meses.

---

## Reglas Innegociables del Proyecto

1. **La variante es la unidad de verdad.** Precio, stock, stock mínimo, SKU y ubicación pertenecen a la **variante** (`Producto 1 — 1..* Variante`), nunca al producto genérico.
2. **100% local y sin internet para la demo final.** Si un módulo falla por depender de internet, correo electrónico o servicios externos (CDN, Google Fonts, API cloud caída), **no se aprueba** ese dictamen. Defensa presencial en Oro Verde con **todos los integrantes presentes**.
3. **La IA nunca bloquea ni inventa.** POS, stock y ventas deben operar si Groq/Ollama están caídos. La IA nunca inventa precios, stock ni productos, ni ejecuta SQL libre ni modifica la nota de venta (salvo cambio explícito en `D-33`).
4. **Dos roles estrictos aplicados en backend (no solo en UI):**
   - **Administrador / Dueño (Jefe):** gestiona todo (catálogo, variantes, marcas, proveedores, ingresos/ajustes de stock, costos/márgenes, alertas, 3 reportes Excel con formato limpio y logo, usuarios, backups, + POS y Ferrobot).
   - **Vendedor (Empleado):** opera el POS (buscar, armar nota, cobrar, emitir remito interno no fiscal), consulta stock/precios y usa Ferrobot en mostrador. **Nunca** ve costos ni márgenes (`D-28`) ni accede a reportes/backups/admin (`D-04`).
5. **Comprobante interno no fiscal.** Remito de mostrador sin AFIP ni facturación fiscal. Al cobrar, el backend recalcula precios desde BD, congela `precio_unitario` en la línea (`D-20`) y descuenta stock + registra movimiento en una misma transacción ACID.
6. **Checklist mínimo de cátedra (obligatorio además del informe):** Backups (GUI o consola, de BD **y archivos de configuración**), 3 reportes exportables con **formato limpio y logo** (usar `.xlsx` para incrustar logo), Ayuda funcional integrada en la app, `README.md` paso a paso (DEV/PROD, variables, versiones), **seeders masivos y creíbles** preparados para probar **altas, bajas lógicas y modificaciones** en vivo, y subida al **Git de la cátedra**.
7. **Consenso antes que iniciativa.** Nada fuera del informe se impone sin acuerdo del grupo; las propuestas y decisiones abiertas se registran en `docs/decisiones.md` (`D-01`..`D-35`). No sumar dependencias al `package.json` del frontend sin acuerdo (`D-06`).

---

## Stack y Estado Actual del Repositorio

- **Stack oficial del informe (`D-01`):**
  - Frontend: **Vite 8 + React 19 + TypeScript 6 + CSS Modules** (sin dependencias extra al template).
  - Backend (pendiente): **Node.js + Express + TypeScript estricto** (arquitectura por capas).
  - Base de datos (pendiente): **MySQL (InnoDB)** — el informe propone tipo `VECTOR`, pero con riesgo `D-14` (HeatWave/cloud) que motiva evaluar **búsqueda secuencial / vista indexada + Ollama local**.
  - IA: Patrón **Strategy** (`ServicioIA` -> `GroqNubeStrategy` + fallback `OllamaLocalStrategy`).

- **Qué existe hoy en el repo (rama `fran`):**
  1. **Base de Datos MySQL 8.0+ definitiva (`database/`):** `schema.sql` (12 tablas del negocio + 4 vistas: `v_ia_catalogo_mostrador` aislada anti Prompt Injection + 3 vistas de reportes), `permissions.sql` (usuarios `ferrobot_app` y `ferrobot_ia` de solo lectura aislada), `seed.sql` (4 usuarios, 10 categorías, 16 marcas, 6 proveedores, 26 productos, 80 variantes, 18 reglas/sinónimos, 5 ventas, movimientos, alertas y `base_conocimiento`), y `README.md` con guía de defensa oral.
  2. **Frontend POS + Ferrobot mock** (`src/`): completo a nivel UI bajo la dirección visual **Nonio** (`DESIGN.md`), compila (`npm run build`) y pasa lint (`npm run lint`). Incluye búsqueda rápida, fila expandible con regla de medidas, cantidad editable (`QtyField`), comprobante imprimible (`ReceiptSheet`) y panel `FerrobotPanel` determinístico (`src/lib/ferrobot.ts`). Faltan pantallas: Login, Catálogo/Inventario (ABM), Reportes, Backups y Ayuda.
  3. **Prototipo IA Local + BD de pruebas** (`init_db.py`, `ferreteria_ai.py`, `ferreteria.db`):
     - SQLite plana de 43 artículos de ferretería (prototipo previo a `database/schema.sql`).
     - Pipeline en 3 pasos: (1) **búsqueda secuencial** (~2 ms) con normalización, sinónimos de mostrador (`moladora`, `palo`, `gotera`, `broca`, etc.) y puntaje ponderado (`nombre` > `tags` > `categoria` > `descripcion`); (2) **guardrails en Python** para 0 hits y stock 0 (0% alucinación); (3) **Ollama local (`llama3.2:3b`)** en `http://127.0.0.1:11434/api/chat` clasifica solo SKUs (`NO` o `SI: SKU1, SKU2`, `temperature: 0.0`, `num_predict: 22`) y el código formatea la respuesta con datos reales de BD.
  4. **Documentación viva en el repo:** `README.md`, `PRODUCT.md`, `CONTEXT.md`, `DESIGN.md`, `docs/decisiones.md`, `docs/seguridad.md`, `docs/referencias-ia.md`.

---

## Contrato Visual (Nonio — resumen rápido)

Si tocás o creás pantallas del frontend, respetar siempre `DESIGN.md` y `src/styles/tokens.css`:
- **Sin cromo:** cero sombras, cero degradados, cero glassmorphism, cero tarjetas flotantes; jerarquía por reglas de `1 px`, bordes compartidos y tipografía.
- **Paleta:** papel (`--paper: #F6F3EC`, `--paper-raised: #FFFDF8`, `--paper-sunken: #EEE8DC`), tinta (`--ink: #17181A`, `--ink-soft`, `--ink-faint`), acero (`--steel`), cursor vivo (`--live: #C2401D` solo en marcas finas/foco/hover cobrar), alertas (`--warn`, `--danger`).
- **Tipografía offline (sin CDN):** UI `Bahnschrift` / `Segoe UI`; medidas, códigos y precios en `Consolas` / `Cascadia Mono` con `tabular-nums`.
- **Ferrobot UI:** libreta de mostrador `role="log"`, sin burbujas ni avatares ni emojis ni spinners falsos; se abre con `F5` o riel `IA`, cierra con `Escape` y devuelve el foco al buscador.

---

## Próximos Pasos Prioritarios (Hoja de Ruta Inmediata)

1. **Unificar y corregir el modelo de BD (MySQL + prueba local):**
   - Partir del DER/MER del informe y subsanar sus huecos (`D-20`..`D-24`, `D-29`, `D-30`): agregar `precio_venta`, `costo`, `stock_minimo`, `sku`, `ubicacion`, `activo` en `variantes`; `precio_unitario` en `detalle_venta`; `fecha`, `forma_pago`, `numero_remito` en `ventas`; tabla `movimientos_stock`; tabla `marcas`; `password_hash` y `rol` (`ADMIN`/`VENDEDOR`) en `usuarios`; `tags`/`sinonimos` y una **vista `v_catalogo_busqueda`** para que la **búsqueda secuencial + Ollama** funcione directo a nivel **variante**.
2. **Backend Node + Express + TS + MySQL:** auth por roles, CRUD catálogo/variantes/proveedores, ventas transaccionales con validación de stock y alertas, y portar el motor de `ferreteria_ai.py` a `OrquestadorIA` (`/api/ia/consulta`) con fallback Ollama local.
3. **Conectar Frontend POS + Ferrobot a la API real** y construir las pantallas pendientes (Login, Inventario/ABM del Jefe, Alertas, 3 Reportes Excel/CSV con logo, Backups, Ayuda).

---

## Referencias Detalladas (Cargar Bajo Demanda)

- **Pautas, criterios de evaluación, reglas de defensa y checklist mínimo obligatorio de la cátedra:** leer [references/criterios-catedra.md](./references/criterios-catedra.md).
- **Informe académico completo, los 6 diagramas (Casos de Uso, Clases, Secuencia, MER, DER, Gantt) y discrepancias detectadas:** leer [references/informe-y-diagramas.md](./references/informe-y-diagramas.md).
- **Mapa completo del código frontend, prototipo Python/Ollama, checklist de seguridad y criterios de diseño de BD para búsqueda secuencial:** leer [references/arquitectura-y-estado.md](./references/arquitectura-y-estado.md).

## Comandos de Validación

- Frontend: `npm run dev` · `npm run build` (`tsc -b && vite build`) · `npm run lint`
- Prototipo IA local: `python3 init_db.py` · `python3 ferreteria_ai.py --test --debug` · `python3 ferreteria_ai.py -q "disco de moladora" --debug`
