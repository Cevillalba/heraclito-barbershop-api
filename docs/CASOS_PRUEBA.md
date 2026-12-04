# Casos de Prueba — BarberShop PRO

| ID | Caso de prueba | Datos de entrada | Resultado esperado | Estado |
| :--- | :--- | :--- | :--- | :--- |
| **CP01** | Autenticación por rol | Correo `admin@heraclito.com` y contraseña válida | Inicio de sesión exitoso, carga de token JWT y panel con KPIs | **Pasó** |
| **CP02** | Agendamiento de cita válida | Cliente, barbero disponible, servicio, fecha y hora libre | Registro guardado (`HTTP 201`), listado actualizado con estado `PENDIENTE` | **Pasó** |
| **CP03** | Bloqueo de cruce de horario | Mismo barbero, misma fecha y misma franja horaria de CP02 | Mensaje de error indicando conflicto de agenda; no duplica registro | **Pasó** |
| **CP04** | Registro en catálogo de servicios | Nombre, descripción, precio `$35.000`, duración `30 min` (`ADMIN`) | Servicio añadido a la tabla vigente y disponible en selector de citas | **Pasó** |
| **CP05** | Liquidación y arqueo en caja | Cita activa seleccionada, método `NEQUI`, referencia `NQ-10293` | Emisión de recibo `#REC-XX`, incremento en `Recaudo Total Caja` y cita en `COMPLETADA` | **Pasó** |
| **CP06** | Diseño responsive y consola limpia | Visualización en resolución escritorio y móvil (`375 px`) | Tarjetas y tablas legibles sin desbordes ni errores en consola | **Pasó** |
