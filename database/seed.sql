-- ============================================================================
-- Ferretería POS + Ferrobot — Datos de Prueba Masivos y Creíbles (MySQL 8.0+)
--
-- Incluye:
--   - 4 usuarios (1 ADMIN Jefe, 2 VENDEDOR activos, 1 VENDEDOR baja lógica)
--   - 10 categorías, 16 marcas, 6 proveedores de la región
--   - 26 productos y 80 variantes con precios, costos, stock, mínimos y ubicación
--     (estados OK, BAJO_MINIMO, SIN_STOCK y 1 variante en baja lógica)
--   - 18 reglas de negocio y sinónimos de mostrador para el Asistente IA
--   - 5 ventas históricas confirmadas + 12 líneas de detalle + movimientos + alertas
--   - Poblamiento automático de base_conocimiento desde v_ia_catalogo_mostrador
--
-- Nota de contraseñas de desarrollo:
--   Los hashes abajo son placeholders de bcrypt para entorno DEV local;
--   el script de seed del backend los reemplazará con bcrypt.hash() al iniciar.
-- ============================================================================

USE ferreteria_pos;

-- Limpieza ordenada para permitir re-ejecutar el seed en DEV
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE base_conocimiento;
TRUNCATE TABLE reglas_de_negocio;
TRUNCATE TABLE alertas_stock;
TRUNCATE TABLE movimientos_stock;
TRUNCATE TABLE detalle_venta;
TRUNCATE TABLE ventas;
TRUNCATE TABLE variantes;
TRUNCATE TABLE productos;
TRUNCATE TABLE proveedores;
TRUNCATE TABLE marcas;
TRUNCATE TABLE categorias;
TRUNCATE TABLE usuarios;
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 1. USUARIOS (Jefe = ADMIN | Empleados = VENDEDOR)
-- ============================================================================
INSERT INTO usuarios (id, nombre, username, email, password_hash, rol, activo) VALUES
  (1, 'Valentino Martin',  'admin',  'admin@ferreteria.local',  '$2b$10$DEVPLACEHOLDERHASHADMIN000000000000000000000000000001', 'ADMIN',    1),
  (2, 'Francisco Restano', 'fran',   'fran@ferreteria.local',   '$2b$10$DEVPLACEHOLDERHASHVEND0000000000000000000000000000002', 'VENDEDOR', 1),
  (3, 'Guillermo Telli',   'guille', 'guille@ferreteria.local', '$2b$10$DEVPLACEHOLDERHASHVEND0000000000000000000000000000003', 'VENDEDOR', 1),
  (4, 'Pedro Gómez',       'pedro',  'pedro@ferreteria.local',  '$2b$10$DEVPLACEHOLDERHASHINAC0000000000000000000000000000004', 'VENDEDOR', 0);

-- ============================================================================
-- 2. CATEGORÍAS
-- ============================================================================
INSERT INTO categorias (id, nombre, descripcion, activo) VALUES
  (1,  'Fijaciones',             'Clavos, tarugos, remaches y anclajes',                1),
  (2,  'Tornillería',            'Tornillos autoperforantes, madera, bulones y tuercas', 1),
  (3,  'Herramientas manuales',  'Palas, cabos, martillos, sierras y destornilladores', 1),
  (4,  'Plomería',               'Cueritos, cabezales, teflón, llaves de paso y agua',  1),
  (5,  'Electricidad',           'Cables, cintas, módulos, térmicas y lámparas LED',    1),
  (6,  'Pinturería',             'Lijas, pinceles, rodillos y enduidos',                1),
  (7,  'Adhesivos y selladores', 'Pegamentos epoxi, cianoacrilato y siliconas',         1),
  (8,  'Abrasivos y mechas',     'Discos de corte, diamantados y mechas widia/HSS',     1),
  (9,  'Medición y seguridad',   'Cintas métricas, niveles, guantes y protección',      1),
  (10, 'Jardinería y cerrajería','Riego, bordeadoras, lubricantes y candados',          1);

-- ============================================================================
-- 3. MARCAS
-- ============================================================================
INSERT INTO marcas (id, nombre, activo) VALUES
  (1,  'Genérica',  1),
  (2,  'Bulit',     1),
  (3,  'Bahco',     1),
  (4,  'Gherardi',  1),
  (5,  'Fischer',   1),
  (6,  'Stanley',   1),
  (7,  'Tacsa',     1),
  (8,  'Jeluz',     1),
  (9,  'Sica',      1),
  (10, 'Poxipol',   1),
  (11, 'Tyrolit',   1),
  (12, 'WD-40',     1),
  (13, 'Sekur',     1),
  (14, 'Hidro 3',   1),
  (15, 'Alba',      1),
  (16, 'FV',        1);

-- ============================================================================
-- 4. PROVEEDORES
-- ============================================================================
INSERT INTO proveedores (id, razon_social, cuit, telefono, email, direccion, activo) VALUES
  (1, 'Distribuidora Paraná Bulonería S.R.L.', '30-71234567-8', '0343-422-1890', 'ventas@paranabuloneria.com.ar',  'Av. Ramírez 2410, Paraná',        1),
  (2, 'Ferretera del Litoral S.A.',            '30-70987654-3', '0343-431-5520', 'pedidos@ferreteralitoral.com.ar','Av. Almafuerte 1680, Paraná',     1),
  (3, 'Sanitarios y Agua Entre Ríos S.R.L.',   '30-71543210-9', '0343-424-7711', 'compras@sanitarioser.com.ar',    'Gualeguaychú 640, Paraná',        1),
  (4, 'Electro Centro Mayorista S.A.',         '30-71876543-2', '0342-455-3100', 'mayorista@electrocentro.com.ar', 'Av. Freyre 2890, Santa Fe',       1),
  (5, 'Pinturas y Químicos del Río S.R.L.',    '30-71444888-1', '0343-435-9040', 'pedidos@quimicosdelrio.com.ar',  'Av. Zanni 1120, Paraná',          1),
  (6, 'Abrasivos y Herramientas Rosario S.A.', '30-70666111-5', '0341-481-2200', 'ventas@abrasivosrosario.com.ar', 'Bv. Seguí 1540, Rosario',         1);

