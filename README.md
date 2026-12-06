# BarberShop PRO — Heráclito Barbershop

Sistema web para una barbería: inicio de sesión por roles (administrador, recepción, barbero y cliente), agenda de citas sin cruces de horario, catálogo de servicios y registro de pagos en caja.

Proyecto de formación — SENA, Tecnólogo en Análisis y Desarrollo de Software, ficha 3336171, equipo Code Hunters (GAES).

## Tecnologías
- Node.js 22 y Express (API REST y servidor del front)
- MySQL 8 con `mysql2` (consultas con transacciones)
- Autenticación con JWT y contraseñas cifradas con bcrypt
- Front en HTML, CSS y JavaScript (`frontend/public`)

## Estructura
```
backend/            API (routes, controllers, middlewares, config) y pruebas
frontend/public/    Interfaz web
database/           schema_barbershop.sql (local) y schema_deploy.sql (MySQL administrado)
docs/               Manual técnico, manual de usuario y casos de prueba
```
La carpeta `src/` y `server.js` de la raíz son una versión anterior con Sequelize; la aplicación vigente está en `backend/`.

## Instalación local
1. Instalar Node.js 22 y MySQL 8.
2. Crear la base de datos: `mysql -u root -p < database/schema_barbershop.sql`
3. Crear `backend/.env` (no se sube a Git) con:
   ```
   PORT=3000
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=su_clave
   DB_NAME=heraclito_barbershop
   JWT_SECRET=una_clave_larga_y_secreta
   ```
4. Instalar y ejecutar:
   ```
   cd backend
   npm install
   npm start
   ```
5. Abrir http://localhost:3000

## Usuarios de prueba
Contraseña de todos: `Admin123*`

| Rol | Correo |
| --- | --- |
| Administrador | admin@heraclito.com |
| Recepción | recepcion@heraclito.com |
| Barbero | mateo.barbero@heraclito.com |
| Cliente | cliente@heraclito.com |

Cambie estas contraseñas antes de usar el sistema con datos reales.

## Pruebas
```
cd backend
npm test
```

## Despliegue
En un servicio web gratuito (por ejemplo Render) con raíz `backend`, comando de inicio `npm start` y las variables `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `NODE_ENV=production` y, si la base exige TLS, `DB_SSL=true`. La base se carga con `database/schema_deploy.sql`.

## Documentación
- `docs/MANUAL_TECNICO.md`
- `docs/MANUAL_USUARIO.md`
- `docs/CASOS_PRUEBA.md`
