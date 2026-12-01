const { Cita, Usuario, Servicio } = require('../models');

exports.crearCita = async (req, res) => {
  try {
    const { barbero_id, servicio_id, fecha_hora } = req.body;
    const usuario = req.usuario || {};

    // DEF-005: un cliente solo puede agendar a su propio nombre (se toma el id del token).
    let cliente_id = req.body.cliente_id;
    if (usuario.rol === 'CLIENTE') {
      if (cliente_id !== undefined && Number(cliente_id) !== Number(usuario.id)) {
        return res.status(403).json({ exito: false, mensaje: 'Solo puede agendar citas a su propio nombre.' });
      }
      cliente_id = usuario.id;
    }

    // DEF-004: la fecha debe ser válida y futura.
    const fecha = new Date(fecha_hora);
    if (!fecha_hora || Number.isNaN(fecha.getTime())) {
      return res.status(400).json({ exito: false, mensaje: 'La fecha y hora no tienen un formato válido.' });
    }
    if (fecha.getTime() <= Date.now()) {
      return res.status(400).json({ exito: false, mensaje: 'La fecha y la hora de la cita deben ser futuras.' });
    }

    const barbero = await Usuario.findOne({ where: { id: barbero_id, rol: 'BARBERO' } });
    const servicio = await Servicio.findByPk(servicio_id);

    if (!barbero || !servicio) {
      return res.status(404).json({
        exito: false,
        mensaje: "El barbero seleccionado o el servicio no existen en el catálogo."
      });
    }

    // DEF-006: el barbero no puede tener dos citas confirmadas a la misma fecha y hora.
    const ocupado = await Cita.findOne({ where: { barbero_id, fecha_hora, estado: 'CONFIRMADA' } });
    if (ocupado) {
      return res.status(409).json({ exito: false, mensaje: 'El barbero ya tiene una cita en ese horario. Elija otra hora.' });
    }

    const nuevaCita = await Cita.create({
      cliente_id,
      barbero_id,
      servicio_id,
      fecha_hora,
      precio_total: servicio.precio,
      estado: 'CONFIRMADA'
    });

    return res.status(201).json({
      exito: true,
      mensaje: "Cita agendada exitosamente.",
      datos: nuevaCita
    });
  } catch (error) {
    return res.status(500).json({
      exito: false,
      mensaje: "Ocurrió un error interno en el servidor al procesar la solicitud."
    });
  }
};

exports.listarCitas = async (req, res) => {
  try {
    // Se excluye la contraseña (encriptada) de cliente y barbero para no exponerla en la respuesta.
    const sinPassword = { exclude: ['password'] };
    // DEF-007: cada usuario ve solo sus citas; el administrador ve todas.
    const usuario = req.usuario || {};
    const where = usuario.rol === 'CLIENTE' ? { cliente_id: usuario.id }
      : usuario.rol === 'BARBERO' ? { barbero_id: usuario.id } : {};
    const citas = await Cita.findAll({
      where,
      include: [
        { association: 'cliente', attributes: sinPassword },
        { association: 'barbero', attributes: sinPassword },
        'servicio'
      ]
    });
    return res.status(200).json({ exito: true, datos: citas });
  } catch (error) {
    return res.status(500).json({ exito: false, mensaje: 'Error al obtener las citas.' });
  }
};

// Estados válidos de una cita (los mismos del modelo Cita).
const ESTADOS_VALIDOS = ['CONFIRMADA', 'CANCELADA', 'FINALIZADA'];

// Solo el administrador, el cliente o el barbero de la cita pueden modificarla o eliminarla.
const puedeGestionarCita = (usuario, cita) =>
  usuario.rol === 'ADMINISTRADOR' || usuario.id === cita.cliente_id || usuario.id === cita.barbero_id;

/**
 * Actualiza una cita existente (PUT /api/v1/citas/:id).
 * Recibe en el body, de forma opcional: fecha_hora, estado, barbero_id, servicio_id.
 * Si cambia el servicio, el precio_total se recalcula con el precio del nuevo servicio.
 */
exports.actualizarCita = async (req, res) => {
  try {
    const cita = await Cita.findByPk(req.params.id);
    if (!cita) {
      return res.status(404).json({ exito: false, mensaje: 'La cita no existe.' });
    }
    if (!puedeGestionarCita(req.usuario, cita)) {
      return res.status(403).json({ exito: false, mensaje: 'No tiene permiso para modificar esta cita.' });
    }

    const { fecha_hora, estado, barbero_id, servicio_id } = req.body;
    const cambios = {};

    if (estado !== undefined) {
      if (!ESTADOS_VALIDOS.includes(estado)) {
        return res.status(400).json({ exito: false, mensaje: 'Estado inválido. Use CONFIRMADA, CANCELADA o FINALIZADA.' });
      }
      cambios.estado = estado;
    }

    if (fecha_hora !== undefined) {
      if (Number.isNaN(new Date(fecha_hora).getTime())) {
        return res.status(400).json({ exito: false, mensaje: 'La fecha y hora no tienen un formato válido.' });
      }
      cambios.fecha_hora = fecha_hora;
    }

    if (barbero_id !== undefined) {
      const barbero = await Usuario.findOne({ where: { id: barbero_id, rol: 'BARBERO' } });
      if (!barbero) {
        return res.status(404).json({ exito: false, mensaje: 'El barbero seleccionado no existe.' });
      }
      cambios.barbero_id = barbero_id;
    }

    if (servicio_id !== undefined) {
      const servicio = await Servicio.findByPk(servicio_id);
      if (!servicio) {
        return res.status(404).json({ exito: false, mensaje: 'El servicio seleccionado no existe en el catálogo.' });
      }
      cambios.servicio_id = servicio_id;
      cambios.precio_total = servicio.precio;
    }

    if (Object.keys(cambios).length === 0) {
      return res.status(400).json({ exito: false, mensaje: 'No se enviaron datos para actualizar.' });
    }

    await cita.update(cambios);
    return res.status(200).json({ exito: true, mensaje: 'Cita actualizada exitosamente.', datos: cita });
  } catch (error) {
    return res.status(500).json({ exito: false, mensaje: 'Ocurrió un error interno al actualizar la cita.' });
  }
};

/**
 * Elimina una cita (DELETE /api/v1/citas/:id).
 */
exports.eliminarCita = async (req, res) => {
  try {
    const cita = await Cita.findByPk(req.params.id);
    if (!cita) {
      return res.status(404).json({ exito: false, mensaje: 'La cita no existe.' });
    }
    if (!puedeGestionarCita(req.usuario, cita)) {
      return res.status(403).json({ exito: false, mensaje: 'No tiene permiso para eliminar esta cita.' });
    }

    await cita.destroy();
    return res.status(200).json({ exito: true, mensaje: 'Cita eliminada exitosamente.' });
  } catch (error) {
    return res.status(500).json({ exito: false, mensaje: 'Ocurrió un error interno al eliminar la cita.' });
  }
};