-- ============================================================================
-- 5. PRODUCTOS (26 productos de ferretería real)
-- ============================================================================
INSERT INTO productos (id, codigo_base, nombre, categoria_id, marca_id, proveedor_id, tipo_variante, descripcion, descripcion_ia, tags, imagen, activo) VALUES
  (1,  'FIJ-CLA-001', 'Clavo cabeza plana punta París', 1, 1, 1, 'measure',
       'Clavo de acero pulido para unión de madera en carpintería y obra. Cabeza plana y vástago liso.',
       'Clavo punta París de acero al carbono para carpintería, encofrados y obra general. Se comercializa por unidad según largo en pulgadas.',
       'clavo madera carpinteria obra hierro punta paris', NULL, 1),
  (2,  'TOR-AUT-014', 'Tornillo autoperforante punta mecha', 2, 2, 1, 'measure',
       'Tornillo autoperforante con punta mecha y cabeza hexagonal para fijar chapa, madera y perfiles sin perforación previa.',
       'Fijación metálica autoperforante para techos, tinglados, chapa galvanizada y perfiles estructurales livianos.',
       'tornillo autoperforante chapa techo perfil metal madera hexagonal', NULL, 1),
  (3,  'TOR-T2-015',  'Tornillo T2 punta aguja para durlock', 2, 2, 1, 'measure',
       'Tornillo negro fosfatizado punta aguja para placas de yeso, durlock, perfiles livianos y madera.',
       'Tornillo fosfatizado cabeza trompeta ideal para construcción en seco y placas de yeso sobre soleras y montantes.',
       'tornillo durlock yeso t2 aguja negro construccion seco madera', NULL, 1),
  (4,  'FIJ-TAR-002', 'Tarugo plástico con tope', 1, 5, 1, 'measure',
       'Tarugo de nylon con tope para fijaciones en mampostería, ladrillo hueco, macizo y hormigón.',
       'Anclaje de expansión en nylon con aletas antigiro para colgar cuadros, estantes, repisas y soportes en pared.',
       'tarugo taco pared ladrillo hueco colgar cuadro estante repisa fijar', NULL, 1),
  (5,  'TOR-BUL-031', 'Bulón hexagonal galvanizado con tuerca', 2, 1, 1, 'measure',
       'Bulón hexagonal de acero galvanizado rosca Whitworth con tuerca incluida para estructuras metálicas.',
       'Conjunto bulón más tuerca hexagonal resistente a la corrosión para uniones mecánicas y estructuras pesadas.',
       'bulon tornillo tuerca hierro estructura metal galvanizado rosca', NULL, 1),
  (6,  'HER-CAB-001', 'Cabo de madera para herramientas', 3, 4, 2, 'option',
       'Repuesto de cabo de madera dura estacionada para palas, martillos y mazas de obra.',
       'Mangos de madera torneada de repuesto para reemplazar cabos rotos de pala ancha, pala de punta, martillo o maza.',
       'repuesto cabo mango palo madera pala martillo maza pico roto', NULL, 1),
  (7,  'HER-PAL-002', 'Pala forjada Gherardi con cabo', 3, 4, 2, 'option',
       'Pala de acero forjado templado con cabo de madera colocado, apta para construcción y jardín.',
       'Herramienta de excavación y carga de materiales como arena, tierra, escombros y cemento en obra.',
       'pala ancha punta corazon pozo obra construccion arena tierra jardin', NULL, 1),
  (8,  'FIJ-REM-003', 'Remache de hierro para cabo de pala', 1, 1, 1, 'option',
       'Remache de hierro para sujetar y fijar cabos de madera a palas, azadas y horquillas.',
       'Fijación metálica de remachado en frío para asegurar mangos de madera en herramientas agrícolas y de obra.',
       'repuesto pala remache clavo fijar cabo mango azada', NULL, 1),
  (9,  'HER-SIE-004', 'Hoja de sierra bimetal Bahco 12 pulgadas', 3, 3, 6, 'option',
       'Hoja de sierra manual bimetal irrompible de 12 pulgadas para corte de caños, hierro y metales.',
       'Segueta flexible de acero rápido soldado para arco de sierra manual; disponible en 18 y 24 dientes por pulgada.',
       'sierrita sierra arco cortar cano hierro metal repuesto hoja segueta', NULL, 1),
  (10, 'HER-DES-005', 'Destornillador aislado Stanley', 3, 6, 2, 'option',
       'Destornillador con mango ergonómico antideslizante y punta imantada en acero cromo-vanadio.',
       'Herramienta manual aislada para ajuste de tornillos Phillips y planos en electricidad y mantenimiento general.',
       'destornillador phillips plano cruz paleta herramienta manual', NULL, 1),
  (11, 'PLO-CUE-001', 'Cuerito de goma para canilla', 4, 16, 3, 'measure',
       'Cuerito de goma de repuesto (blister x5) para reparar canillas comunes que gotean o pierden agua.',
       'Arandela de cierre en caucho sintético para válvulas de canillas tradicionales de agua fría y caliente.',
       'canilla gotera pierde agua repuesto goma cuerito valvula grifo', NULL, 1),
  (12, 'PLO-CAB-002', 'Cabezal cerámico cuarto de vuelta', 4, 16, 3, 'option',
       'Repuesto de vástago cerámico universal de 1/2 pulgada para grifería de baño o cocina.',
       'Cartucho de cierre cerámico cuarto de vuelta para eliminar pérdidas y goteos en griferías modernas.',
       'canilla griferia repuesto gotera pierde agua cierre ceramico vastago', NULL, 1),
  (13, 'PLO-TEF-003', 'Cinta de teflón alta densidad PTFE', 4, 14, 3, 'measure',
       'Cinta de PTFE alta densidad para sellar uniones roscadas de agua y evitar pérdidas en cañerías.',
       'Sellador en cinta para roscas metálicas y plásticas de instalaciones sanitarias de agua fría y caliente.',
       'teflon sellar rosca cano agua perdida gotera plomeria cinta', NULL, 1),
  (14, 'PLO-SEL-004', 'Sellador de roscas Hidro 3', 4, 14, 3, 'option',
       'Sellador en pomo para roscas de cañerías de agua y uniones sanitarias.',
       'Pasta selladora para roscas de polipropileno, bronce y hierro galvanizado que evita filtraciones.',
       'sellador cano rosca perdida agua pasta hidro3 plomeria', NULL, 1),
  (15, 'PLO-LLA-005', 'Llave de paso esférica roscada PVC', 4, 14, 3, 'measure',
       'Válvula esférica roscada de PVC para corte rápido de agua en cañerías domiciliarias.',
       'Llave de cierre esférico cuarto de vuelta en PVC de alta resistencia para líneas de agua.',
       'llave paso cortar agua cano pvc valvula esferica plomeria', NULL, 1),
  (16, 'PLO-FLE-006', 'Flexible mallado acero inoxidable', 4, 16, 3, 'measure',
       'Chicotillo flexible mallado en acero inoxidable de 1/2 pulgada para conexión de inodoro, bidet o bacha.',
       'Manguera trenzada de acero inoxidable con tuercas de bronce para instalaciones sanitarias.',
       'flexible manguera bacha inodoro bidet agua conexion chicotillo', NULL, 1),
  (17, 'PLO-FLO-007', 'Flotante con boya para tanque de agua', 4, 16, 3, 'measure',
       'Válvula flotante de bronce con boya plástica para corte automático en tanque de agua elevado.',
       'Conjunto flotante y boya para reposición de válvulas de entrada en tanques domiciliarios.',
       'flotante tanque agua boya valvula repuesto corte elevado', NULL, 1),
  (18, 'ELE-CIN-001', 'Cinta aisladora PVC Tacsa', 5, 7, 4, 'option',
       'Cinta aisladora ignífuga de PVC para empalmes y protección de cables eléctricos.',
       'Cinta eléctrica normalizada IRAM con adhesivo de alta adherencia para instalaciones domiciliarias.',
       'cinta aisladora cable electricidad empalme pvc negra blanca', NULL, 1),
  (19, 'ELE-TOM-002', 'Tomacorriente y módulo eléctrico Jeluz', 5, 8, 4, 'option',
       'Módulos tomacorriente 10A/20A e interruptores línea Verona para bastidor domiciliario.',
       'Componentes modulares de instalación eléctrica domiciliaria con bornes protegidos normalizados.',
       'enchufe toma tomacorriente punto llave luz pared electricidad', NULL, 1),
  (20, 'ELE-TER-003', 'Llave térmica bipolar curva C Sica', 5, 9, 4, 'measure',
       'Interruptor termomagnético bipolar curva C para tablero eléctrico domiciliario.',
       'Protección magnetotérmica contra sobrecargas y cortocircuitos en circuitos de iluminación y tomas.',
       'termica disyuntor tablero luz electricidad corte llave bipolar', NULL, 1),
  (21, 'ELE-CAB-004', 'Cable unipolar normalizado IRAM (por metro)', 5, 9, 4, 'measure',
       'Cable unipolar de cobre flexible normalizado IRAM para instalaciones eléctricas domiciliarias.',
       'Conductor unipolar antillama de cobre electrolítico vendido por metro según sección en milímetros cuadrados.',
       'cable electricidad instalacion cobre metro unipolar luz', NULL, 1),
  (22, 'ELE-LED-005', 'Lámpara LED rosca E27', 5, 9, 4, 'option',
       'Foco LED bajo consumo con rosca común E27 disponible en luz fría y luz cálida.',
       'Iluminación LED de alta eficiencia y larga vida útil para portalámparas estándar E27.',
       'foco lampara led luz fria calida blanca bombitas iluminacion', NULL, 1),
  (23, 'PIN-LIJ-001', 'Lija en hoja (agua y madera)', 6, 11, 5, 'measure',
       'Hoja de lija abrasiva al agua o para madera en distintos granos de desbaste y terminación.',
       'Pliego abrasivo para preparación de paredes, carpintería, masilla y superficies metálicas.',
       'lija lijar pared madera auto metal grano fino grueso desbaste', NULL, 1),
  (24, 'PIN-PIN-002', 'Pincel y rodillo para pintura', 6, 15, 5, 'option',
       'Pinceles de cerda y rodillos antigota aptos para látex, esmalte sintético y paredes interiores.',
       'Accesorios de aplicación de pintura para obra, terminaciones finas y paredes al látex.',
       'pincel brocha rodillo pintar pared techo madera latex esmalte', NULL, 1),
  (25, 'ADH-PEG-001', 'Adhesivos y selladores (Poxipol / Silicona / Enduido)', 7, 10, 5, 'option',
       'Soluciones para pegar metal, plástico, madera, sellar vidrios/sanitarios y tapar agujeros en pared.',
       'Línea de adhesivos bicomponentes, selladores siliconados antihongos y masillas para reparación rápida.',
       'pegamento metal plastico silicona sellador vidrio bano enduido agujero grieta pared', NULL, 1),
  (26, 'ABR-DIS-001', 'Discos para amoladora y mechas de taladro', 8, 11, 6, 'option',
       'Consumibles para amoladora angular de 115mm (corte metal/pared) y mechas widia/HSS para taladro.',
       'Discos abrasivos y diamantados para amoladora 4 1/2 pulgadas y brocas para perforar mampostería o acero.',
       'amoladora moladora disco cortar hierro metal pared ladrillo broca mecha taladro agujerear', NULL, 1);

