const pool = require('../config/db');

exports.listarCitas = async (req, res) => {
  try {
    const { fecha, barbero_id } = req.query;
    let sql = `
      SELECT c.id, DATE_FORMAT(c.fecha, '%Y-%m-%d') AS fecha, TIME_FORMAT(c.hora_inicio, '%H:%i') AS hora_inicio,
             c.estado, c.observaciones,
             c.cliente_id, cli.nombre AS cliente_nombre,
             c.barbero_id, bar.nombre AS barbero_nombre,
             c.servicio_id, srv.nombre AS servicio_nombre, srv.precio AS servicio_precio, srv.duracion_min,
             p.id AS pago_id
      FROM citas c
      INNER JOIN usuarios cli ON c.cliente_id = cli.id
      INNER JOIN usuarios bar ON c.barbero_id = bar.id
      INNER JOIN servicios srv ON c.servicio_id = srv.id
      LEFT JOIN pagos_facturas p ON p.cita_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (req.user.rol === 'CLIENTE') {
      sql += ' AND c.cliente_id = ?';
      params.push(req.user.id);
    } else if (req.user.rol === 'BARBERO') {
      sql += ' AND c.barbero_id = ?';
      params.push(req.user.id);
    }

    if (fecha) {
      sql += ' AND c.fecha = ?';
      params.push(fecha);
    }
    if (barbero_id) {
      sql += ' AND c.barbero_id = ?';
      params.push(barbero_id);
    }

    sql += ' ORDER BY c.fecha DESC, c.hora_inicio ASC';
    const [rows] = await pool.query(sql, params);
    return res.json({ ok: true, data: rows });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al consultar citas', error: error.message });
  }
};

exports.agendarCita = async (req, res) => {
  const { cliente_id, barbero_id, servicio_id, fecha, hora_inicio, observaciones } = req.body;
  const clienteFinal = req.user.rol === 'CLIENTE' ? req.user.id : cliente_id;

  if (!clienteFinal || !barbero_id || !servicio_id || !fecha || !hora_inicio) {
    return res.status(400).json({ ok: false, message: 'Todos los campos de la cita son obligatorios' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [conflictos] = await conn.query(
      `SELECT id FROM citas
       WHERE barbero_id = ? AND fecha = ? AND hora_inicio = ?
         AND estado IN ('PENDIENTE', 'CONFIRMADA')
       FOR UPDATE`,
      [barbero_id, fecha, hora_inicio]
    );

    if (conflictos.length > 0) {
      await conn.rollback();
      return res.status(409).json({
        ok: false,
        message: 'Conflicto de horario (409): El barbero ya tiene una cita activa en esa fecha y hora'
      });
    }

    const [result] = await conn.query(
      `INSERT INTO citas (cliente_id, barbero_id, servicio_id, fecha, hora_inicio, estado, observaciones)
       VALUES (?, ?, ?, ?, ?, 'PENDIENTE', ?)`,
      [clienteFinal, barbero_id, servicio_id, fecha, hora_inicio, observaciones || '']
    );

    await conn.commit();
    return res.status(201).json({
      ok: true,
      message: 'Cita agendada exitosamente',
      id: result.insertId
    });
  } catch (error) {
    await conn.rollback();
    return res.status(500).json({ ok: false, message: 'Error al agendar cita', error: error.message });
  } finally {
    conn.release();
  }
};

exports.actualizarEstadoCita = async (req, res) => {
  try {
    const { id } = req.params;
    const { estado, fecha, hora_inicio } = req.body;

    if (fecha && hora_inicio) {
      const [actual] = await pool.query('SELECT barbero_id FROM citas WHERE id = ?', [id]);
      if (actual.length === 0) return res.status(404).json({ ok: false, message: 'Cita no encontrada' });

      const [cruce] = await pool.query(
        `SELECT id FROM citas WHERE barbero_id = ? AND fecha = ? AND hora_inicio = ?
         AND estado IN ('PENDIENTE', 'CONFIRMADA') AND id <> ?`,
        [actual[0].barbero_id, fecha, hora_inicio, id]
      );
      if (cruce.length > 0) {
        return res.status(409).json({ ok: false, message: 'El horario destino ya está ocupado' });
      }

      await pool.query('UPDATE citas SET fecha = ?, hora_inicio = ? WHERE id = ?', [fecha, hora_inicio, id]);
      return res.json({ ok: true, message: 'Cita reprogramada exitosamente' });
    }

    const estadosValidos = ['PENDIENTE', 'CONFIRMADA', 'COMPLETADA', 'CANCELADA'];
    if (!estadosValidos.includes(estado)) {
      return res.status(400).json({ ok: false, message: 'Estado de cita inválido' });
    }

    await pool.query('UPDATE citas SET estado = ? WHERE id = ?', [estado, id]);
    return res.json({ ok: true, message: `Estado de cita actualizado a ${estado}` });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error actualizando cita', error: error.message });
  }
};
