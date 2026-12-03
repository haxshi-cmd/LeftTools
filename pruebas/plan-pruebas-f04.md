# Plan de pruebas · F04 Panel de administración

## Preparación (una sola vez)
1. Ejecutar `database/004_panel_admin.sql` en el SQL Editor de Supabase.
2. Crear una cuenta desde la app y convertirla en administradora:
   `UPDATE usuarios SET rol = 'administrador' WHERE correo = 'tu_correo@ejemplo.com';`
3. `backend/.env` debe tener `DATABASE_URL` y el **mismo** `JWT_SECRET` que `backend/Usuarios/.env`.
4. `cd backend && npm install` (agrega `jsonwebtoken`), luego `npm start` (puerto 3000) y, en otra terminal, `cd backend/Usuarios && npm start` (puerto 4000).
5. `cd frontend-react && npm run dev`. Cerrar sesión y volver a entrar para que la app lea el rol.

## Acceso
| # | Prueba | Resultado esperado |
|---|--------|--------------------|
| A1 | Abrir `#/admin` sin sesión | Aviso «solo para administradores» con botón de iniciar sesión |
| A2 | Abrir `#/admin` con usuario normal | «No tienes permisos de administrador»; el enlace «Administración» no aparece en el encabezado |
| A3 | Con administrador | Aparece «Administración» en el encabezado y abre el panel |
| A4 | Llamar `GET /api/admin/productos` sin token / con token de usuario normal | 401 / 403 |

## HU04.1 · Registrar productos
| # | Prueba | Resultado esperado |
|---|--------|--------------------|
| P1 | Productos → «Registrar producto», dejar todo vacío y guardar | Errores en nombre, categoría, precio y existencias; el foco va al primero |
| P2 | Precio `0`, `-5`, `1.999`, `abc` | Error de precio |
| P3 | Estado «Activo» con existencias 0 / «Agotado» con existencias > 0 | Error de combinación (también en el servidor) |
| P4 | Imagen `ftp://x` | Error de dirección |
| P5 | Registrar un producto válido (con etiquetas y tiendas) | Mensaje «Producto registrado. Ya aparece en el catálogo» con enlace a su ficha |
| P6 | Ir al inicio (`#/`) | El producto aparece en «Nuestros productos» y su categoría en el menú |

## HU04.2 · Editar y eliminar
| # | Prueba | Resultado esperado |
|---|--------|--------------------|
| E1 | «Editar» un producto | El formulario carga todos sus datos, etiquetas y tiendas |
| E2 | Cambiar nombre y categoría y guardar | La lista y el catálogo muestran el cambio |
| E3 | Marcar «Inactivo» | Desaparece del catálogo y su ficha responde «no encontrado» |
| E4 | «Eliminar» → cancelar / aceptar | Cancelar no hace nada; aceptar lo quita de la lista y del catálogo |

## HU04.3 · Categorías
| # | Prueba | Resultado esperado |
|---|--------|--------------------|
| C1 | Crear categoría nueva | Aparece en la tabla y en el selector del formulario de producto |
| C2 | Crear otra con el mismo nombre (aunque cambien mayúsculas) | Error «Ya existe una categoría con ese nombre» |
| C3 | Editar nombre de una categoría con productos | Los productos siguen asociados y muestran el nombre nuevo |
| C4 | Eliminar una categoría con productos | Se rechaza e indica cuántos productos tiene |
| C5 | Eliminar una categoría vacía | Se elimina |
| C6 | Desactivar una categoría con productos | Sus productos dejan de verse en el catálogo (el formulario lo advierte) |

## HU04.4 · Tiendas
| # | Prueba | Resultado esperado |
|---|--------|--------------------|
| T1 | Registrar tienda con dirección, ciudad, teléfono, horario y coordenadas | Aparece en la tabla |
| T2 | Solo latitud sin longitud; latitud 200; teléfono corto | Errores de validación |
| T3 | En la tienda, marcar productos y su disponibilidad | La ficha de esos productos muestra la tienda, el horario y «Disponible/Sin existencias» |
| T4 | Cambiar coordenadas y abrir «Ver en mapa» en la ficha | Google Maps marca el nuevo punto |
| T5 | Desactivar o eliminar la tienda | Deja de aparecer en las fichas |

## HU04.5 · Precio y disponibilidad
| # | Prueba | Resultado esperado |
|---|--------|--------------------|
| D1 | Cambiar el precio en la tabla | «Guardar» se activa solo con cambios válidos; al guardar, la ficha y el catálogo muestran el precio nuevo |
| D2 | Elegir «Agotado» | Las existencias pasan a 0 solas; la ficha muestra «Agotado» |
| D3 | Dejar «Activo» con existencias 0 | Error en la fila y «Guardar» deshabilitado |
| D4 | Precio vacío o negativo | Error en la fila |