-- ============================================================================
-- 6. VARIANTES (80 variantes — precios, costos, stock, mínimos y ubicación)
-- ============================================================================
INSERT INTO variantes (id, producto_id, sku, atributo, orden, precio_venta, costo, stock_actual, stock_minimo, ubicacion, tags_extra, activo) VALUES
  -- 1. Clavo cabeza plana (5 variantes)
  (1,  1, 'CLV-100', '1"',      25.40,   14.00,    8.00, 480, 200, 'Pasillo 2 - Cajón 6',  '1 pulgada chico',   1),
  (2,  1, 'CLV-150', '1 1/2"',  38.10,   19.00,   11.00, 320, 200, 'Pasillo 2 - Cajón 7',  '1.5 pulgada',       1),
  (3,  1, 'CLV-200', '2"',      50.80,   24.00,   14.00, 150, 200, 'Pasillo 2 - Cajón 8',  '2 pulgadas',        1), -- BAJO_MINIMO
  (4,  1, 'CLV-250', '2 1/2"',  63.50,   31.00,   18.50,  96, 150, 'Pasillo 2 - Cajón 9',  '2.5 pulgadas',      1), -- BAJO_MINIMO
  (5,  1, 'CLV-300', '3"',      76.20,   38.00,   22.00,   0, 150, 'Pasillo 2 - Cajón 10', '3 pulgadas grande', 1), -- SIN_STOCK

  -- 2. Tornillo autoperforante punta mecha (5 variantes)
  (6,  2, 'TAP-081', '8 × 1"',  25.00,   45.00,   26.00, 640, 200, 'Pasillo 2 - Cajón 1',  '8x1',  1),
  (7,  2, 'TAP-082', '8 × 2"',  51.00,   62.00,   36.00, 410, 200, 'Pasillo 2 - Cajón 1',  '8x2',  1),
  (8,  2, 'TAP-102', '10 × 2"', 51.50,   78.00,   46.00,  88, 150, 'Pasillo 2 - Cajón 2',  '10x2', 1), -- BAJO_MINIMO
  (9,  2, 'TAP-103', '10 × 3"', 76.00,   96.00,   58.00,  54, 150, 'Pasillo 2 - Cajón 2',  '10x3', 1), -- BAJO_MINIMO
  (10, 2, 'TAP-124', '12 × 4"',102.00,  148.00,   90.00,   0, 100, 'Pasillo 2 - Cajón 3',  '12x4', 1), -- SIN_STOCK

  -- 3. Tornillo T2 punta aguja durlock (3 variantes)
  (11, 3, 'TT2-610', '6 × 1" (caja x100)',    25.40, 4200.00, 2600.00, 30, 10, 'Pasillo 2 - Cajón 3', '6x1 caja 100', 1),
  (12, 3, 'TT2-615', '6 × 1 1/2" (caja x100)',38.10, 4900.00, 3050.00, 18, 10, 'Pasillo 2 - Cajón 3', '6x1.5 caja',   1),
  (13, 3, 'TT2-620', '6 × 2" (caja x100)',    50.80, 5600.00, 3500.00,  8, 10, 'Pasillo 2 - Cajón 3', '6x2 caja',     1), -- BAJO_MINIMO

  -- 4. Tarugo plástico con tope (4 variantes)
  (14, 4, 'TAR-006', '6 mm',   6.00,   15.00,    8.00, 1240, 500, 'Pasillo 2 - Cajón 4', 'n6 6mm cuadro',    1),
  (15, 4, 'TAR-008', '8 mm',   8.00,   20.00,   11.00,  980, 500, 'Pasillo 2 - Cajón 4', 'n8 8mm estante',   1),
  (16, 4, 'TAR-010', '10 mm', 10.00,   28.00,   16.00,  470, 500, 'Pasillo 2 - Cajón 5', 'n10 10mm soporte', 1), -- BAJO_MINIMO
  (17, 4, 'TAR-012', '12 mm', 12.00,   38.00,   22.00,  260, 300, 'Pasillo 2 - Cajón 5', 'n12 12mm pesado',  1), -- BAJO_MINIMO

  -- 5. Bulón hexagonal galvanizado con tuerca (4 variantes)
  (18, 5, 'BUL-51615', '5/16" × 1 1/2"', 38.10,  360.00,  210.00, 180,  80, 'Pasillo 2 - Cajón 11', '5/16', 1),
  (19, 5, 'BUL-51620', '5/16" × 2"',     50.80,  410.00,  240.00, 110,  80, 'Pasillo 2 - Cajón 11', '5/16', 1),
  (20, 5, 'BUL-3820',  '3/8" × 2"',      50.90,  450.00,  270.00, 120,  60, 'Pasillo 2 - Cajón 12', '3/8',  1),
  (21, 5, 'BUL-3830',  '3/8" × 3"',      76.20,  590.00,  350.00,  40,  60, 'Pasillo 2 - Cajón 12', '3/8',  1), -- BAJO_MINIMO

  -- 6. Cabo de madera para herramientas (4 variantes)
  (22, 6, 'PAL-001', 'Pala ancha 1.20m',               1.00, 6500.00, 4100.00, 14,  6, 'Pasillo 1 - Estante A', 'pala ancha largo',        1),
  (23, 6, 'PAL-002', 'Pala de punta con empuñadura D', 2.00, 7900.00, 4950.00,  9,  6, 'Pasillo 1 - Estante A', 'pala punta manija d',     1),
  (24, 6, 'PAL-006', 'Martillo galponero 33cm',        3.00, 3200.00, 1950.00, 12,  6, 'Pasillo 1 - Estante A', 'martillo galponero una',  1),
  (25, 6, 'PAL-007', 'Maza / pico 90cm',               4.00, 5800.00, 3600.00,  7,  5, 'Pasillo 1 - Estante A', 'maza pico obra',          1),

  -- 7. Pala forjada Gherardi con cabo (2 variantes)
  (26, 7, 'PAL-004', 'Pala ancha forjada',         1.00, 34500.00, 23500.00, 6, 4, 'Pasillo 1 - Estante A', 'pala ancha arena', 1),
  (27, 7, 'PAL-005', 'Pala de punta corazón',      2.00, 32900.00, 22400.00, 4, 4, 'Pasillo 1 - Estante A', 'pala punta pozo',  1), -- BAJO_MINIMO

  -- 8. Remache de hierro para cabo de pala (2 variantes)
  (28, 8, 'PAL-003', 'Bolsa x10 unidades', 1.00, 1800.00, 1050.00, 25, 10, 'Pasillo 1 - Estante B', 'bolsa 10', 1),
  (29, 8, 'PAL-008', 'Bolsa x50 unidades', 2.00, 7400.00, 4400.00,  6,  4, 'Pasillo 1 - Estante B', 'bolsa 50', 1),

  -- 9. Hoja de sierra bimetal Bahco (2 variantes)
  (30, 9, 'CON-005', '24 dientes (metales finos)', 24.00, 3600.00, 2250.00, 26, 10, 'Pasillo 6 - Estante B', '24d metal cano', 1),
  (31, 9, 'CON-006', '18 dientes (corte rápido)',  18.00, 3600.00, 2250.00, 15, 10, 'Pasillo 6 - Estante B', '18d hierro',     1),

  -- 10. Destornillador aislado Stanley (3 variantes)
  (32, 10, 'DES-PH1', 'Phillips PH1 × 100mm', 1.00, 6400.00, 4000.00, 11, 5, 'Pasillo 1 - Estante D', 'phillips cruz chico', 1),
  (33, 10, 'DES-PH2', 'Phillips PH2 × 125mm', 2.00, 7200.00, 4500.00,  9, 5, 'Pasillo 1 - Estante D', 'phillips cruz mediano', 1),
  (34, 10, 'DES-PL5', 'Plano 5.5 × 125mm',    3.00, 6800.00, 4250.00,  4, 5, 'Pasillo 1 - Estante D', 'plano paleta',        1), -- BAJO_MINIMO

  -- 11. Cuerito de goma para canilla (2 variantes)
  (35, 11, 'PLO-001', '1/2" (blister x5)', 12.70, 1500.00,  800.00, 40, 15, 'Pasillo 3 - Estante A', 'media pulgada',    1),
  (36, 11, 'PLO-011', '3/4" (blister x5)', 19.05, 1800.00,  950.00, 22, 10, 'Pasillo 3 - Estante A', 'tres cuartos',     1),

  -- 12. Cabezal cerámico cuarto de vuelta (2 variantes)
  (37, 12, 'PLO-002', '1/2" paso estándar (izquierdo)', 1.00, 8900.00, 5600.00, 11, 6, 'Pasillo 3 - Estante A', 'izquierdo agua fria',    1),
  (38, 12, 'PLO-012', '1/2" paso estándar (derecho)',   2.00, 8900.00, 5600.00,  8, 6, 'Pasillo 3 - Estante A', 'derecho agua caliente',  1),

  -- 13. Cinta de teflón alta densidad (2 variantes)
  (39, 13, 'PLO-003', '1/2" × 10m', 12.70, 1600.00,  900.00, 50, 20, 'Pasillo 3 - Estante A', 'media 10m', 1),
  (40, 13, 'PLO-013', '3/4" × 20m', 19.05, 2900.00, 1700.00, 28, 15, 'Pasillo 3 - Estante A', '3/4 20m',   1),

  -- 14. Sellador de roscas Hidro 3 (2 variantes)
  (41, 14, 'PLO-004', 'Pomo 50cc (agua)',  50.00, 4800.00, 3000.00, 16, 8, 'Pasillo 3 - Estante B', '50cc agua', 1),
  (42, 14, 'PLO-014', 'Pomo 125cc (agua)',125.00, 8900.00, 5700.00,  7, 6, 'Pasillo 3 - Estante B', '125cc agua', 1),

  -- 15. Llave de paso esférica PVC (2 variantes)
  (43, 15, 'PLO-005', '1/2"', 12.70, 5400.00, 3300.00, 13, 6, 'Pasillo 3 - Estante B', 'media pulgada', 1),
  (44, 15, 'PLO-015', '3/4"', 19.05, 6800.00, 4200.00,  9, 6, 'Pasillo 3 - Estante B', 'tres cuartos',  1),

  -- 16. Flexible mallado acero inoxidable (3 variantes)
  (45, 16, 'PLO-016', '1/2" × 30cm', 30.00, 5400.00, 3300.00, 14, 8, 'Pasillo 3 - Estante C', '30cm bacha',   1),
  (46, 16, 'PLO-006', '1/2" × 40cm', 40.00, 6200.00, 3800.00, 19, 8, 'Pasillo 3 - Estante C', '40cm inodoro', 1),
  (47, 16, 'PLO-017', '1/2" × 50cm', 50.00, 7100.00, 4400.00,  5, 8, 'Pasillo 3 - Estante C', '50cm largo',   1), -- BAJO_MINIMO

  -- 17. Flotante con boya para tanque de agua (2 variantes)
  (48, 17, 'PLO-007', '1/2" bronce con boya', 12.70,  9500.00, 6100.00,  0, 5, 'Pasillo 3 - Estante D', '1/2 tanque', 1), -- SIN_STOCK
  (49, 17, 'PLO-018', '3/4" bronce con boya', 19.05, 12400.00, 8100.00,  4, 4, 'Pasillo 3 - Estante D', '3/4 tanque', 1), -- BAJO_MINIMO

  -- 18. Cinta aisladora PVC Tacsa (3 variantes)
  (50, 18, 'ELE-001', 'Negra 20m',  20.00, 2400.00, 1450.00, 45, 15, 'Pasillo 4 - Estante A', 'negra 20m',  1),
  (51, 18, 'ELE-011', 'Negra 10m',  10.00, 1500.00,  900.00, 34, 15, 'Pasillo 4 - Estante A', 'negra 10m',  1),
  (52, 18, 'ELE-012', 'Blanca 20m', 20.50, 2500.00, 1500.00, 12, 10, 'Pasillo 4 - Estante A', 'blanca 20m', 1),

  -- 19. Tomacorriente y módulo eléctrico Jeluz (3 variantes)
  (53, 19, 'ELE-002', 'Tomacorriente doble 10A', 1.00, 4100.00, 2500.00, 28, 10, 'Pasillo 4 - Estante B', 'enchufe doble 10a', 1),
  (54, 19, 'ELE-013', 'Tomacorriente 20A',       2.00, 4600.00, 2850.00, 15,  8, 'Pasillo 4 - Estante B', 'enchufe aire 20a',  1),
  (55, 19, 'ELE-014', 'Tecla punto simple',      3.00, 2200.00, 1300.00, 32, 12, 'Pasillo 4 - Estante B', 'interruptor tecla', 1),

  -- 20. Llave térmica bipolar Sica (3 variantes)
  (56, 20, 'ELE-015', '16A bipolar', 16.00, 11200.00, 7200.00,  8, 5, 'Pasillo 4 - Estante C', '16 amperes', 1),
  (57, 20, 'ELE-003', '20A bipolar', 20.00, 11800.00, 7600.00, 10, 5, 'Pasillo 4 - Estante C', '20 amperes', 1),
  (58, 20, 'ELE-016', '25A bipolar', 25.00, 12900.00, 8300.00,  3, 5, 'Pasillo 4 - Estante C', '25 amperes', 1), -- BAJO_MINIMO

  -- 21. Cable unipolar normalizado IRAM (3 variantes)
  (59, 21, 'ELE-017', '1.5 mm celeste (x metro)', 1.50,  780.00,  490.00, 220, 100, 'Pasillo 4 - Bobinas', '1.5mm iluminacion', 1),
  (60, 21, 'ELE-004', '2.5 mm celeste (x metro)', 2.50, 1150.00,  740.00, 180, 100, 'Pasillo 4 - Bobinas', '2.5mm tomas',       1),
  (61, 21, 'ELE-018', '4.0 mm marrón (x metro)',  4.00, 1850.00, 1200.00,  75,  80, 'Pasillo 4 - Bobinas', '4mm aire',          1), -- BAJO_MINIMO

  -- 22. Lámpara LED rosca E27 (3 variantes)
  (62, 22, 'ELE-006', '12W luz fría',   12.00, 2800.00, 1650.00, 35, 15, 'Pasillo 4 - Estante A', '12w fria blanca',   1),
  (63, 22, 'ELE-019', '12W luz cálida', 12.50, 2800.00, 1650.00, 20, 15, 'Pasillo 4 - Estante A', '12w calida amarilla', 1),
  (64, 22, 'ELE-020', '15W luz fría',   15.00, 3600.00, 2150.00, 14, 10, 'Pasillo 4 - Estante A', '15w fria potente',  1),

  -- 23. Lija en hoja (3 variantes)
  (65, 23, 'PIN-002', 'Madera grano 80 (gruesa)',  80.00,  800.00,  420.00, 55, 25, 'Pasillo 5 - Estante A', 'madera 80 gruesa', 1),
  (66, 23, 'PIN-011', 'Agua grano 120 (media)',   120.00,  900.00,  480.00, 48, 25, 'Pasillo 5 - Estante A', 'agua 120 pared',   1),
  (67, 23, 'PIN-001', 'Agua grano 180 (fina)',    180.00,  950.00,  510.00, 60, 25, 'Pasillo 5 - Estante A', 'agua 180 fina',    1),

  -- 24. Pincel y rodillo para pintura (3 variantes)
  (68, 24, 'PIN-012', 'Pincel N°15 cerda blanca',        15.00, 3400.00, 2050.00, 21, 10, 'Pasillo 5 - Estante B', 'pincel 15',      1),
  (69, 24, 'PIN-003', 'Pincel N°20 cerda blanca',        20.00, 4300.00, 2600.00, 17, 10, 'Pasillo 5 - Estante B', 'pincel 20',      1),
  (70, 24, 'PIN-004', 'Rodillo lana sintética 22cm',     22.00, 7600.00, 4800.00, 11,  6, 'Pasillo 5 - Estante B', 'rodillo 22cm',   1),

  -- 25. Adhesivos y selladores (4 variantes)
  (71, 25, 'ADH-001', 'Poxipol 10 min gris 21g',          1.00, 6400.00, 4100.00, 20, 10, 'Mostrador - Estante 1', 'poxipol metal soldadura fria', 1),
  (72, 25, 'ADH-002', 'La Gotita instantáneo 2ml',        2.00, 2900.00, 1750.00, 32, 15, 'Mostrador - Estante 1', 'gotita cianoacrilato rapido',  1),
  (73, 25, 'ADH-003', 'Silicona acética transp. 280ml',   3.00, 5900.00, 3700.00, 15,  8, 'Pasillo 5 - Estante C', 'silicona vidrio bano bacha',   1),
  (74, 25, 'PIN-005', 'Enduido plástico interior 1kg',    4.00, 5200.00, 3250.00, 14,  8, 'Pasillo 5 - Estante C', 'enduido masilla agujero pared', 1),

  -- 26. Discos para amoladora y mechas de taladro (6 variantes, 1 inactiva de muestra)
  (75, 26, 'CON-001', 'Disco corte fino metal 115mm',       1.00, 1950.00, 1150.00, 50, 20, 'Pasillo 6 - Estante A', 'disco metal hierro 115 4 1/2', 1),
  (76, 26, 'CON-002', 'Disco diamantado pared 115mm',       2.00, 8400.00, 5400.00, 12,  8, 'Pasillo 6 - Estante A', 'disco pared ladrillo hormigon', 1),
  (77, 26, 'CON-003', 'Mecha widia pared 8mm',              3.00, 3100.00, 1850.00, 21, 10, 'Pasillo 6 - Estante B', 'mecha broca pared 8mm',         1),
  (78, 26, 'CON-004', 'Mecha acero rápido HSS 6mm',         4.00, 2700.00, 1600.00, 19, 10, 'Pasillo 6 - Estante B', 'mecha broca metal hierro 6mm',  1),
  (79, 26, 'CON-007', 'Mecha widia pared 6mm',              5.00, 2600.00, 1550.00,  7, 10, 'Pasillo 6 - Estante B', 'mecha broca pared 6mm',         1), -- BAJO_MINIMO
  (80, 26, 'CON-OLD', 'Disco desbaste 180mm (discontinuo)', 6.00, 3500.00, 2100.00,  0,  0, 'Depósito',              'discontinuo baja logica',       0); -- BAJA_LOGICA

