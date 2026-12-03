const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authRequired, allowRoles } = require('../middlewares/auth');
const authCtrl = require('../controllers/authController');
const servicioCtrl = require('../controllers/servicioController');
const citaCtrl = require('../controllers/citaController');
const pagoCtrl = require('../controllers/pagoController');

router.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, status: 'UP', db: 'CONNECTED', service: 'BarberShop PRO API' });
  } catch (error) {
    res.status(500).json({ ok: false, status: 'DOWN', db: 'ERROR', error: error.message });
  }
});

router.post('/auth/login', authCtrl.login);
router.post('/auth/register', authCtrl.register);
router.get('/usuarios', authRequired, authCtrl.listarUsuarios);

router.get('/servicios', servicioCtrl.listarServicios);
router.post('/servicios', authRequired, allowRoles('ADMIN'), servicioCtrl.crearServicio);

router.get('/citas', authRequired, citaCtrl.listarCitas);
router.post('/citas', authRequired, citaCtrl.agendarCita);
router.patch('/citas/:id', authRequired, citaCtrl.actualizarEstadoCita);

router.get('/pagos', authRequired, allowRoles('ADMIN', 'RECEPCION'), pagoCtrl.listarPagos);
router.post('/pagos', authRequired, allowRoles('ADMIN', 'RECEPCION'), pagoCtrl.registrarPago);

module.exports = router;
