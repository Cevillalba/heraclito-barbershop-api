jest.mock('../src/config/db', () => ({ query: jest.fn(), getConnection: jest.fn() }));
const pool = require('../src/config/db');
const { actualizarEstadoCita, agendarCita } = require('../src/controllers/citaController');

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};
const CITA = { id: 7, cliente_id: 5, barbero_id: 3 };

describe('PATCH /citas/:id - control de acceso', () => {
  beforeEach(() => {
    pool.query.mockReset();
    pool.query.mockResolvedValueOnce([[CITA]]).mockResolvedValue([{}]);
  });

  test('un cliente NO puede cancelar la cita de otro cliente (403)', async () => {
    const res = mockRes();
    await actualizarEstadoCita({ params: { id: 7 }, body: { estado: 'CANCELADA' }, user: { id: 6, rol: 'CLIENTE' } }, res);
    expect(res.status).toHaveBeenCalledWith(403);
  });

  test('un cliente SI puede cancelar su propia cita', async () => {
    const res = mockRes();
    await actualizarEstadoCita({ params: { id: 7 }, body: { estado: 'CANCELADA' }, user: { id: 5, rol: 'CLIENTE' } }, res);
    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true }));
  });

  test('un cliente NO puede confirmar su propia cita (403)', async () => {
    const res = mockRes();
    await actualizarEstadoCita({ params: { id: 7 }, body: { estado: 'CONFIRMADA' }, user: { id: 5, rol: 'CLIENTE' } }, res);
    expect(res.status).toHaveBeenCalledWith(403);
  });

  test('un barbero NO puede modificar citas de otro barbero (403)', async () => {
    const res = mockRes();
    await actualizarEstadoCita({ params: { id: 7 }, body: { estado: 'CONFIRMADA' }, user: { id: 9, rol: 'BARBERO' } }, res);
    expect(res.status).toHaveBeenCalledWith(403);
  });

  test('recepcion puede confirmar cualquier cita', async () => {
    const res = mockRes();
    await actualizarEstadoCita({ params: { id: 7 }, body: { estado: 'CONFIRMADA' }, user: { id: 2, rol: 'RECEPCION' } }, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: true }));
  });
});

describe('POST /citas - fechas', () => {
  test('rechaza una cita con fecha pasada (400)', async () => {
    const res = mockRes();
    await agendarCita({
      body: { barbero_id: 3, servicio_id: 1, fecha: '2020-01-01', hora_inicio: '10:00' },
      user: { id: 5, rol: 'CLIENTE' }
    }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });
});
