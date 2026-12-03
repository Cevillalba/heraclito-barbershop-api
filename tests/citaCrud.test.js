const { actualizarCita, eliminarCita } = require('../src/controllers/citaController');
const { Usuario, Servicio, Cita } = require('../src/models');

jest.mock('../src/models');

// Respuesta simulada de Express: permite revisar el código HTTP y el JSON enviado.
const crearRes = () => ({ status: jest.fn().mockReturnThis(), json: jest.fn() });

describe('Pruebas Unitarias - Actualizar y eliminar citas', () => {
  let citaExistente;

  beforeEach(() => {
    jest.clearAllMocks();
    citaExistente = {
      id: 10, cliente_id: 1, barbero_id: 2, servicio_id: 1, estado: 'CONFIRMADA',
      update: jest.fn().mockResolvedValue(true),
      destroy: jest.fn().mockResolvedValue(true)
    };
    Cita.findByPk.mockResolvedValue(citaExistente);
  });

  test('PUT: el cliente dueño actualiza el estado y responde 200', async () => {
    const req = { params: { id: 10 }, body: { estado: 'CANCELADA' }, usuario: { id: 1, rol: 'CLIENTE' } };
    const res = crearRes();
    await actualizarCita(req, res);
    expect(citaExistente.update).toHaveBeenCalledWith({ estado: 'CANCELADA' });
    expect(res.status).toHaveBeenCalledWith(200);
  });

  test('PUT: al cambiar de servicio recalcula el precio_total', async () => {
    // Con jest.mock automático, Cita.findByPk y Servicio.findByPk comparten la misma función simulada;
    // por eso se encadenan las respuestas en el orden en que el controlador las consulta.
    Cita.findByPk.mockResolvedValueOnce(citaExistente).mockResolvedValueOnce({ id: 3, precio: 20000 });
    const req = { params: { id: 10 }, body: { servicio_id: 3 }, usuario: { id: 99, rol: 'ADMINISTRADOR' } };
    const res = crearRes();
    await actualizarCita(req, res);
    expect(citaExistente.update).toHaveBeenCalledWith({ servicio_id: 3, precio_total: 20000 });
    expect(res.status).toHaveBeenCalledWith(200);
  });

  test('PUT: estado inválido responde 400', async () => {
    const req = { params: { id: 10 }, body: { estado: 'INVENTADO' }, usuario: { id: 1, rol: 'CLIENTE' } };
    const res = crearRes();
    await actualizarCita(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(citaExistente.update).not.toHaveBeenCalled();
  });

  test('PUT: un barbero que no existe responde 404', async () => {
    Usuario.findOne.mockResolvedValue(null);
    const req = { params: { id: 10 }, body: { barbero_id: 77 }, usuario: { id: 1, rol: 'CLIENTE' } };
    const res = crearRes();
    await actualizarCita(req, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test('PUT: sin datos para actualizar responde 400', async () => {
    const req = { params: { id: 10 }, body: {}, usuario: { id: 1, rol: 'CLIENTE' } };
    const res = crearRes();
    await actualizarCita(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('PUT: una cita que no existe responde 404', async () => {
    Cita.findByPk.mockResolvedValue(null);
    const req = { params: { id: 999 }, body: { estado: 'CANCELADA' }, usuario: { id: 1, rol: 'CLIENTE' } };
    const res = crearRes();
    await actualizarCita(req, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test('PUT: un usuario ajeno a la cita recibe 403', async () => {
    const req = { params: { id: 10 }, body: { estado: 'CANCELADA' }, usuario: { id: 55, rol: 'CLIENTE' } };
    const res = crearRes();
    await actualizarCita(req, res);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(citaExistente.update).not.toHaveBeenCalled();
  });

  test('DELETE: el administrador elimina la cita y responde 200', async () => {
    const req = { params: { id: 10 }, usuario: { id: 99, rol: 'ADMINISTRADOR' } };
    const res = crearRes();
    await eliminarCita(req, res);
    expect(citaExistente.destroy).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
  });

  test('DELETE: una cita que no existe responde 404', async () => {
    Cita.findByPk.mockResolvedValue(null);
    const req = { params: { id: 999 }, usuario: { id: 99, rol: 'ADMINISTRADOR' } };
    const res = crearRes();
    await eliminarCita(req, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test('DELETE: un usuario ajeno a la cita recibe 403', async () => {
    const req = { params: { id: 10 }, usuario: { id: 55, rol: 'CLIENTE' } };
    const res = crearRes();
    await eliminarCita(req, res);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(citaExistente.destroy).not.toHaveBeenCalled();
  });
});
