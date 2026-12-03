const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { JWT_SECRET } = require('../middlewares/auth');

exports.login = async (req, res) => {
  try {
    const { correo, password } = req.body;
    if (!correo || !password) {
      return res.status(400).json({ ok: false, message: 'Debe ingresar correo y contraseña' });
    }

    const [rows] = await pool.query(
      'SELECT id, nombre, correo, telefono, password_hash, rol FROM usuarios WHERE correo = ? AND activo = 1 LIMIT 1',
      [correo.trim()]
    );

    if (rows.length === 0) {
      return res.status(401).json({ ok: false, message: 'Credenciales inválidas' });
    }

    const user = rows[0];
    const isBcrypt = user.password_hash.startsWith('$2a$') || user.password_hash.startsWith('$2b$');
    const validPassword = isBcrypt
      ? await bcrypt.compare(password, user.password_hash)
      : password === user.password_hash;

    if (!validPassword) {
      return res.status(401).json({ ok: false, message: 'Credenciales inválidas' });
    }

    const token = jwt.sign(
      { id: user.id, nombre: user.nombre, correo: user.correo, rol: user.rol },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    return res.json({
      ok: true,
      message: 'Inicio de sesión exitoso',
      token,
      user: { id: user.id, nombre: user.nombre, correo: user.correo, rol: user.rol }
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error interno en login', error: error.message });
  }
};

exports.register = async (req, res) => {
  try {
    const { nombre, correo, telefono, password, rol } = req.body;
    if (!nombre || !correo || !password) {
      return res.status(400).json({ ok: false, message: 'Nombre, correo y contraseña son obligatorios' });
    }

    const [exists] = await pool.query('SELECT id FROM usuarios WHERE correo = ?', [correo.trim()]);
    if (exists.length > 0) {
      return res.status(409).json({ ok: false, message: 'El correo ya se encuentra registrado' });
    }

    const hash = await bcrypt.hash(password, 10);
    const rolFinal = ['CLIENTE', 'BARBERO'].includes(rol) ? rol : 'CLIENTE';

    const [result] = await pool.query(
      'INSERT INTO usuarios (nombre, correo, telefono, password_hash, rol) VALUES (?, ?, ?, ?, ?)',
      [nombre.trim(), correo.trim(), telefono || '', hash, rolFinal]
    );

    return res.status(201).json({
      ok: true,
      message: 'Usuario registrado exitosamente',
      id: result.insertId
    });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error al registrar usuario', error: error.message });
  }
};

exports.listarUsuarios = async (req, res) => {
  try {
    const { rol } = req.query;
    let sql = 'SELECT id, nombre, correo, telefono, rol, especialidad, activo FROM usuarios WHERE activo = 1';
    const params = [];
    if (rol) {
      sql += ' AND rol = ?';
      params.push(rol);
    }
    sql += ' ORDER BY nombre ASC';
    const [rows] = await pool.query(sql, params);
    return res.json({ ok: true, data: rows });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Error listando usuarios', error: error.message });
  }
};
