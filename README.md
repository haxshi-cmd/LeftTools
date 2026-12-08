# LeftTools

Tienda en línea de herramientas y artículos para personas zurdas.

## Qué incluye

- **Catálogo y ficha de producto:** tarjetas, páginas con 20 productos, destacados y ficha con galería y utilidad para zurdos.
- **Búsqueda:** barra en la cabecera con sugerencias y página de resultados.
- **Filtros y orden:** panel desplegable con estatus (en existencia), precio y categoría, y selector de orden.
- **Cuentas y perfil:** registro, inicio de sesión y perfil con preferencias (zona, mano dominante, nivel escolar).
- **Favoritos y carrito:** favoritos sincronizados con la cuenta, carrito y pago de demostración.
- **Pedidos y correos:** confirmación de compra y alertas de productos nuevos por correo.
- **Panel de administración:** productos, categorías y tiendas (solo usuarios con rol administrador).
- **Tema oscuro y claro**, adaptado a celular (360 px) y computadora (1280 px).

## Tecnologías

| Parte | Tecnología |
|---|---|
| Interfaz | React 19, Vite, React Router (HashRouter) |
| API de catálogo y administración | Node.js, Express, `pg` |
| API de cuentas, favoritos y pedidos | Node.js, Express, JWT, `pg` |
| Base de datos | Supabase (PostgreSQL) |
| Correo | SMTP (Nodemailer) |

## Estructura

```
LeftTools/
├── frontend-react/   Interfaz (React + Vite)        → puerto 5173
├── backend/          API de productos y admin       → puerto 3000
│   └── Usuarios/     API de cuentas, favoritos y pedidos → puerto 4000
├── database/         Scripts SQL (migraciones y volcados)
└── pruebas/          Planes de pruebas por funcionalidad
```

Son **tres procesos** que se ejecutan al mismo tiempo. La interfaz llama a las dos APIs (las direcciones están en `frontend-react/src/services/`).

## Puesta en marcha

Requisitos: **Node.js 20.19 o superior** (o 22.12+, por Vite) y un proyecto de **Supabase** con las tablas creadas (ver [Base de datos](#base-de-datos)).

**1. Configurar las variables de entorno** (una sola vez)

Copia `.env.example` como `.env` en `backend/` y en `backend/Usuarios/`, y completa los valores. `DATABASE_URL` es la cadena de conexión de Supabase y `JWT_SECRET` **debe ser igual en ambas carpetas**. Los `.env` tienen contraseñas: no se suben a Git. Más detalle en [backend/README.md](backend/README.md).

**2. Instalar y arrancar** (una terminal por cada parte)

```bash
# API de productos y administración (puerto 3000)
cd backend
npm install
npm run dev

# API de cuentas, favoritos y pedidos (puerto 4000)
cd backend/Usuarios
npm install
npm start

# Interfaz (puerto 5173)
cd frontend-react
npm install
npm run dev
```

Abre `http://localhost:5173`. El `package.json` de la interfaz está dentro de `frontend-react`, no en la raíz: los comandos de la interfaz se ejecutan ahí.

Para comprobar que la base de datos responde: `node probar.js` dentro de `backend/`, o abre `http://localhost:3000/api/estado`.

## Base de datos

La base de datos actual es **Supabase (PostgreSQL)**. Los scripts de `database/` se ejecutan en *Supabase → SQL Editor*:

| Script | Contenido |
|---|---|
| `004_panel_admin.sql` | Rol de usuario (`usuario` / `administrador`) y horario de tiendas |
| `005_favoritos.sql` | Tabla de favoritos (F09) |
| `006_pedidos_y_alertas.sql` | Pedidos y alertas de productos nuevos (F08) |
| `001`–`003` y `*.sql` de phpMyAdmin | Esquema inicial en MariaDB/XAMPP (histórico) |

**Crear un administrador:** nadie lo es por defecto. Registra una cuenta desde la tienda y ejecuta en el SQL Editor:

```sql
UPDATE usuarios SET rol = 'administrador' WHERE correo = 'tu_correo@ejemplo.com';
```

## Pruebas

La carpeta `pruebas/` contiene un plan de pruebas por funcionalidad (F03, F04, F06, F08, F09 y el de las historias iniciales). Cada uno indica la preparación, los pasos y el resultado esperado.

## Equipo

| Integrantes                      |
|----------------------------------|
| Guillermo Gabriel Valencia Perez | 
| Naomi Hashira Cruz Aguilar       |
| Geovanny De la Cruz Pérez        |
| Alan Antonio Herrera Gómez       |
| Gino Zoé Arango Vazquez          |

## Estado del proyecto

- La sección de **mapa de tiendas cercanas** se retiró; la funcionalidad 7 pasó a ser la mejora visual del perfil.
- El filtro por **nivel escolar** no se implementó: los productos no tienen ese dato.
- La carpeta `frontend/` es una versión anterior en HTML y no se usa.
