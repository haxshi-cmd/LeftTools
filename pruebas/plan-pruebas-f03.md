# Plan de pruebas — F03 · Gestión de cuentas y perfil

## Puesta en marcha

Hay **dos** servicios del backend: el de productos (puerto 3000) y el de cuentas (puerto 4000). F03 vive en el de cuentas.

1. **Base de datos.** Con XAMPP encendido, en phpMyAdmin abre la base donde está la tabla `usuarios` (en el volcado `usuarios.sql` se llama `usuarios`) → pestaña SQL → ejecutar `database/003_cuentas_perfil.sql`.
   - Agrega `zona`, `mano_dominante`, `nivel_escolar` y `fecha_actualizacion`, y deja el teléfono como opcional.
   - Se puede ejecutar más de una vez y no borra ni cambia los usuarios existentes.
2. **Servicio de cuentas.** `cd backend/Usuarios`
   - Copia `.env.example` como `.env` y ajusta `DB_PASSWORD` y `JWT_SECRET` (una frase larga y secreta). `DB_NAME` debe ser la base del paso 1.
   - `npm install` y luego `npm start` (debe decir «API de cuentas en http://localhost:4000»).
3. **Frontend.** `cd frontend-react` → `npm install` → `npm run dev`.
4. Cuentas de prueba del volcado: `juan@gmail.com`, `hachimi@gmail.com` y `pacotaco@gmail.com`, todas con contraseña `123456` (se cifra sola la primera vez que inician sesión).

> Si el servicio de cuentas está apagado, la ventana de acceso lo dice («No se pudo conectar con el servidor de cuentas…») y el catálogo, el buscador y las fichas siguen funcionando como invitado.

## HU03.1 — Registro de usuario

- [ ] T03.1.1 · «Ingresar» → pestaña «Crear cuenta»: aparecen Nombre, Correo, Contraseña, Confirmar contraseña, Teléfono (opcional) y «Soy proveedor».
- [ ] T03.1.1 · El RFC solo aparece al marcar «Soy proveedor». «Mostrar/Ocultar» cambia la visibilidad de las dos contraseñas.
- [ ] T03.1.2 · `DESCRIBE usuarios;` muestra las columnas nuevas y `correo` con llave única (`UNIQUE`).
- [ ] T03.1.3 · Enviar el formulario vacío muestra un error junto a cada campo faltante, lleva el foco al primero y **no** envía nada al servidor.
- [ ] T03.1.3 · Se rechazan: correo sin `@`, contraseña de menos de 8 caracteres, contraseña sin número o sin letra, confirmación distinta, teléfono con letras o de menos de 10 dígitos, proveedor sin RFC o con RFC de menos de 12 caracteres.
- [ ] T03.1.3 · Registro válido: la cuenta queda con la sesión iniciada y se abre «Mi perfil»; el encabezado muestra el nombre.
- [ ] T03.1.3 · En la base: la contraseña está cifrada (empieza con `$2`), el correo en minúsculas y el teléfono sin espacios ni guiones.
- [ ] T03.1.4 · Registrar el mismo correo otra vez (incluso con mayúsculas) muestra «Ese correo ya está registrado.» junto al campo Correo y no crea una segunda fila.
- [ ] T03.1.4 · Con `curl` o Postman, `POST http://localhost:4000/api/registro` con datos inválidos responde 400 con `campos` (el servidor también valida).

## HU03.2 — Inicio de sesión

- [ ] T03.2.1 · «Ingresar» abre «Iniciar sesión» con el foco en Correo; Enter envía; Esc o clic fuera la cierran y el foco regresa al botón «Ingresar».
- [ ] T03.2.2 · Credenciales correctas: se cierra la ventana, el encabezado muestra «👤 Nombre» y «Salir», y `localStorage` guarda `token` y `usuario` (sin contraseña).
- [ ] T03.2.2 · Al recargar la página la sesión se mantiene. «Salir» la cierra y borra el token.
- [ ] T03.2.3 · El correo no distingue mayúsculas ni espacios al inicio/final.
- [ ] T03.2.3 · Con `juan@gmail.com` / `123456` entra y, en la base, su contraseña ya aparece cifrada.
- [ ] T03.2.4 · Contraseña incorrecta y correo inexistente muestran **el mismo** mensaje «Correo o contraseña incorrectos.» y no inician sesión.
- [ ] T03.2.4 · Campos vacíos: errores junto a cada campo, sin petición al servidor.
- [ ] T03.2.4 · Cinco intentos fallidos seguidos con el mismo correo bloquean ese correo unos minutos («Demasiados intentos fallidos…»). Otro correo no se ve afectado. Ajustable con `LOGIN_MAX_INTENTOS` y `LOGIN_BLOQUEO_MIN` en `.env`.
- [ ] T03.2.4 · Un token caducado o alterado en `localStorage` no mantiene la sesión: al abrir `#/perfil` aparece «Tu sesión expiró. Inicia sesión de nuevo.»

## HU03.3 — Acceso como invitado

- [ ] T03.3.1 · La ventana de acceso ofrece «Continuar como invitado» y explica qué se puede hacer.
- [ ] T03.3.1 · Al continuar, la ventana se cierra y el encabezado muestra la etiqueta «Invitado». No se guarda ningún token. Al cerrar la pestaña deja de figurar como invitado.
- [ ] T03.3.2 · Un invitado (y un visitante sin sesión) puede ver el catálogo, usar el buscador, abrir fichas, ver tiendas, «Ver en mapa» y compartir.
- [ ] T03.3.2 · `#/perfil` muestra «Esta sección es solo para cuentas registradas» con los botones «Iniciar sesión o crear cuenta» y «Volver al catálogo». No aparece el formulario.
- [ ] T03.3.2 · Los permisos de cada tipo de visitante se editan en `src/utils/permisos.js`.
- [ ] T03.3.3 · Abrir la aplicación en una ventana de incógnito (sin cuenta) y recorrer el catálogo, una búsqueda y una ficha sin que se pida iniciar sesión.
- [ ] T03.3.3 · Un enlace compartido de una ficha (`#/producto/54`) abre sin cuenta.

## HU03.4 — Administración del perfil

- [ ] T03.4.1 · «👤 Nombre» abre «Mi perfil» con Nombre, Correo (solo lectura), Teléfono, Zona, Mano dominante (4 opciones) y Nivel escolar (7 niveles).
- [ ] T03.4.1 · Una cuenta nueva ve el aviso «Completa tu zona, tu mano dominante y tu nivel escolar…».
- [ ] T03.4.2 · «Guardar cambios» está desactivado hasta que haya un cambio; «Descartar cambios» restaura los datos guardados.
- [ ] T03.4.2 · Nombre vacío o teléfono inválido muestran error y no se envían.
- [ ] T03.4.2 · Al cambiar el nombre, el encabezado muestra el nombre nuevo.
- [ ] T03.4.3 · Tras guardar, aparece «Cambios guardados.» y en la base: `SELECT nombre, zona, mano_dominante, nivel_escolar FROM usuarios WHERE correo = '…';` muestra los valores nuevos.
- [ ] T03.4.3 · Elegir «Prefiero no indicarlo» o vaciar la zona deja el valor en `NULL`.
- [ ] T03.4.4 · Recargar la página, cerrar sesión y volver a entrar: las preferencias siguen ahí.
- [ ] T03.4.4 · Con dos cuentas distintas, cada una ve y modifica solo su propio perfil.
- [ ] T03.4.4 · El correo, la contraseña y el tipo de proveedor **no** se pueden cambiar desde el perfil (aunque se manden con Postman).

## Seguridad (revisión rápida)

- [ ] Ninguna respuesta de la API incluye la contraseña ni su hash.
- [ ] `GET /api/perfil` y `PUT /api/perfil` sin token o con token falso responden 401.
- [ ] El archivo `.env` (con `JWT_SECRET` y la contraseña de la base) no se sube a Git (ya está en `.gitignore`).
- [ ] El servicio no enciende si falta `JWT_SECRET` y explica por qué.

## Visualización responsiva

- [ ] Escritorio 1280 × 800, tableta 768 × 1024, móvil 390 × 844 y móvil estrecho 320 × 640: la ventana de acceso (incluido el registro de proveedor) cabe en pantalla y se desplaza por dentro si hace falta; el perfil no tiene desplazamiento horizontal.
- [ ] Con sesión iniciada, el encabezado se acomoda en varias líneas en pantallas angostas.

## Criterio de aceptación

La tarea se considera terminada cuando una persona puede registrarse, iniciar sesión, entrar como invitado y editar su perfil (nombre, zona, mano dominante y nivel escolar) con los datos guardados en la base de datos, los invitados pueden explorar el catálogo pero no entrar al perfil, y el catálogo, el buscador y las fichas siguen funcionando.
