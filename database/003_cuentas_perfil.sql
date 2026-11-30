-- =====================================================================
-- F03 · Gestión de cuentas y perfil  (HU03.1 – HU03.4)
-- Migración 003 para MariaDB 10.11 (XAMPP).
--
-- EJECUTAR en la base de datos donde está (o va a estar) la tabla
-- `usuarios`. En el volcado `usuarios.sql` esa base se llama `usuarios`:
--   phpMyAdmin -> base `usuarios` -> pestaña SQL -> pegar y ejecutar.
-- Es la misma base que se escribe en DB_NAME de backend/Usuarios/.env.
--
-- Qué hace:
--   1. Crea la tabla `usuarios` si todavía no existe        (T03.1.2)
--   2. Si ya existía (con tus 3 usuarios de prueba), solo le agrega:
--        - zona, mano_dominante, nivel_escolar               (T03.4.3)
--        - fecha_actualizacion
--      y permite que `telefono` quede vacío (el registro pide solo
--      nombre, correo y contraseña).
--
-- Se puede ejecutar más de una vez sin problema y NO borra ni cambia
-- los usuarios existentes. Las contraseñas de prueba en texto plano
-- ("123456") se cifran solas la primera vez que inician sesión.
-- =====================================================================

SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- 1. Tabla de usuarios (base nueva)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  id_usuario          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre              VARCHAR(150) NOT NULL,
  telefono            VARCHAR(20)  DEFAULT NULL,
  correo              VARCHAR(150) NOT NULL,
  contrasena          VARCHAR(255) NOT NULL,            -- hash bcrypt (60 caracteres)
  proveedor           TINYINT(1)   NOT NULL DEFAULT 0,
  rfcempresarial      VARCHAR(13)  DEFAULT NULL,
  zona                VARCHAR(100) DEFAULT NULL,
  mano_dominante      ENUM('izquierda','derecha','ambidiestra') DEFAULT NULL,
  nivel_escolar       ENUM('preescolar','primaria','secundaria','preparatoria',
                           'universidad','posgrado','otro') DEFAULT NULL,
  fecha_registro      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion TIMESTAMP    NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_usuario),
  UNIQUE KEY correo (correo)                             -- no se repiten correos
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ---------------------------------------------------------------------
-- 2. Tabla de usuarios (base que ya la tenía): columnas nuevas
-- ---------------------------------------------------------------------
ALTER TABLE usuarios
  MODIFY COLUMN telefono VARCHAR(20) NULL DEFAULT NULL;

ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS zona VARCHAR(100) NULL DEFAULT NULL
    AFTER rfcempresarial,
  ADD COLUMN IF NOT EXISTS mano_dominante
    ENUM('izquierda','derecha','ambidiestra') NULL DEFAULT NULL
    AFTER zona,
  ADD COLUMN IF NOT EXISTS nivel_escolar
    ENUM('preescolar','primaria','secundaria','preparatoria',
         'universidad','posgrado','otro') NULL DEFAULT NULL
    AFTER mano_dominante,
  ADD COLUMN IF NOT EXISTS fecha_actualizacion
    TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP;

-- ---------------------------------------------------------------------
-- Verificación rápida (debe mostrar las columnas nuevas):
-- DESCRIBE usuarios;
-- SELECT id_usuario, nombre, correo, zona, mano_dominante, nivel_escolar FROM usuarios;
-- ---------------------------------------------------------------------