-- ============================================================================
-- 7. REGLAS DE NEGOCIO Y SINÓNIMOS DE MOSTRADOR (Para Ferrobot / Secuencia §4.3)
-- ============================================================================
INSERT INTO reglas_de_negocio (id, tipo, termino, correccion, activa) VALUES
  (1,  'SINONIMO', 'moladora',  'amoladora',                              1),
  (2,  'SINONIMO', 'palo',      'cabo, mango',                            1),
  (3,  'SINONIMO', 'mango',     'cabo',                                   1),
  (4,  'SINONIMO', 'fierro',    'hierro, metal',                          1),
  (5,  'SINONIMO', 'gotera',    'cuerito, canilla, teflon, sellador',     1),
  (6,  'SINONIMO', 'pierde',    'gotera, cuerito, teflon, sellador',      1),
  (7,  'SINONIMO', 'enchufe',   'tomacorriente',                          1),
  (8,  'SINONIMO', 'foco',      'lampara, led',                           1),
  (9,  'SINONIMO', 'bombita',   'lampara, led',                           1),
  (10, 'SINONIMO', 'broca',     'mecha',                                  1),
  (11, 'SINONIMO', 'sierrita',  'sierra, segueta',                        1),
  (12, 'SINONIMO', 'pegar',     'pegamento, adhesivo, poxipol',           1),
  (13, 'SINONIMO', 'agujero',   'enduido, tarugo, mecha',                 1),
  (14, 'SINONIMO', 'taco',      'tarugo',                                 1),
  (15, 'JERGA',    'chicotillo','flexible, manguera',                     1),
  (16, 'REGLA',    'maquina_vs_accesorio', 'Si el cliente pide una máquina eléctrica (ej. amoladora o taladro) y solo hay discos o mechas, responder que no tenemos la máquina.', 1),
  (17, 'REGLA',    'sin_inventar',         'Responder únicamente con productos, precios y stock reales de la base de datos. Nunca inventar valores.', 1),
  (18, 'REGLA',    'sin_facturacion',      'El sistema emite comprobante interno de mostrador (remito no fiscal), nunca facturas fiscales AFIP.', 1);

