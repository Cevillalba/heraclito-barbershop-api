const { crearCita } = require('../src/controllers/citaController');
const { Usuario, Servicio, Cita } = require('../src/models');

jest.mock('../src/models');

// Fecha siempre futura (antes la prueba usaba una fecha fija que con el tiempo quedó en el pasado).
const fechaFutura = () => new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10) + ' 15:00:00';
const respuesta = () => ({ status: jest.fn().mockReturnThis(), json: jest.fn() });

describe('Pruebas Unitarias - Módulo de Agendamiento', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Con jest.mock automático, Usuario.findOne y Cita.findOne comparten la misma función simulada:
    // la primera llamada devuelve el barbero y la segunda la cita que ocupa el horario (null = libre).
    Usuario.findOne.mockReset();
    Usuario.findOne.mockResolvedValueOnce({ id: 2, nombre: 'Barbero Carlos', rol: 'BARBERO' }).mockResolvedValueOnce(null);
    Servicio.findByPk.mockResolvedValue({ id: 3, nombre: 'Corte + Barba', precio: 35000 });
  });

  test('Debe agendar una cita correctamente y retornar HTTP 201', async () => {
    const req = { body: { cliente_id: 1, barbero_id: 2, servicio_id: 3, fecha_hora: fechaFutura() }, usuario: { id: 1, rol: 'CLIENTE' } };
    const res = respuesta();
    Cita.create.mockResolvedValue({ id: 101, ...req.body, estado: 'CONFIRMADA' });
    await crearCita(req, res);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ exito: true }));
  });

  test('Rechaza una fecha pasada con HTTP 400 (DEF-004)', async () => {
    const req = { body: { barbero_id: 2, servicio_id: 3, fecha_hora: '2020-01-10 10:00:00' }, usuario: { id: 1, rol: 'CLIENTE' } };
    const res = respuesta();
    await crearCita(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(Cita.create).not.toHaveBeenCalled();
  });

  test('Un cliente no puede agendar a nombre de otro: HTTP 403 (DEF-005)', async () => {
    const req = { body: { cliente_id: 7, barbero_id: 2, servicio_id: 3, fecha_hora: fechaFutura() }, usuario: { id: 1, rol: 'CLIENTE' } };
    const res = respuesta();
    await crearCita(req, res);
    expect(res.status).toHaveBeenCalledWith(403);
  });

  test('Si el barbero ya tiene cita a esa hora responde HTTP 409 (DEF-006)', async () => {
    Usuario.findOne.mockReset();
    Usuario.findOne.mockResolvedValueOnce({ id: 2, rol: 'BARBERO' }).mockResolvedValueOnce({ id: 50 });
    const req = { body: { barbero_id: 2, servicio_id: 3, fecha_hora: fechaFutura() }, usuario: { id: 1, rol: 'CLIENTE' } };
    const res = respuesta();
    await crearCita(req, res);
    expect(res.status).toHaveBeenCalledWith(409);
  });
});
