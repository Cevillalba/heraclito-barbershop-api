const pool = require('../config/db');

exports.listarPagos = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.id, p.cita_id, p.monto, p.metodo_pago, p.referencia,
             DATE_FORMAT(p.fecha_pago, '%Y-%m-%d %H:%i') AS fecha_pago,
             cli.nombre AS cliente_nombre, bar.nombre AS barbero_nombre, srv.nombre AS servicio_nombre
      FROM pagos_facturas p
      INNER JOIN citas c ON p.cita_id = c.id
      INNER JOIN usuarios cli ON c.cliente_id = cli.id
      INNER JOIN usuarios bar ON c.barbero_id = bar.id
      INNER JOIN servicios srv ON c.servicio_id = srv.id
      ORDER BY p.fecha_pago DESC
    `);

    const totalRecaudado = rows.reduce((acc, item) => acc + Number(item.monto), 0);
    return res.json({ ok: true, totalRecaudado, data: rows });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error consultando caja', error: error.message });
  }
};

exports.registrarPago = async (req, res) => {
  const { cita_id, monto, metodo_pago, referencia } = req.body;
  if (!cita_id || !monto || Number(monto) <= 0) {
    return res.status(400).json({ ok: false, message: 'ID de cita y monto válido son obligatorios' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [citaRows] = await conn.query('SELECT id, estado FROM citas WHERE id = ? FOR UPDATE', [cita_id]);
    if (citaRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ ok: false, message: 'La cita indicada no existe' });
    }
    if (citaRows[0].estado === 'CANCELADA') {
      await conn.rollback();
      return res.status(400).json({ ok: false, message: 'No se puede facturar una cita cancelada' });
    }

    const [yaPagada] = await conn.query('SELECT id FROM pagos_facturas WHERE cita_id = ? FOR UPDATE', [cita_id]);
    if (yaPagada.length > 0) {
      await conn.rollback();
      return res.status(409).json({ ok: false, message: 'Conflicto (409): Esta cita ya fue facturada anteriormente' });
    }

    const [pagoRes] = await conn.query(
      'INSERT INTO pagos_facturas (cita_id, monto, metodo_pago, referencia, registrado_por) VALUES (?, ?, ?, ?, ?)',
      [cita_id, Number(monto), metodo_pago || 'EFECTIVO', referencia || `REC-${Date.now()}`, req.user.id]
    );

    await conn.query("UPDATE citas SET estado = 'COMPLETADA' WHERE id = ?", [cita_id]);

    await conn.commit();
    return res.status(201).json({
      ok: true,
      message: 'Pago registrado y cita marcada como COMPLETADA',
      pago_id: pagoRes.insertId
    });
  } catch (error) {
    await conn.rollback();
    return res.status(500).json({ ok: false, message: 'Error registrando pago', error: error.message });
  } finally {
    conn.release();
  }
};
