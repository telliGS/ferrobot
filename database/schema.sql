-- ============================================================================
-- Ferretería POS + Ferrobot — Esquema Relacional Definitivo (MySQL 8.0+ InnoDB)
-- Materia: Taller de Integración (Analista en Sistemas — UADER | FCyT)
--
-- Principios de diseño:
--   1. Solo entidades del negocio (sin tablas internas de frameworks).
--   2. La VARIANTE es la unidad de verdad (SKU, precio, costo, stock y mínimo).
--   3. Baja lógica (activo = 1/0) en entidades maestras para preservar historial.
--   4. Integridad ACID + CHECKs contra stock negativo y precios inválidos.
--   5. Preparada para búsqueda híbrida: secuencial/FULLTEXT + semántica (embeddings).
--   6. Aislamiento anti Prompt Injection: la IA solo lee la vista v_ia_catalogo_mostrador
--      (sin usuarios, sin costos, sin ventas ni proveedores).
-- ============================================================================

CREATE DATABASE IF NOT EXISTS ferreteria_pos
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ferreteria_pos;

-- ============================================================================
-- 1. USUARIOS Y ROLES (Jefe = ADMIN | Empleado = VENDEDOR)
-- ============================================================================
CREATE TABLE IF NOT EXISTS usuarios (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre         VARCHAR(100) NOT NULL,
  username       VARCHAR(50)  NOT NULL,
  email          VARCHAR(120) NOT NULL,
  password_hash  VARCHAR(255) NOT NULL COMMENT 'Hash bcrypt o argon2; nunca texto plano',
  rol            ENUM('ADMIN', 'VENDEDOR') NOT NULL DEFAULT 'VENDEDOR',
  activo         TINYINT(1)   NOT NULL DEFAULT 1 COMMENT 'Baja lógica (1=activo, 0=inactivo)',
  creado_en      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_usuarios_username (username),
  UNIQUE KEY uq_usuarios_email (email),
  KEY idx_usuarios_rol_activo (rol, activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2. MAESTROS DE CATÁLOGO (Categorías, Marcas, Proveedores)
-- ============================================================================
CREATE TABLE IF NOT EXISTS categorias (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre         VARCHAR(80)  NOT NULL,
  descripcion    VARCHAR(255) NULL,
  activo         TINYINT(1)   NOT NULL DEFAULT 1,
  creado_en      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_categorias_nombre (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS marcas (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre         VARCHAR(80)  NOT NULL,
  activo         TINYINT(1)   NOT NULL DEFAULT 1,
  creado_en      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_marcas_nombre (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS proveedores (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  razon_social   VARCHAR(120) NOT NULL,
  cuit           VARCHAR(20)  NOT NULL,
  telefono       VARCHAR(40)  NULL,
  email          VARCHAR(120) NULL,
  direccion      VARCHAR(180) NULL,
  activo         TINYINT(1)   NOT NULL DEFAULT 1,
  creado_en      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_proveedores_cuit (cuit),
  KEY idx_proveedores_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. PRODUCTOS Y VARIANTES (Composición fuerte: Producto 1 — 1..* Variante)
-- ============================================================================
CREATE TABLE IF NOT EXISTS productos (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codigo_base    VARCHAR(30)  NOT NULL COMMENT 'Código de familia/producto, ej. FIJ-CLA-001',
  nombre         VARCHAR(150) NOT NULL,
  categoria_id   INT UNSIGNED NOT NULL,
  marca_id       INT UNSIGNED NOT NULL,
  proveedor_id   INT UNSIGNED NOT NULL,
  tipo_variante  ENUM('measure', 'option') NOT NULL DEFAULT 'measure'
                 COMMENT 'measure = regla ordenable (medidas); option = fichas sin orden (color/tipo)',
  descripcion    TEXT         NULL     COMMENT 'Descripción opcional escrita a mano; no obliga a tipear en cada alta',
  descripcion_ia TEXT         NULL     COMMENT 'Descripción técnica autogenerada por IA en segundo plano (D-25)',
  tags           VARCHAR(300) NOT NULL DEFAULT '' COMMENT 'Palabras clave y usos de mostrador (autogenerables por IA o editables)',
  imagen         VARCHAR(255) NULL     COMMENT 'Ruta local relativa (sin CDN por requisito offline, D-30)',
  activo         TINYINT(1)   NOT NULL DEFAULT 1,
  creado_en      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_productos_codigo_base (codigo_base),
  KEY idx_productos_categoria (categoria_id),
  KEY idx_productos_marca (marca_id),
  KEY idx_productos_proveedor (proveedor_id),
  KEY idx_productos_activo (activo),
  FULLTEXT KEY ft_productos_busqueda (nombre, tags, descripcion),
  CONSTRAINT fk_productos_categoria FOREIGN KEY (categoria_id) REFERENCES categorias(id) ON UPDATE CASCADE,
  CONSTRAINT fk_productos_marca     FOREIGN KEY (marca_id)     REFERENCES marcas(id)     ON UPDATE CASCADE,
  CONSTRAINT fk_productos_proveedor FOREIGN KEY (proveedor_id) REFERENCES proveedores(id) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS variantes (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  producto_id    INT UNSIGNED  NOT NULL,
  sku            VARCHAR(40)   NOT NULL COMMENT 'Código único de la variante vendible',
  atributo       VARCHAR(80)   NOT NULL COMMENT 'Medida o presentación: 2", 8 × 1", 115mm, Negro',
  orden          DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT 'Valor numérico para ordenar la regla en POS',
  precio_venta   DECIMAL(12,2) NOT NULL,
  costo          DECIMAL(12,2) NOT NULL COMMENT 'Solo visible para ADMIN (D-28); nunca expuesto a VENDEDOR ni IA',
  stock_actual   INT           NOT NULL DEFAULT 0,
  stock_minimo   INT           NOT NULL DEFAULT 0,
  ubicacion      VARCHAR(80)   NOT NULL DEFAULT 'Sin asignar' COMMENT 'Ej: Pasillo 2 - Cajón 8',
  tags_extra     VARCHAR(200)  NOT NULL DEFAULT '' COMMENT 'Palabras clave específicas de esta variante',
  activo         TINYINT(1)    NOT NULL DEFAULT 1,
  creado_en      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_variantes_sku (sku),
  UNIQUE KEY uq_variantes_producto_atributo (producto_id, atributo),
  KEY idx_variantes_producto_orden (producto_id, orden),
  KEY idx_variantes_stock (stock_actual, stock_minimo),
  KEY idx_variantes_activo (activo),
  CONSTRAINT chk_variantes_precio_venta CHECK (precio_venta >= 0),
  CONSTRAINT chk_variantes_costo        CHECK (costo >= 0),
  CONSTRAINT chk_variantes_stock_actual CHECK (stock_actual >= 0),
  CONSTRAINT chk_variantes_stock_minimo CHECK (stock_minimo >= 0),
  CONSTRAINT fk_variantes_producto FOREIGN KEY (producto_id) REFERENCES productos(id) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 4. PUNTO DE VENTA — VENTAS Y DETALLE (Remito interno no fiscal)
-- ============================================================================
CREATE TABLE IF NOT EXISTS ventas (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  numero_remito  VARCHAR(25)   NOT NULL COMMENT 'Comprobante interno no fiscal, ej. REM-000001',
  fecha          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  usuario_id     INT UNSIGNED  NOT NULL COMMENT 'Vendedor o Admin que registró la venta',
  forma_pago     ENUM('EFECTIVO', 'TRANSFERENCIA', 'TARJETA') NOT NULL DEFAULT 'EFECTIVO',
  total          DECIMAL(12,2) NOT NULL,
  estado         ENUM('CONFIRMADA', 'ANULADA') NOT NULL DEFAULT 'CONFIRMADA',
  observaciones  VARCHAR(255)  NULL,
  UNIQUE KEY uq_ventas_remito (numero_remito),
  KEY idx_ventas_fecha (fecha),
  KEY idx_ventas_usuario (usuario_id),
  KEY idx_ventas_estado_fecha (estado, fecha),
  CONSTRAINT chk_ventas_total CHECK (total >= 0),
  CONSTRAINT fk_ventas_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS detalle_venta (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  venta_id        INT UNSIGNED  NOT NULL,
  variante_id     INT UNSIGNED  NOT NULL,
  cantidad        INT           NOT NULL,
  precio_unitario DECIMAL(12,2) NOT NULL COMMENT 'Precio congelado al momento de vender (D-20)',
  subtotal        DECIMAL(12,2) NOT NULL,
  KEY idx_detalle_venta (venta_id),
  KEY idx_detalle_variante (variante_id),
  CONSTRAINT chk_detalle_cantidad        CHECK (cantidad > 0),
  CONSTRAINT chk_detalle_precio_unitario CHECK (precio_unitario >= 0),
  CONSTRAINT chk_detalle_subtotal        CHECK (subtotal >= 0),
  CONSTRAINT fk_detalle_venta    FOREIGN KEY (venta_id)    REFERENCES ventas(id)    ON UPDATE CASCADE,
  CONSTRAINT fk_detalle_variante FOREIGN KEY (variante_id) REFERENCES variantes(id) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 5. TRAZABILIDAD DE INVENTARIO — MOVIMIENTOS Y ALERTAS DE STOCK
-- ============================================================================
CREATE TABLE IF NOT EXISTS movimientos_stock (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  variante_id     INT UNSIGNED NOT NULL,
  usuario_id      INT UNSIGNED NOT NULL,
  tipo            ENUM('INGRESO', 'EGRESO', 'AJUSTE') NOT NULL,
  cantidad        INT          NOT NULL COMMENT 'Cantidad positiva del movimiento (el sentido lo define tipo)',
  stock_anterior  INT          NOT NULL,
  stock_posterior INT          NOT NULL,
  motivo          VARCHAR(200) NOT NULL COMMENT 'Ej: Compra a proveedor, Venta REM-000001, Recuento físico',
  venta_id        INT UNSIGNED NULL     COMMENT 'Referencia opcional si el egreso proviene de una venta',
  fecha           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_mov_variante_fecha (variante_id, fecha),
  KEY idx_mov_tipo_fecha (tipo, fecha),
  KEY idx_mov_venta (venta_id),
  CONSTRAINT chk_mov_cantidad        CHECK (cantidad > 0),
  CONSTRAINT chk_mov_stock_anterior  CHECK (stock_anterior >= 0),
  CONSTRAINT chk_mov_stock_posterior CHECK (stock_posterior >= 0),
  CONSTRAINT fk_mov_variante FOREIGN KEY (variante_id) REFERENCES variantes(id) ON UPDATE CASCADE,
  CONSTRAINT fk_mov_usuario  FOREIGN KEY (usuario_id)  REFERENCES usuarios(id)  ON UPDATE CASCADE,
  CONSTRAINT fk_mov_venta    FOREIGN KEY (venta_id)    REFERENCES ventas(id)    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS alertas_stock (
  id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  variante_id       INT UNSIGNED NOT NULL,
  stock_al_disparar INT          NOT NULL,
  stock_minimo_ref  INT          NOT NULL,
  estado            ENUM('PENDIENTE', 'ATENDIDA') NOT NULL DEFAULT 'PENDIENTE',
  fecha_creacion    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_resolucion  DATETIME     NULL,
  atendida_por      INT UNSIGNED NULL,
  KEY idx_alertas_estado_fecha (estado, fecha_creacion),
  KEY idx_alertas_variante (variante_id),
  CONSTRAINT fk_alertas_variante FOREIGN KEY (variante_id)  REFERENCES variantes(id) ON UPDATE CASCADE,
  CONSTRAINT fk_alertas_usuario  FOREIGN KEY (atendida_por) REFERENCES usuarios(id)  ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 6. INTELIGENCIA ARTIFICIAL — REGLAS/SINÓNIMOS Y BASE DE CONOCIMIENTO
-- ============================================================================
CREATE TABLE IF NOT EXISTS reglas_de_negocio (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tipo        ENUM('SINONIMO', 'JERGA', 'REGLA') NOT NULL DEFAULT 'SINONIMO',
  termino     VARCHAR(80)  NOT NULL COMMENT 'Término coloquial o palabra gatillo, ej: moladora, gotera',
  correccion  VARCHAR(255) NOT NULL COMMENT 'Equivalentes separados por coma o instrucción de mostrador',
  activa      TINYINT(1)   NOT NULL DEFAULT 1,
  creado_en   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_reglas_activa_tipo (activa, tipo),
  KEY idx_reglas_termino (termino)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS base_conocimiento (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  variante_id      INT UNSIGNED NOT NULL COMMENT 'Asociado 1:1 a la variante vendible (D-22)',
  texto_contexto   TEXT         NOT NULL COMMENT 'Documento consolidado para búsqueda secuencial y embeddings',
  embedding_json   JSON         NULL     COMMENT 'Vector float[] compatible con MySQL local 8.0/8.4 sin HeatWave (D-14)',
  modelo_embedding VARCHAR(80)  NULL     COMMENT 'Ej: nomic-embed-text (Ollama local)',
  actualizado_en   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_bc_variante (variante_id),
  FULLTEXT KEY ft_bc_texto (texto_contexto),
  CONSTRAINT fk_bc_variante FOREIGN KEY (variante_id) REFERENCES variantes(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 7. VISTAS DE SEGURIDAD, BÚSQUEDA Y REPORTES
-- ============================================================================

-- 7.1 VISTA SEGURA PARA IA Y MOSTRADOR (Anti Prompt Injection)
-- Expone ÚNICAMENTE catálogo público activo.
-- NO incluye: costo, usuarios, contraseñas, sueldos, ventas ni proveedores.
CREATE OR REPLACE VIEW v_ia_catalogo_mostrador AS
SELECT
  v.id                                   AS variante_id,
  p.id                                   AS producto_id,
  v.sku                                  AS sku,
  p.codigo_base                          AS codigo_base,
  p.nombre                               AS nombre_producto,
  v.atributo                             AS atributo,
  v.orden                                AS orden,
  m.nombre                               AS marca,
  c.nombre                               AS categoria,
  p.tipo_variante                        AS tipo_variante,
  v.precio_venta                         AS precio_venta,
  v.stock_actual                         AS stock_actual,
  v.stock_minimo                         AS stock_minimo,
  CASE
    WHEN v.stock_actual <= 0             THEN 'SIN_STOCK'
    WHEN v.stock_actual <= v.stock_minimo THEN 'BAJO_MINIMO'
    ELSE 'OK'
  END                                    AS estado_stock,
  v.ubicacion                            AS ubicacion,
  TRIM(CONCAT_WS(' ', p.tags, v.tags_extra)) AS tags_busqueda,
  p.descripcion                          AS descripcion,
  p.descripcion_ia                       AS descripcion_ia
FROM variantes v
INNER JOIN productos  p ON p.id = v.producto_id
INNER JOIN categorias c ON c.id = p.categoria_id
INNER JOIN marcas     m ON m.id = p.marca_id
WHERE v.activo = 1
  AND p.activo = 1
  AND c.activo = 1
  AND m.activo = 1;

-- 7.2 VISTA REPORTE 1 (SOLO ADMIN): Ventas detalladas por período
CREATE OR REPLACE VIEW v_reporte_ventas_detalle AS
SELECT
  ve.id             AS venta_id,
  ve.numero_remito  AS numero_remito,
  ve.fecha          AS fecha,
  u.nombre          AS vendedor,
  ve.forma_pago     AS forma_pago,
  ve.estado         AS estado_venta,
  va.sku            AS sku,
  p.nombre          AS producto,
  va.atributo       AS variante,
  m.nombre          AS marca,
  c.nombre          AS categoria,
  dv.cantidad       AS cantidad,
  dv.precio_unitario AS precio_unitario,
  dv.subtotal       AS subtotal,
  ve.total          AS total_venta
FROM ventas ve
INNER JOIN usuarios      u  ON u.id  = ve.usuario_id
INNER JOIN detalle_venta dv ON dv.venta_id = ve.id
INNER JOIN variantes     va ON va.id = dv.variante_id
INNER JOIN productos     p  ON p.id  = va.producto_id
INNER JOIN marcas        m  ON m.id  = p.marca_id
INNER JOIN categorias    c  ON c.id  = p.categoria_id
WHERE ve.estado = 'CONFIRMADA';

-- 7.3 VISTA REPORTE 2 (SOLO ADMIN): Reposición a proveedores (stock <= mínimo)
CREATE OR REPLACE VIEW v_reporte_reposicion AS
SELECT
  pr.id                                        AS proveedor_id,
  pr.razon_social                              AS proveedor,
  pr.cuit                                      AS cuit_proveedor,
  pr.telefono                                  AS telefono_proveedor,
  pr.email                                     AS email_proveedor,
  va.sku                                       AS sku,
  p.nombre                                     AS producto,
  va.atributo                                  AS variante,
  m.nombre                                     AS marca,
  c.nombre                                     AS categoria,
  va.stock_actual                              AS stock_actual,
  va.stock_minimo                              AS stock_minimo,
  GREATEST(va.stock_minimo * 2 - va.stock_actual, 1) AS cantidad_sugerida_pedido,
  va.costo                                     AS costo_unitario,
  GREATEST(va.stock_minimo * 2 - va.stock_actual, 1) * va.costo AS costo_estimado_reposicion
FROM variantes va
INNER JOIN productos   p  ON p.id  = va.producto_id
INNER JOIN proveedores pr ON pr.id = p.proveedor_id
INNER JOIN marcas      m  ON m.id  = p.marca_id
INNER JOIN categorias  c  ON c.id  = p.categoria_id
WHERE va.activo = 1
  AND p.activo  = 1
  AND va.stock_actual <= va.stock_minimo;

-- 7.4 VISTA REPORTE 3 (SOLO ADMIN): Inventario valorado (costo vs venta)
CREATE OR REPLACE VIEW v_reporte_inventario_valorado AS
SELECT
  va.id                                         AS variante_id,
  va.sku                                        AS sku,
  p.nombre                                      AS producto,
  va.atributo                                   AS variante,
  m.nombre                                      AS marca,
  c.nombre                                      AS categoria,
  va.ubicacion                                  AS ubicacion,
  va.stock_actual                               AS stock_actual,
  va.costo                                      AS costo_unitario,
  va.precio_venta                               AS precio_venta,
  (va.stock_actual * va.costo)                  AS valor_total_costo,
  (va.stock_actual * va.precio_venta)           AS valor_total_venta,
  (va.stock_actual * (va.precio_venta - va.costo)) AS margen_bruto_potencial
FROM variantes va
INNER JOIN productos  p ON p.id = va.producto_id
INNER JOIN categorias c ON c.id = p.categoria_id
INNER JOIN marcas     m ON m.id = p.marca_id
WHERE va.activo = 1
  AND p.activo  = 1;
