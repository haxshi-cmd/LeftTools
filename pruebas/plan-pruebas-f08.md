# Plan de pruebas · F08 Alertas y notificaciones

## Preparación (una sola vez)
1. **Base de datos:** ejecuta `database/006_pedidos_y_alertas.sql` en el SQL Editor de Supabase.
   Hazlo **antes** de reiniciar `backend/Usuarios`: ese servicio ahora lee la columna nueva de `usuarios`.
2. **Dependencias:** en `backend/Usuarios` y en `backend` corre `npm install` (se agregó `nodemailer`).
3. **Correo de pruebas (recomendado: Mailtrap, gratis):**
   - Crea una cuenta en https://mailtrap.io → *Email Testing* → *Inboxes* → *SMTP Settings*.
   - Copia host, puerto, usuario y contraseña.
   - Copia `.env.example` como `.env` en `backend/Usuarios` y en `backend`, y llena `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`.
   - Los correos **no llegan a nadie**: se ven en la bandeja de Mailtrap.
4. Reinicia `backend/Usuarios` (puerto 4000), `backend` (puerto 3000) y `frontend-react`.
5. Ten listas **tres cuentas**: A (cliente), B (cliente) y una de **administrador**.

## HU08.1 · Alertas de nuevos productos
| # | Prueba | Resultado esperado |
|---|--------|--------------------|
| P1 | **T08.1.1** · Entrar a `#/perfil` con la cuenta A | Aparece el grupo «Notificaciones» con el interruptor «Alertas de nuevos productos», **apagado** y con tu correo en el texto |
| P2 | **T08.1.2** · Activar el interruptor | Aviso «Alertas de nuevos productos activadas.»; sin botón «Guardar». En Supabase: `SELECT correo, alertas_nuevos_productos FROM usuarios;` → `true` para A |
| P3 | Recargar la página (F5) | El interruptor sigue **activado** |
| P4 | Entrar con la cuenta A en otro navegador | También aparece activado (la preferencia está en la cuenta) |
| P5 | **T08.1.3** · Desactivarlo | Aviso «…desactivadas.»; en Supabase vuelve a `false` |
| P6 | Apagar `backend/Usuarios` y mover el interruptor | Vuelve a su posición anterior y sale un aviso de error |
| P7 | Con A **activada** y B **desactivada**: el administrador registra un producto **activo** | En Mailtrap llega **un solo** correo, para A, con asunto «Nuevo en LeftTools: …». B no recibe nada |
| P8 | **T08.1.4** · Desactivar A y registrar otro producto activo | No llega ningún correo |
| P9 | Activar A y registrar un producto **inactivo** o **agotado** | No llega ningún correo |
| P10 | Abrir el correo de P7 | Se ve nombre, precio, marca y descripción corta; el botón «Ver el producto» abre su ficha; «Mi perfil» (pie del correo) abre el perfil |
| P11 | Con `SMTP_HOST` vacío, registrar un producto | El producto se registra normal; no se envía nada (aviso en la consola de `backend`) |

## HU08.2 · Correo de confirmación de compra
| # | Prueba | Resultado esperado |
|---|--------|--------------------|
| C1 | **T08.2.3** · Con la cuenta A, agregar productos, ir a pagar y completar el formulario | Pantalla «¡Gracias por tu compra!» con número `LT-AAMMDD-XXXXXX` y «Te enviamos la confirmación a (correo de A)»; aviso «Pedido registrado»; el carrito queda vacío |
| C2 | **T08.2.4** · Abrir Mailtrap | Llegó 1 correo con asunto «Confirmación de tu pedido LT-… · LeftTools» a la dirección de A |
| C3 | Revisar el diseño del correo | Encabezado morado «LeftTools», palomita verde, número de pedido, productos con cantidad × precio, subtotal, envío y total, «Envío a», «Pagado con … terminación XXXX», aviso de pago de demostración y botón «Seguir comprando» |
| C4 | En Mailtrap, pestañas *HTML*, *Text* y vista móvil | Se ve bien en HTML y en celular; la pestaña Text trae el mismo resumen |
| C5 | Comparar los montos del correo con la pantalla de confirmación | Son idénticos |
| C6 | Compra de $499 o más | En el correo y en pantalla, el envío dice «Gratis» |
| C7 | Supabase: `SELECT numero, correo, total, correo_enviado_en FROM pedidos ORDER BY fecha_creacion DESC;` y `SELECT * FROM pedido_items;` | Hay una fila con ese número y los productos; `correo_enviado_en` tiene fecha. **En ningún lado** aparece el número completo de la tarjeta ni el CVV |
| C8 | En la consola del navegador, cambiar el precio de un producto en `localStorage` (`carrito:ID`) y pagar | El pedido y el correo usan el **precio real** de la base de datos |
| C9 | Poner `SMTP_HOST` vacío, reiniciar y comprar | La compra se completa; no sale «Te enviamos…»; `correo_enviado_en` queda vacío |
| C10 | Poner una contraseña SMTP incorrecta y comprar | La compra se completa igual; en la consola de `backend/Usuarios` aparece el error de correo; `correo_enviado_en` queda vacío |
| C11 | Con un producto del carrito marcado como agotado por el administrador, intentar pagar | Mensaje rojo «ya no está disponible»; no se crea el pedido ni se vacía el carrito |
| C12 | Apagar `backend/Usuarios` y pagar | Mensaje rojo de que no se pudo conectar; el carrito no se vacía |

## API (Postman o curl; `TOKEN` sale de iniciar sesión)
| # | Prueba | Resultado esperado |
|---|--------|--------------------|
| A1 | `POST http://localhost:4000/api/pedidos` sin token | 401 |
| A2 | Con token y cuerpo `{}` | 400 «Tu carrito está vacío.» |
| A3 | Con token y un `items` con `cantidad: 11` | 400 «Hay un producto no válido en tu carrito.» |
| A4 | `PUT http://localhost:4000/api/perfil` con `{"alertas_nuevos_productos":"si"}` | 400 «Indica si quieres recibir las alertas (sí o no).» |
| A5 | El mismo `PUT` con `{"alertas_nuevos_productos":true}` | 200 y el usuario devuelto trae `alertas_nuevos_productos: true` |

> El pago sigue siendo **de demostración** (no hay cobro real). Cuando exista una pasarela de pago, pon `PAGO_DEMO=false` en `backend/Usuarios/.env` para quitar esa leyenda del correo.
