-- =====================================================================
-- F04 · Panel de administración  (HU04.1 – HU04.5)
-- Migración 004 para la base de datos de Supabase / PostgreSQL.
--
-- Qué hace:
--   1. Agrega `usuarios.rol` ('usuario' | 'administrador')   (acceso al panel)
--   2. Agrega `tiendas.horario`                               (T04.4.3)
--   3. Realinea las secuencias de id (los datos se importaron con id fijo,
--      así que sin esto el primer INSERT puede chocar con un id existente).
--
-- Es seguro ejecutarla más de una vez. NO borra ni cambia datos existentes.
-- Ejecutar: Supabase -> SQL Editor -> pegar y ejecutar.
-- =====================================================================

-- 1. Rol del usuario ---------------------------------------------------
ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS rol TEXT NOT NULL DEFAULT 'usuario';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_usuarios_rol'
  ) THEN
    ALTER TABLE usuarios
      ADD CONSTRAINT chk_usuarios_rol CHECK (rol IN ('usuario', 'administrador'));
  END IF;
END $$;

-- 2. Horario de las tiendas -------------------------------------------
ALTER TABLE tiendas
  ADD COLUMN IF NOT EXISTS horario VARCHAR(255);

-- 3. Secuencias de id (si una columna no usa secuencia, setval recibe NULL y no hace nada)
SELECT setval(pg_get_serial_sequence('productos',  'id_producto'),  COALESCE((SELECT MAX(id_producto)  FROM productos),  1));
SELECT setval(pg_get_serial_sequence('categorias', 'id_categoria'), COALESCE((SELECT MAX(id_categoria) FROM categorias), 1));
SELECT setval(pg_get_serial_sequence('tiendas',    'id_tienda'),    COALESCE((SELECT MAX(id_tienda)    FROM tiendas),    1));
SELECT setval(pg_get_serial_sequence('etiquetas',  'id_etiqueta'),  COALESCE((SELECT MAX(id_etiqueta)  FROM etiquetas),  1));

-- 4. CREAR AL ADMINISTRADOR --------------------------------------------
--    Nadie queda como administrador automáticamente. Primero crea la cuenta
--    desde la app (Registro) y luego ejecuta, con SU correo:
--
-- UPDATE usuarios SET rol = 'administrador' WHERE correo = 'tu_correo@ejemplo.com';
--
--    Después cierra sesión y vuelve a entrar para que la app lea el nuevo rol.

-- Verificación rápida:
-- SELECT id_usuario, nombre, correo, rol FROM usuarios ORDER BY id_usuario;