-- ============================================================================
-- 8. VENTAS HISTÓRICAS + DETALLE (Para poblar el Reporte de Ventas por Período)
-- ============================================================================
INSERT INTO ventas (id, numero_remito, fecha, usuario_id, forma_pago, total, estado, observaciones) VALUES
  (1, 'REM-000001', '2026-11-26 09:40:00', 2, 'EFECTIVO',      12300.00, 'CONFIRMADA', 'Mostrador mañana'),
  (2, 'REM-000002', '2026-11-27 11:15:00', 3, 'TRANSFERENCIA', 36300.00, 'CONFIRMADA', NULL),
  (3, 'REM-000003', '2026-11-28 16:05:00', 2, 'TARJETA',       25600.00, 'CONFIRMADA', NULL),
  (4, 'REM-000004', '2026-11-29 10:20:00', 1, 'EFECTIVO',      16200.00, 'CONFIRMADA', 'Cliente habitual'),
  (5, 'REM-000005', '2026-11-30 18:10:00', 2, 'TRANSFERENCIA', 14350.00, 'CONFIRMADA', NULL);

INSERT INTO detalle_venta (id, venta_id, variante_id, cantidad, precio_unitario, subtotal) VALUES
  -- Venta 1: 12300.00
  (1,  1, 75,  2,  1950.00,  3900.00), -- 2x Disco corte fino metal 115mm
  (2,  1, 76,  1,  8400.00,  8400.00), -- 1x Disco diamantado pared 115mm
  -- Venta 2: 36300.00
  (3,  2, 26,  1, 34500.00, 34500.00), -- 1x Pala ancha forjada
  (4,  2, 28,  1,  1800.00,  1800.00), -- 1x Remache bolsa x10
  -- Venta 3: 25600.00
  (5,  3, 57,  1, 11800.00, 11800.00), -- 1x Térmica 20A bipolar
  (6,  3, 60, 10,  1150.00, 11500.00), -- 10m Cable 2.5mm celeste
  (7,  3, 50,  1,  2300.00,  2300.00), -- 1x Cinta aisladora (precio histórico congelado D-20!)
  -- Venta 4: 16200.00
  (8,  4, 37,  1,  8900.00,  8900.00), -- 1x Cabezal cerámico 1/2
  (9,  4, 39,  2,  1600.00,  3200.00), -- 2x Cinta teflón 1/2
  (10, 4, 53,  1,  4100.00,  4100.00), -- 1x Tomacorriente doble 10A
  -- Venta 5: 14350.00 (6500 + 6400 + 800 + 350 + 300 = 14350)
  (11, 5, 22,  1,  6500.00,  6500.00), -- 1x Cabo pala ancha 1.20m
  (12, 5, 71,  1,  6400.00,  6400.00), -- 1x Poxipol 10 min
  (13, 5, 65,  1,   800.00,   800.00), -- 1x Lija madera grano 80
  (14, 5, 1,  25,    14.00,   350.00), -- 25x Clavo 1"
  (15, 5, 14, 20,    15.00,   300.00); -- 20x Tarugo 6mm

