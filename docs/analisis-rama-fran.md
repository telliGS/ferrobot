# Rama `fran` — análisis para el grupo

> **Fecha:** 05/12/2026 (anexo backend y dump: 15/12/2026)
> **Base:** `d23e583` · **Rama analizada:** `fran` (`2adbd8b`, `1fd2c27`)
> **Autor:** Guillermo Telli (QA)
>
> Este documento **no integra ni mergea nada**. Describe qué trae la rama, qué
> está bien, qué hay que corregir y qué decisiones necesita el grupo.

## Para copiar y pegar

Hola. Revisé la rama `fran` sobre la base `d23e583`. Esto es lo que encontré:

**Qué trae**
- 2 commits, 11 archivos nuevos, 1.734 líneas.
- Base de datos MySQL: `schema.sql` (18 sentencias), `seed.sql` (27) y
  `permissions.sql` (11), más `database/README.md`.
- Prototipo Python (`ferreteria_ai.py`, `init_db.py`) y una base SQLite de
  prueba (`ferreteria.db`).
- Un skill del proyecto en `.agents/skills/ferrobot-project/` con referencias
  del informe y de la cátedra.
- Seed: 4 usuarios, 10 categorías, 16 marcas, 6 proveedores, 26 productos,
  80 variantes, 18 reglas, 5 ventas, 15 líneas, 12 movimientos y 7 alertas.

**Lo que está bien**
- El esquema es serio: claves foráneas coherentes, tablas de movimientos y
  alertas, y las tres capas de SQL separadas (esquema, datos y permisos).
- El seed tiene volumen creíble y los totales de las 5 ventas cierran contra
  el detalle.
- El prototipo Python busca en 43 productos en ~2,5 ms y sirve para validar la
  idea del asistente sin backend.

**Lo que hay que corregir antes de integrar**
- El seed no es consistente: la variante 75 salta de 60 a 52 (faltan 8
  unidades); 67 de 80 variantes con stock no tienen ningún movimiento y 70 no
  tienen movimientos; 10 variantes bajo mínimo no generan alerta y la variante
  26 tiene alerta estando en estado OK.
- El producto 6, “Cabo de madera para herramientas”, mezcla dos palas, un
  martillo y una maza: son cuatro productos distintos, no variantes.
- Los hashes de contraseña del seed son placeholders; tal cual, el login no
  funciona. El propio archivo aclara que el backend debe regenerarlos.
- `ferreteria.db` (binario) está versionado y el repo es público. Además,
  `.agents` incluye correos de los docentes y duplica el `CONTEXT.md`.
- El catálogo no coincide con el frontend: el seed tiene 26 productos/80
  variantes/10 categorías y el prototipo 12/46/5; solo 4 productos coinciden y
  hay diferencias de precio (tarugo, bulón).

**Mi recomendación**
- No mergear `fran` tal cual a `main`. Integrarla primero en `devstelli`,
  corregir el seed con un script de validación y recién después abrir un PR a
  `main` cuando el grupo apruebe.
- Antes de tocar código hay que decidir: MySQL local vs. SQLite para la demo,
  cuál catálogo es la fuente de verdad, quién corrige el seed y qué pasa con
  los permisos y el skill del proyecto.
- El frontend ya tiene login simulado, POS con ticket persistente, tablero,
  inventario, reportes, backups y ayuda. Se puede integrar sin dependencias
  nuevas.

**Lo que necesito que definamos**
- ¿La demo final corre con MySQL instalado en la PC o con SQLite?
- ¿El catálogo de 26 productos del seed reemplaza al de 12 del prototipo, o
  mantenemos el del prototipo y adaptamos el seed?
- ¿Quién se encarga de corregir los datos y en qué rama?
- ¿Pedimos acceso al Git de la cátedra? Hoy todo está en `telliGS/ferrobot`.

---

## Anexo técnico

### 1. Qué contiene la rama

