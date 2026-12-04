# Plan de pruebas · F09 Favoritos

## Preparación (una sola vez)
1. Ejecutar `database/005_favoritos.sql` en el SQL Editor de Supabase.
   Si marca un error de llave foránea, revisa que `usuarios.id_usuario` y `productos.id_producto` sean llave primaria.
2. `backend/Usuarios/.env` con `DATABASE_URL` y `JWT_SECRET`. Encender el servicio de cuentas: `cd backend/Usuarios && npm start` (puerto 4000).
3. En otra terminal: `cd backend && npm start` (puerto 3000) y `cd frontend-react && npm run dev`.
4. Tener **dos cuentas** de prueba (A y B) y **dos navegadores** (por ejemplo Chrome y Edge, o una ventana normal y una de incógnito).

## HU09.1 · Agregar productos a favoritos
| # | Prueba | Resultado esperado |
|---|--------|--------------------|
| G1 | Sin sesión, tocar el corazón de un producto | Se abre la ventana de acceso: «Inicia sesión o crea una cuenta para guardar tus favoritos» |
| G2 | Iniciar sesión desde esa ventana | Aviso «se guardó en favoritos»; el corazón queda marcado; en Supabase `SELECT * FROM favoritos;` muestra la fila nueva |
| G3 | Con sesión, tocar el corazón de otro producto | Se marca al instante, aviso con «Ver favoritos» y una fila nueva en `favoritos` |
| G4 | Tocar el mismo corazón 5 veces seguidas, rápido | El estado final coincide con la tabla (impar = guardado, par = quitado) y no hay filas repetidas |
| G5 | Botón «Guardar en favoritos» de la ficha del producto | Mismo comportamiento y el botón se ve marcado |
| G6 | Apagar `backend/Usuarios` y tocar un corazón | El corazón vuelve a su estado anterior y sale un aviso de error («No se pudo guardar…») |

## HU09.2 · Consultar y administrar favoritos
| # | Prueba | Resultado esperado |
|---|--------|--------------------|
| C1 | Abrir `#/favoritos` con varios guardados | Solo aparecen los guardados, el más reciente primero, con el contador correcto |
| C2 | Quitar uno con su corazón desde esa pantalla | Desaparece de la lista, aviso con «Deshacer» y la fila se borra de `favoritos` |
| C3 | Pulsar «Deshacer» | El producto vuelve a la lista y a la tabla |
| C4 | Recargar la página (F5) | La lista es la misma |
| C5 | **T09.2.4** · Cerrar sesión e iniciar con la misma cuenta en el OTRO navegador | Aparecen los mismos favoritos |
| C6 | En el navegador 2 quitar uno; en el navegador 1 recargar | Ese producto ya no está |
| C7 | Entrar con la cuenta B | Ve solo sus favoritos, no los de A |
| C8 | Borrar los datos del sitio (o abrir una ventana de incógnito) e iniciar sesión | Los favoritos regresan desde la cuenta |
| C9 | Migración: en la consola del navegador, con el id de tu cuenta: `localStorage.setItem("favoritos:ID", "[3,5]"); localStorage.removeItem("favoritos-migrado:ID")` y recargar | Los productos 3 y 5 se suben a la cuenta (aparecen en `favoritos`). Solo pasa una vez |
| C10 | Sin sesión, abrir `#/favoritos` | Aviso «solo para cuentas registradas» con el botón para iniciar sesión |

## API de favoritos (Postman o curl; `TOKEN` sale de iniciar sesión)
| # | Prueba | Resultado esperado |
|---|--------|--------------------|
| A1 | `GET http://localhost:4000/api/favoritos` sin token | 401 |
| A2 | Lo mismo con `Authorization: Bearer TOKEN` | 200 y `{"ids":[...]}` |
| A3 | `PUT /api/favoritos/5` y repetirlo | 201 la primera vez, 200 la segunda; una sola fila |
| A4 | `PUT /api/favoritos/99999` | 404 «Ese producto no existe.» |
| A5 | `PUT /api/favoritos/abc` | 400 «Producto no válido.» |
| A6 | `DELETE /api/favoritos/5` y repetirlo | 200 las dos veces |
| A7 | `POST /api/favoritos/sincronizar` con `{"ids":[1,2,999,"x"]}` | Solo se agregan 1 y 2; responde la lista completa |

## Base de datos (T09.1.2)
| # | Prueba | Resultado esperado |
|---|--------|--------------------|
| D1 | `INSERT` manual del mismo (usuario, producto) dos veces | La segunda falla por llave primaria repetida |
| D2 | Eliminar desde el panel un producto que alguien tenía en favoritos | Se elimina sin error y sus favoritos desaparecen solos |
| D3 | Eliminar una cuenta de prueba | Sus favoritos se borran |

## HU09.3 · Compartir productos
| # | Prueba | Resultado esperado |
|---|--------|--------------------|
| S1 | En la ficha, «Compartir» → «Copiar enlace» | Avisa que se copió; el enlace tiene la forma `…/#/producto/<id>` |
| S2 | Pegar el enlace en una ventana de incógnito (sin sesión) | Abre la ficha de ese producto |
| S3 | Cambiar el id del enlace por uno inexistente (`#/producto/99999`) | Muestra el aviso de producto no encontrado |

> Mientras la tienda corra en `localhost`, el enlace compartido solo abre en tu computadora. Para otra persona hay que publicar el sitio.
