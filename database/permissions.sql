-- ============================================================================
-- Ferretería POS + Ferrobot — Usuarios y Permisos de Mínimo Privilegio (MySQL)
--
-- Objetivo de seguridad (Defensa en Profundidad contra Prompt Injection):
--   1. `ferrobot_app`: usado por el backend transaccional (POS, ABM, reportes).
--      No tiene DDL (ni DROP, ni ALTER, ni GRANT).
--   2. `ferrobot_ia`: usado EXCLUSIVAMENTE por el módulo del Asistente IA.
--      Solo tiene SELECT sobre la vista pública `v_ia_catalogo_mostrador`,
--      `reglas_de_negocio` y `base_conocimiento`.
--      Físicamente NO PUEDE leer `usuarios`, `ventas`, `proveedores` ni `variantes.costo`.
--
-- Nota: cambiar las contraseñas antes de usar fuera de localhost y guardarlas en `.env`.
-- ============================================================================

-- 1. Usuario del Backend principal (lectura/escritura de datos, sin DDL)
CREATE USER IF NOT EXISTS 'ferrobot_app'@'localhost' IDENTIFIED BY 'CAMBIAR_EN_ENV_APP';
CREATE USER IF NOT EXISTS 'ferrobot_app'@'%'         IDENTIFIED BY 'CAMBIAR_EN_ENV_APP';

GRANT SELECT, INSERT, UPDATE
  ON ferreteria_pos.*
  TO 'ferrobot_app'@'localhost', 'ferrobot_app'@'%';

-- No otorgamos DELETE global porque el sistema usa bajas lógicas (activo = 0).
-- Si el backend necesita limpiar alertas o detalles temporales, otorgar DELETE puntual.

-- 2. Usuario aislado de SOLO LECTURA para el módulo de IA (Anti Prompt Injection)
CREATE USER IF NOT EXISTS 'ferrobot_ia'@'localhost' IDENTIFIED BY 'CAMBIAR_EN_ENV_IA';
CREATE USER IF NOT EXISTS 'ferrobot_ia'@'%'         IDENTIFIED BY 'CAMBIAR_EN_ENV_IA';

REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'ferrobot_ia'@'localhost';
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'ferrobot_ia'@'%';

GRANT SELECT ON ferreteria_pos.v_ia_catalogo_mostrador TO 'ferrobot_ia'@'localhost', 'ferrobot_ia'@'%';
GRANT SELECT ON ferreteria_pos.reglas_de_negocio       TO 'ferrobot_ia'@'localhost', 'ferrobot_ia'@'%';
GRANT SELECT ON ferreteria_pos.base_conocimiento       TO 'ferrobot_ia'@'localhost', 'ferrobot_ia'@'%';

FLUSH PRIVILEGES;
