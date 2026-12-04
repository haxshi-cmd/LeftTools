-- =====================================================================
-- F09 · Favoritos  (HU09.1 – HU09.2)
-- Migración 005 para la base de datos de Supabase / PostgreSQL.
--
-- Qué hace (T09.1.2):
--   Crea la tabla `favoritos`, la relación entre usuarios y productos:
--   cada fila es "este usuario guardó este producto".
--     - La llave primaria (id_usuario, id_producto) impide guardar el
--       mismo producto dos veces.
--     - Si se elimina el usuario o el producto, sus favoritos se borran
--       solos (ON DELETE CASCADE).
--     - fecha_creacion permite mostrar primero lo más reciente.
--
-- Es seguro ejecutarla más de una vez. NO borra ni cambia datos existentes.
-- Ejecutar: Supabase -> SQL Editor -> pegar y ejecutar.
-- =====================================================================

CREATE TABLE IF NOT EXISTS favoritos (
  id_usuario     INTEGER     NOT NULL,
  id_producto    INTEGER     NOT NULL,
  fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT pk_favoritos PRIMARY KEY (id_usuario, id_producto),
  CONSTRAINT fk_favoritos_usuario FOREIGN KEY (id_usuario)
    REFERENCES usuarios (id_usuario) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_favoritos_producto FOREIGN KEY (id_producto)
    REFERENCES productos (id_producto) ON DELETE CASCADE ON UPDATE CASCADE
);

-- La llave primaria ya acelera las consultas por usuario; este índice acelera
-- el borrado en cascada cuando se elimina un producto.
CREATE INDEX IF NOT EXISTS idx_favoritos_producto ON favoritos (id_producto);

-- Sin políticas: la tabla no se puede leer desde la API pública de Supabase
-- (clave anon). El servidor de cuentas entra con DATABASE_URL (rol postgres),
-- al que esto no le afecta.
ALTER TABLE favoritos ENABLE ROW LEVEL SECURITY;

-- Verificación rápida:
-- SELECT * FROM favoritos;
-- SELECT u.correo, p.nombre, f.fecha_creacion
--   FROM favoritos f
--   JOIN usuarios  u ON u.id_usuario  = f.id_usuario
--   JOIN productos p ON p.id_producto = f.id_producto
--  ORDER BY f.fecha_creacion DESC;
