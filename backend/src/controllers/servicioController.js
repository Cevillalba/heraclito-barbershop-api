const pool = require('../config/db');

exports.listarServicios = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, nombre, descripcion, precio, duracion_min FROM servicios WHERE activo = 1 ORDER BY id ASC'
    );
    return res.json({ ok: true, data: rows });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error listando servicios', error: error.message });
  }
};

exports.crearServicio = async (req, res) => {
  try {
    const { nombre, descripcion, precio, duracion_min } = req.body;
    if (!nombre || precio === undefined || Number(precio) <= 0) {
      return res.status(400).json({ ok: false, message: 'Nombre válido y precio mayor a 0 son obligatorios' });
    }

    const [result] = await pool.query(
      'INSERT INTO servicios (nombre, descripcion, precio, duracion_min) VALUES (?, ?, ?, ?)',
      [nombre.trim(), descripcion || '', Number(precio), Number(duracion_min) || 30]
    );

    return res.status(201).json({
      ok: true,
      message: 'Servicio creado en catálogo',
      id: result.insertId
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error creando servicio', error: error.message });
  }
};
