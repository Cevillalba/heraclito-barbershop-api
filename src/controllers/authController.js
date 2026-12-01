const { Usuario } = require('../models');
const jwt = require('jsonwebtoken');

// Roles que cualquier persona puede elegir al registrarse.
const ROLES_PUBLICOS = ['CLIENTE', 'BARBERO'];

// Devuelve el usuario del token (si viene uno válido en la cabecera Authorization), o null.
const usuarioDelToken = (req) => {
  const token = (req.headers && req.headers.authorization || '').split(' ')[1];
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET || 'BarberShopProSecureKey2026');
  } catch (e) {
    return null;
  }
};

exports.registrar = async (req, res) => {
  try {
    const { nombre, email, password } = req.body;
    const rol = req.body.rol || 'CLIENTE';

    // DEF-003: validar los campos obligatorios antes de llegar a la base de datos.
    if (!nombre || !email || !password) {
      return res.status(400).json({ exito: false, mensaje: 'Complete el nombre, el correo y la contraseña.' });
    }
    // DEF-002: la API también exige una contraseña de mínimo 6 caracteres.
    if (String(password).length < 6) {
      return res.status(400).json({ exito: false, mensaje: 'La contraseña debe tener mínimo 6 caracteres.' });
    }
    // DEF-001: solo un administrador con sesión iniciada puede crear otro administrador.
    if (!ROLES_PUBLICOS.includes(rol)) {
      const actual = usuarioDelToken(req);
      if (rol !== 'ADMINISTRADOR' || !actual || actual.rol !== 'ADMINISTRADOR') {
        return res.status(403).json({ exito: false, mensaje: 'Solo un administrador puede crear usuarios con ese rol.' });
      }
    }

    const existe = await Usuario.findOne({ where: { email } });
    if (existe) {
      return res.status(400).json({ exito: false, mensaje: 'El correo ya está registrado.' });
    }
    const nuevoUsuario = await Usuario.create({ nombre, email, password, rol });
    return res.status(201).json({ exito: true, mensaje: 'Usuario creado exitosamente', datos: { id: nuevoUsuario.id, email: nuevoUsuario.email } });
  } catch (error) {
    return res.status(500).json({ exito: false, mensaje: 'Error interno en el servidor.' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const usuario = await Usuario.findOne({ where: { email } });
    if (!usuario || !(await usuario.validarPassword(password))) {
      return res.status(401).json({ exito: false, mensaje: 'Credenciales inválidas.' });
    }
    const token = jwt.sign(
      { id: usuario.id, email: usuario.email, rol: usuario.rol },
      process.env.JWT_SECRET || 'BarberShopProSecureKey2026',
      { expiresIn: '8h' }
    );
    return res.status(200).json({ exito: true, token });
  } catch (error) {
    return res.status(500).json({ exito: false, mensaje: 'Error al iniciar sesión.' });
  }
};