-- ============================================================================
-- 9. MOVIMIENTOS DE STOCK (Trazabilidad: ingresos, egresos por venta, ajustes)
-- ============================================================================
INSERT INTO movimientos_stock (id, variante_id, usuario_id, tipo, cantidad, stock_anterior, stock_posterior, motivo, venta_id, fecha) VALUES
  (1,  75, 1, 'INGRESO', 60,   0,  60, 'Compra inicial a Abrasivos y Herramientas Rosario', NULL, '2026-11-20 08:30:00'),
  (2,  26, 1, 'INGRESO',  7,   0,   7, 'Compra inicial a Ferretera del Litoral',            NULL, '2026-11-20 09:00:00'),
  (3,  75, 2, 'EGRESO',   2,  52,  50, 'Venta mostrador REM-000001',                           1, '2026-11-26 09:40:00'),
  (4,  76, 2, 'EGRESO',   1,  13,  12, 'Venta mostrador REM-000001',                           1, '2026-11-26 09:40:00'),
  (5,  26, 3, 'EGRESO',   1,   7,   6, 'Venta mostrador REM-000002',                           2, '2026-11-27 11:15:00'),
  (6,  28, 3, 'EGRESO',   1,  26,  25, 'Venta mostrador REM-000002',                           2, '2026-11-27 11:15:00'),
  (7,  57, 2, 'EGRESO',   1,  11,  10, 'Venta mostrador REM-000003',                           3, '2026-11-28 16:05:00'),
  (8,  60, 2, 'EGRESO',  10, 190, 180, 'Venta mostrador REM-000003',                           3, '2026-11-28 16:05:00'),
  (9,  50, 2, 'EGRESO',   1,  46,  45, 'Venta mostrador REM-000003',                           3, '2026-11-28 16:05:00'),
  (10, 37, 1, 'EGRESO',   1,  12,  11, 'Venta mostrador REM-000004',                           4, '2026-11-29 10:20:00'),
  (11, 48, 1, 'AJUSTE',   2,   2,   0, 'Ajuste manual por recuento físico (rotura boya)',   NULL, '2026-11-29 14:00:00'),
  (12, 22, 2, 'EGRESO',   1,  15,  14, 'Venta mostrador REM-000005',                           5, '2026-11-30 18:10:00');