| Archivo | Qué es | Tamaño |
|---|---|---|
| `database/schema.sql` | Esquema MySQL: tablas, FKs, vistas y triggers | 347 líneas |
| `database/seed.sql` | Datos de demostración | 441 líneas |
| `database/permissions.sql` | Usuarios y permisos de MySQL | 37 líneas |
| `database/README.md` | Guía de instalación | 89 líneas |
| `ferreteria_ai.py` | Prototipo del asistente (SQLite + Ollama) | 301 líneas |
| `init_db.py` | Inicialización de la base SQLite | 147 líneas |
| `ferreteria.db` | Base SQLite ya generada | 28.672 bytes |
| `.agents/skills/ferrobot-project/` | Skill del proyecto + 3 referencias | 372 líneas |
| `CONTEXT.md` (modificado) | Copia del contexto dentro del skill | — |

Los dos commits son `2adbd8b` (“Add files via upload”) y `1fd2c27`
(“feat(db): esquema MySQL definitivo, vistas seguras, seed masivo y skill del
proyecto”). La rama parte de la misma base que `devstelli`; hoy sería
fast-forward, pero dejará de serlo cuando se commitee el frontend nuevo.

### 2. Validación del seed

La validación se hizo sin MySQL, parseando los `INSERT` y cruzando totales. Los
scripts usados (`validar_seed.py`, `validar_sql.py`) son **untracked** y no
forman parte de la rama.

**Conteos**

| Tabla | Filas |
|---|---:|
| usuarios | 4 |
| categorías | 10 |
| marcas | 16 |
| proveedores | 6 |
| productos | 26 |
| variantes | 80 |
| reglas de negocio | 18 |
| ventas | 5 |
| detalle de venta | 15 |
| movimientos de stock | 12 |
| alertas de stock | 7 |

**Lo que cierra bien**

- Las 5 ventas suman exactamente lo mismo que su detalle.
- Las FKs del esquema apuntan a tablas existentes.
- Los 27 `INSERT` del seed tienen la misma cantidad de columnas en todas sus
  filas y los paréntesis/comillas están balanceados.
- Hay 1 variante inactiva (la 80), 63 en estado OK, 13 bajo mínimo y 3 sin
  stock.

**Problemas encontrados**

1. **Salto de stock en la variante 75 (CON-001).** El movimiento de ingreso
   deja 60 unidades y el egreso siguiente arranca en 52: faltan 8 unidades sin
   trazabilidad.
2. **Movimientos incompletos.** 67 de las 80 variantes con stock no tienen
   ningún movimiento; 70 variantes no tienen movimientos en total. El stock
   inicial no está respaldado por una compra o un ajuste.
3. **Alertas incompletas.** Hay 10 variantes bajo mínimo sin alerta: 4, 8, 9,
   13, 16, 17, 21, 34, 47 y 61. La variante 26 tiene alerta aunque está en
   estado OK.
4. **Producto 6 mal armado.** “Cabo de madera para herramientas” contiene
   `PAL-001` (pala ancha), `PAL-002` (pala de punta), `PAL-006` (martillo
   galponero) y `PAL-007` (maza/pico). Deberían ser cuatro productos.
5. **Hashes placeholder.** `password_hash` tiene valores
   `$2b$10$DEVPLACEHOLDER...`; no son bcrypt válidos. El seed avisa que el
   backend debe regenerarlos, pero ese backend todavía no existe.
6. **`ferreteria.db` versionado.** Es un binario de 28 KB en el repo; se
   regenera con `init_db.py` y no debería viajar en Git.
7. **Correos de docentes en `.agents`.** `SKILL.md` y
   `references/criterios-catedra.md` incluyen los correos de los tres docentes.
   Si el repositorio es público, quedan expuestos. Conviene sacarlos o
   reemplazarlos por “ver el programa de la cátedra”.
8. **`CONTEXT.md` duplicado.** El skill copia el contexto del proyecto; va a
   quedar desactualizado en cuanto el contexto cambie. Mejor un enlace al
   archivo real.

