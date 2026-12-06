# Manual Técnico — BarberShop PRO (Heráclito Barbershop)

## 1. Arquitectura Cliente-Servidor (3 Capas)
1. **Capa de Presentación (`frontend/public/`):** Interfaz web construida en `index.html`, `styles.css` y `app.js`. Gestiona el estado de sesión en `localStorage` (`bsp_token`, `bsp_user`), renderiza los indicadores KPI y realiza peticiones HTTP asíncronas sobre `/api`.
2. **Capa de Lógica de Negocio (`backend/`):** Servidor REST en Node.js y Express. Implementa middlewares de verificación de token JWT, autorización por rol, validación de disponibilidad de agenda (bloqueo de solapamiento de horarios por barbero y fecha) y cierre transaccional de caja.
3. **Capa de Persistencia (MySQL):** Base de datos relacional normalizada hasta Tercera Forma Normal (3FN) con integridad referencial mediante llaves primarias y foráneas.

## 2. Diccionario de Datos (Modelo Relacional)

### Tabla `usuarios`
Almacena los actores del sistema diferenciados por su rol operativo.
- `id` (`INT`, PK, `AUTO_INCREMENT`): Identificador único del usuario.
- `nombre` (`VARCHAR(100)`, `NOT NULL`): Nombre completo.
- `correo` (`VARCHAR(100)`, `UNIQUE`, `NOT NULL`): Correo electrónico de acceso.
- `password_hash` (`VARCHAR(255)`, `NOT NULL`): Contraseña encriptada.
- `rol` (`ENUM('ADMIN','RECEPCION','BARBERO','CLIENTE')`, `NOT NULL`): Perfil de permisos.
- `especialidad` (`VARCHAR(100)`, `NULL`): Especialidad técnica (aplica a barberos).

### Tabla `servicios`
Catálogo de servicios ofrecidos por la barbería.
- `id` (`INT`, PK, `AUTO_INCREMENT`): Identificador del servicio.
- `nombre` (`VARCHAR(100)`, `NOT NULL`): Nombre comercial del servicio.
- `descripcion` (`VARCHAR(255)`, `NULL`): Detalle del procedimiento.
- `precio` (`DECIMAL(10,2)`, `NOT NULL`): Tarifa vigente en COP.
- `duracion_min` (`INT`, `NOT NULL`): Tiempo estimado en minutos.

### Tabla `citas`
Registro de reservas agendadas entre clientes y barberos.
- `id` (`INT`, PK, `AUTO_INCREMENT`): Número de cita.
- `cliente_id` (`INT`, FK -> `usuarios.id`, `NOT NULL`): Cliente que solicita el servicio.
- `barbero_id` (`INT`, FK -> `usuarios.id`, `NOT NULL`): Barbero asignado.
- `servicio_id` (`INT`, FK -> `servicios.id`, `NOT NULL`): Servicio seleccionado.
- `fecha` (`DATE`, `NOT NULL`): Fecha programada (`YYYY-MM-DD`).
- `hora_inicio` (`VARCHAR(10)`, `NOT NULL`): Franja horaria de inicio (`HH:MM`).
- `observaciones` (`VARCHAR(255)`, `NULL`): Indicaciones del corte o arreglo.
- `estado` (`ENUM('PENDIENTE','CONFIRMADA','COMPLETADA','CANCELADA')`): Estado del flujo de atención.

### Tabla `pagos_facturas`
Soporte financiero y arqueo de caja asociado a las citas atendidas.
- `id` (`INT`, PK, `AUTO_INCREMENT`): Número de recibo (`#REC-ID`).
- `cita_id` (`INT`, FK -> `citas.id`, `UNIQUE`, `NOT NULL`): Cita liquidada.
- `monto` (`DECIMAL(10,2)`, `NOT NULL`): Valor cobrado en COP.
- `metodo_pago` (`ENUM('EFECTIVO','NEQUI','DAVIPLATA','TARJETA')`, `NOT NULL`): Medio de pago.
- `referencia` (`VARCHAR(80)`, `NULL`): Comprobante o referencia de caja.
- `fecha_pago` (`DATETIME`, `DEFAULT CURRENT_TIMESTAMP`): Marca temporal del recaudo.

## 3. Endpoints Principales de la API REST
| Método | Endpoint | Descripción | Roles autorizados |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Autenticación y generación de token JWT | Público |
| `GET` | `/api/usuarios` | Listado filtrado de barberos y clientes | Autenticado |
| `GET` | `/api/servicios` | Consulta del catálogo de servicios vigentes | Autenticado |
| `POST` | `/api/servicios` | Registro de un nuevo servicio | `ADMIN` |
| `GET` | `/api/citas` | Listado general o filtrado de reservas | Autenticado |
| `POST` | `/api/citas` | Creación de cita con validación de cruces | Autenticado |
| `PATCH` | `/api/citas/:id` | Cambio de estado o reprogramación. `ADMIN` y `RECEPCION` sobre cualquier cita; `BARBERO` solo sobre las suyas; `CLIENTE` solo puede cancelar las suyas | Autenticado (con validación de propiedad) |
| `GET` | `/api/pagos` | Historial de recibos y total recaudado | `ADMIN`, `RECEPCION` |
