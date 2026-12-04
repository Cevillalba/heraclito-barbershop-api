# Manual de Usuario — BarberShop PRO

## 1. Inicio de Sesión
1. Ingrese a la URL del aplicativo web **BarberShop PRO**.
2. En la tarjeta central **Iniciar Sesión en el Sistema**, digite su correo electrónico y contraseña, o seleccione uno de los botones de acceso rápido (`Admin`, `Recepción`, `Barbero`, `Cliente`).
3. Presione **Ingresar al Sistema**. En la barra superior se visualizará su nombre, rol activo y el botón **Cerrar Sesión**.

## 2. Panel de Indicadores (KPI)
Al ingresar, la parte superior muestra cuatro métricas actualizadas en tiempo real:
- **Citas Registradas:** Total histórico de reservas en el sistema.
- **Citas Pendientes / Confirmadas:** Turnos activos por atender.
- **Servicios Activos:** Cantidad de servicios disponibles en el catálogo.
- **Recaudo Total Caja:** Suma acumulada de pagos liquidados en COP.

## 3. Módulo Agenda de Citas
- **Agendar Nueva Cita:** Seleccione el cliente (si ingresa como Cliente se asigna automáticamente), el barbero, el servicio, la fecha y la hora de inicio. Opcionalmente agregue observaciones y pulse **Confirmar Reserva**.
- **Control de Cruces:** Si el barbero ya tiene una cita activa en esa misma fecha y hora, el sistema mostrará una alerta impidiendo el doble agendamiento.
- **Gestión de Estados:** En el **Listado de Citas**, utilice los botones **Confirmar** o **Cancelar** según corresponda.

## 4. Módulo Catálogo de Servicios
- Permite consultar todos los servicios con su descripción, duración en minutos y precio.
- Con perfil **Administrador**, utilice el formulario **Registrar Nuevo Servicio** para añadir nuevos procedimientos al catálogo.

## 5. Módulo Caja y Facturación (Admin / Recepción)
1. En el desplegable **Seleccionar Cita Pendiente de Cobro**, elija la cita a facturar; el sistema cargará automáticamente el valor del servicio en **Monto a Cobrar (COP)**.
2. Seleccione el **Método de Pago** (`Efectivo`, `Nequi`, `Daviplata` o `Tarjeta`) y registre una referencia o número de comprobante.
3. Pulse **Liquidar y Emitir Recibo**. El pago aparecerá en el **Historial de Pagos y Arqueo** con su número de recibo (`#REC-XX`) y la cita pasará automáticamente a estado **COMPLETADA**.