### 3. Comparación con el frontend actual

| Dato | Prototipo frontend | Seed `fran` |
|---|---:|---:|
| Productos | 12 | 26 |
| Variantes | 46 | 80 |
| Categorías | 5 | 10 |
| Ventas | 8 | 5 |
| Movimientos | 27 | 12 |

- Solo **4 productos** coinciden entre ambos catálogos.
- Hay diferencias de precio en productos que sí coinciden (tarugo y bulón).
- El frontend usa 46 variantes con etiquetas y precios pensados para el POS;
  el seed usa 80 variantes con una estructura más cercana al MER.
- **No hay una fuente de verdad única.** Hay que decidir si el seed se adapta
  al frontend o el frontend al seed antes de conectar el backend.

### 4. Prototipo Python y SQL

- `ferreteria_ai.py` funciona contra SQLite y consulta a Ollama. La búsqueda
  local tarda ~2,5 ms sobre 43 productos.
- Si Ollama no está corriendo, lanza un `RuntimeError` no controlado
  (`No me pude conectar a Ollama...`). Para la demo sin internet hay que
  envolverlo y mostrar un mensaje claro, o usar el motor determinístico del
  frontend.
- La consulta “5/16” devuelve 0 resultados: el parser no normaliza fracciones
  con barra. El motor del frontend sí lo resuelve.
- El prototipo tiene 12 sinónimos hardcodeados; el seed define 18 reglas en
  `reglas_de_negocio`. Hay que elegir si las reglas viven en la base o en el
  código.

### 5. Riesgos y privacidad

- **Repo público:** `telliGS/ferrobot` no es el repositorio de la cátedra.
  Antes de la entrega hay que pedir acceso al Git institucional y migrar.
- **Correos de docentes:** están en archivos versionados. Sacarlos del repo
  público es lo primero.
- **Base binaria:** `ferreteria.db` no debería versionarse; agregarlo a
  `.gitignore` y documentar `py init_db.py`.
- **Contraseñas:** los placeholders no permiten login y no deben confundirse
  con contraseñas reales. No hay autenticación implementada.
- **MySQL local:** la PC de demo no tiene MySQL instalado. Si el grupo elige
  MySQL, hay que instalarlo y probar la demo completa antes de la defensa.

### 6. Plan de integración propuesto

1. Crear una rama de integración desde `devstelli` (por ejemplo
   `integracion/fran`) y mergear `fran` ahí. **No tocar `main` todavía.**
2. Corregir el seed con un script reproducible:
   - completar el salto de la variante 75;
   - generar un movimiento de ingreso inicial para cada variante con stock;
   - recalcular alertas desde el estado real;
   - separar el producto 6 en cuatro productos;
   - reemplazar los hashes por valores generados por el backend o por un seed
     de desarrollo explícito.
3. Unificar el catálogo: decidir si el frontend toma los 26 productos del seed
   o si el seed se recorta a los 12 del prototipo. Documentar la decisión.
4. Resolver la persistencia de la demo: MySQL local o SQLite. Si es MySQL,
   instalar y probar; si es SQLite, adaptar el esquema.
5. Sacar del repo `ferreteria.db`, los correos de docentes y la copia de
   `CONTEXT.md`; agregar `.gitignore` para la base.
6. Recién con el seed validado y el backend mínimo funcionando, abrir un PR a
   `main` y pedir revisión del grupo.

### 7. Decisiones que necesita el grupo