-- ============================================================================
-- 10. ALERTAS DE STOCK (Pendientes y atendidas para panel del Administrador)
-- ============================================================================
INSERT INTO alertas_stock (id, variante_id, stock_al_disparar, stock_minimo_ref, estado, fecha_creacion, fecha_resolucion, atendida_por) VALUES
  (1,  5,   0, 150, 'PENDIENTE', '2026-11-25 17:00:00', NULL,                  NULL), -- Clavo 3" sin stock
  (2, 10,   0, 100, 'PENDIENTE', '2026-11-26 12:10:00', NULL,                  NULL), -- Autoperforante 12x4 sin stock
  (3, 48,   0,   5, 'PENDIENTE', '2026-11-29 14:00:00', NULL,                  NULL), -- Flotante 1/2 sin stock
  (4,  3, 150, 200, 'PENDIENTE', '2026-11-28 11:30:00', NULL,                  NULL), -- Clavo 2" bajo mínimo
  (5, 58,   3,   5, 'PENDIENTE', '2026-11-29 16:45:00', NULL,                  NULL), -- Térmica 25A bajo mínimo
  (6, 79,   7,  10, 'PENDIENTE', '2026-11-30 10:15:00', NULL,                  NULL), -- Mecha widia 6mm bajo mínimo
  (7, 26,   3,   4, 'ATENDIDA',  '2026-11-18 15:00:00', '2026-11-20 09:05:00', 1);    -- Pala ancha repuesta

-- ============================================================================
-- 11. BASE DE CONOCIMIENTO (Texto consolidado 1:1 por variante activa)
--     Los embeddings se generan offline con Ollama (ej. nomic-embed-text)
--     y se guardan en embedding_json sin depender de servicios en la nube.
-- ============================================================================
INSERT INTO base_conocimiento (variante_id, texto_contexto, embedding_json, modelo_embedding)
SELECT
  variante_id,
  CONCAT(
    sku, ' | ',
    nombre_producto, ' — ', atributo,
    ' | Marca: ', marca,
    ' | Categoría: ', categoria,
    ' | Ubicación: ', ubicacion,
    ' | Palabras clave: ', tags_busqueda,
    ' | Descripción: ', COALESCE(descripcion_ia, descripcion, '')
  ) AS texto_contexto,
  NULL AS embedding_json,
  NULL AS modelo_embedding
FROM v_ia_catalogo_mostrador;