| ID | Tema | Qué falta definir |
|---|---|---|
| D-03 | Autenticación | Simulada en el prototipo; falta la real y el hash del seed |
| D-04 | Permisos del Vendedor | Hoy la demo lo limita a POS y Ayuda |
| D-05 | Router | Navegación por estado en el prototipo; falta el router definitivo |
| D-06 | Estilos | CSS Modules + tokens; falta aprobación formal |
| D-12 | Stock mínimo | Por variante en el prototipo y en el seed |
| D-13 | Formas de pago y comprobante | Efectivo/transferencia/tarjeta; falta formato fiscal |
| D-16 | Pruebas E2E | Sin test runner; propuesta con `tsc` + `node --test` |
| D-20…D-24 | MER y trazabilidad | Precio unitario, movimientos, reglas y base de conocimiento |
| D-27 | Backups y ayuda | Implementados como prototipo; falta el alcance real |
| D-29/D-30 | Marca e imagen | Sin definir en el MER |
| D-33/D-34 | Alcance y nombre del asistente | “Ferrobot” es nombre de trabajo |

### 8. Qué no se hizo

- No se mergeó `fran` en `devstelli` ni en `main`.
- No se modificó ningún archivo de la rama `fran`.
- No se instaló MySQL ni se ejecutó el esquema contra un servidor real.
- No se agregó ninguna dependencia al `package.json`.
- Los scripts de validación viven en el worktree temporal
  `C:\Users\Guille\AppData\Local\Temp\ferrobot-fran` y no se commitean.

---

## Anexo 15/12/2026 — backend `ferrobot-back` y dump MySQL

> Revisión informativa. **No se conectó nada**: Fran pidió por WhatsApp (15/12/2026,
> 1:00 p. m.) “no lo conectes todavía”. El frente sigue con datos mock aislados.

### 1. Backend `ferrobot-back`

- **Repo oficial a futuro:** `https://github.com/FranciscoRestano/ferrobot-back`.
- **Clon local:** `C:\Users\Guille\AppData\Local\Temp\opencode\ferrobot-back`, rama `main`
  en `f2ca8ae` (fuera del repo del frontend).
- **Qué incluye:** Express + TypeScript, JWT/RBAC, módulos de catálogo, ventas,
  stock, alertas, reportes, auditoría, backups y RAG (Groq/Ollama), con tests.
- **Bloqueante en clon limpio:** no compila porque `src/routes/index.ts(5,31)` importa
  `../modules/backups` y la línea 10 del `.gitignore` (`backups/`) ignora
  `src/modules/backups/`. Fix recomendado: cambiar la regla a `/backups/` y agregar
  el módulo con `git add -f src/modules/backups` (o quitar el import). Fran dijo
  que no es prioridad.
- **A verificar con el grupo:** hueco de permisos/credenciales, `seed`, tests y cómo
  se conecta con la sesión simulada del frontend; Groq depende de internet y para
  la demo local el camino debe ser Ollama.

### 2. Dump MySQL `ferreteria_pos_init.sql`

- **Ubicación:** `C:\Users\Guille\Documentos\Facultad\3er Año\tallerintegracion\ferreteria_pos_init.sql`
  (fuera del repo).
- **Estado:** UTF-8 válido, validado sintácticamente contra MySQL 9.7.4; 12 tablas +
  1 vista. Los bytes aparentemente raros son embeddings `_binary`, no corrupción.
- **Usuarios:** `admin`, `fran` y `guille` activos; `pedro` inactivo.
- **Catálogo:** 26 productos / 80 variantes / 10 categorías / 6 proveedores, con los
  problemas de seed ya descritos en la sección 2 (salto variante 75, movimientos
  faltantes, alertas incompletas, producto 6 mezclado).

### 3. Estado de la integración y pendientes

- **Congelado** hasta que Fran lo pida: no se tocó Docker, MySQL, login real ni API.
- **Entorno actual:** Docker Desktop 29.4.3 detenido, MySQL no instalado, Ollama sin
  confirmar; sin test runner en el frontend (D-16).
- **`[Pendiente grupo]`:** MySQL vs. SQLite; catálogo fuente de verdad (26/80 del dump
  vs. 12/46 del mock); corrección del seed; permisos y credenciales; D-36; D-04, D-05,
  D-06, D-09…D-13, D-16, D-19, D-27, D-33, D-34; si el administrador también vende
  desde el POS; si “nuevos ingresos a BD” eran altas de productos; margen con costo
  (D-11/D-28).
