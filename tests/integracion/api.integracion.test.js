/**
 * Pruebas de integración - Heráclito Barbershop API
 * Ejecutan la API real (Express + Sequelize) contra una base de datos MySQL de pruebas
 * (barbershop_test). A diferencia de las pruebas unitarias, aquí NO hay simulaciones (mocks):
 * cada petición llega a la base de datos.
 *
 * Ejecutar:  npx jest tests/integracion --runInBand --verbose
 * Requiere:  MySQL encendido y las variables DB_* del archivo .env (usa la base barbershop_test).
 */
process.env.DB_NAME = 'barbershop_test';
require('dotenv').config();
process.env.DB_NAME = 'barbershop_test';

const request = require('supertest');
const app = require('../../src/app');
const { sequelize, Servicio } = require('../../src/models');

const API = '/api/v1';
const fechaFutura = (dias, hora = '10:00:00') => {
  const d = new Date(Date.now() + dias * 86400000);
  return `${d.toISOString().slice(0, 10)} ${hora}`;
};

let tokenCliente, tokenCliente2, tokenBarbero;
let idCliente, idCliente2, idBarbero;
let idCita;

const registrar = (nombre, email, rol, password = 'Clave123') =>
  request(app).post(`${API}/auth/registro`).send({ nombre, email, password, rol });
const login = (email, password = 'Clave123') =>
  request(app).post(`${API}/auth/login`).send({ email, password });
const idDelToken = (token) => JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString()).id;

beforeAll(async () => {
  await sequelize.sync({ force: true });
  await Servicio.bulkCreate([
    { id: 1, nombre: 'Corte + Barba', precio: 35000, duracion_min: 45 },
    { id: 2, nombre: 'Corte clásico', precio: 25000, duracion_min: 30 },
    { id: 3, nombre: 'Barba y perilla', precio: 20000, duracion_min: 25 }
  ]);
});

afterAll(async () => {
  await sequelize.close();
});

describe('Módulo de autenticación (integración con MySQL)', () => {
  test('INT-01 Registrar un cliente nuevo responde 201', async () => {
    const r = await registrar('Ana Cliente', 'ana@prueba.com', 'CLIENTE');
    expect(r.status).toBe(201);
    expect(r.body.exito).toBe(true);
  });

  test('INT-02 Registrar un correo repetido responde 400', async () => {
    const r = await registrar('Ana Repetida', 'ana@prueba.com', 'CLIENTE');
    expect(r.status).toBe(400);
    expect(r.body.mensaje).toBe('El correo ya está registrado.');
  });

  test('INT-03 Iniciar sesión con datos correctos devuelve un token JWT', async () => {
    await registrar('Bruno Barbero', 'bruno@prueba.com', 'BARBERO');
    await registrar('Carlos Cliente', 'carlos@prueba.com', 'CLIENTE');
    const r = await login('ana@prueba.com');
    expect(r.status).toBe(200);
    expect(r.body.token.split('.')).toHaveLength(3);
    tokenCliente = r.body.token;
    tokenBarbero = (await login('bruno@prueba.com')).body.token;
    tokenCliente2 = (await login('carlos@prueba.com')).body.token;
    idCliente = idDelToken(tokenCliente);
    idBarbero = idDelToken(tokenBarbero);
    idCliente2 = idDelToken(tokenCliente2);
  });

  test('INT-04 Iniciar sesión con contraseña incorrecta responde 401', async () => {
    const r = await login('ana@prueba.com', 'Equivocada9');
    expect(r.status).toBe(401);
    expect(r.body.mensaje).toBe('Credenciales inválidas.');
  });

  test('INT-05 La contraseña se guarda cifrada (bcrypt), no en texto plano', async () => {
    const [filas] = await sequelize.query("SELECT password FROM Usuarios WHERE email = 'ana@prueba.com'");
    expect(filas[0].password).not.toBe('Clave123');
    expect(filas[0].password.startsWith('$2')).toBe(true);
  });
});

describe('Seguridad de las rutas protegidas', () => {
  test('INT-06 Consultar citas sin token responde 401', async () => {
    const r = await request(app).get(`${API}/citas`);
    expect(r.status).toBe(401);
  });

  test('INT-07 Consultar citas con un token alterado responde 403', async () => {
    const r = await request(app).get(`${API}/citas`).set('Authorization', `Bearer ${tokenCliente}x`);
    expect(r.status).toBe(403);
  });
});

describe('Módulo de citas (integración con MySQL)', () => {
  test('INT-08 Agendar una cita válida responde 201 y guarda el precio del servicio', async () => {
    const r = await request(app).post(`${API}/citas/agendar`).set('Authorization', `Bearer ${tokenCliente}`)
      .send({ cliente_id: idCliente, barbero_id: idBarbero, servicio_id: 1, fecha_hora: fechaFutura(5) });
    expect(r.status).toBe(201);
    expect(Number(r.body.datos.precio_total)).toBe(35000);
    idCita = r.body.datos.id;
  });

  test('INT-09 Agendar con un barbero que no existe responde 404', async () => {
    const r = await request(app).post(`${API}/citas/agendar`).set('Authorization', `Bearer ${tokenCliente}`)
      .send({ cliente_id: idCliente, barbero_id: 999, servicio_id: 1, fecha_hora: fechaFutura(5) });
    expect(r.status).toBe(404);
  });

  test('INT-10 La lista de citas no expone la contraseña de los usuarios', async () => {
    const r = await request(app).get(`${API}/citas`).set('Authorization', `Bearer ${tokenCliente}`);
    expect(r.status).toBe(200);
    expect(JSON.stringify(r.body)).not.toContain('password');
  });

  test('INT-11 Un usuario ajeno a la cita no puede cancelarla (403)', async () => {
    const r = await request(app).put(`${API}/citas/${idCita}`).set('Authorization', `Bearer ${tokenCliente2}`)
      .send({ estado: 'CANCELADA' });
    expect(r.status).toBe(403);
  });

  test('INT-12 El cliente dueño cancela su cita (200, estado CANCELADA)', async () => {
    const r = await request(app).put(`${API}/citas/${idCita}`).set('Authorization', `Bearer ${tokenCliente}`)
      .send({ estado: 'CANCELADA' });
    expect(r.status).toBe(200);
    expect(r.body.datos.estado).toBe('CANCELADA');
  });

  test('INT-13 El cliente dueño elimina su cita y ya no aparece en la lista', async () => {
    const r = await request(app).delete(`${API}/citas/${idCita}`).set('Authorization', `Bearer ${tokenCliente}`);
    expect(r.status).toBe(200);
    const lista = await request(app).get(`${API}/citas`).set('Authorization', `Bearer ${tokenCliente}`);
    expect(lista.body.datos.find((c) => c.id === idCita)).toBeUndefined();
  });
});

/**
 * Reglas de negocio esperadas según los requerimientos (RF/RNF) que la API todavía no valida.
 * Se dejan como pruebas para comprobar el comportamiento: si fallan, se registra el defecto.
 */
describe('Reglas de negocio y validaciones (detección de defectos)', () => {
  test('INT-14 Registrarse públicamente como ADMINISTRADOR debe rechazarse (403)', async () => {
    const r = await registrar('Intruso', 'intruso@prueba.com', 'ADMINISTRADOR');
    expect(r.status).toBe(403);
  });

  test('INT-15 Registrarse con una contraseña de menos de 6 caracteres debe rechazarse (400)', async () => {
    const r = await registrar('Corta', 'corta@prueba.com', 'CLIENTE', '123');
    expect(r.status).toBe(400);
  });

  test('INT-16 Registrarse sin nombre debe responder 400 con un mensaje claro', async () => {
    const r = await request(app).post(`${API}/auth/registro`).send({ email: 'sinnombre@prueba.com', password: 'Clave123' });
    expect(r.status).toBe(400);
  });

  test('INT-17 Agendar una cita en una fecha pasada debe rechazarse (400)', async () => {
    const r = await request(app).post(`${API}/citas/agendar`).set('Authorization', `Bearer ${tokenCliente}`)
      .send({ cliente_id: idCliente, barbero_id: idBarbero, servicio_id: 2, fecha_hora: '2020-01-10 10:00:00' });
    expect(r.status).toBe(400);
  });

  test('INT-18 Un cliente no debe poder agendar a nombre de otro cliente (403)', async () => {
    const r = await request(app).post(`${API}/citas/agendar`).set('Authorization', `Bearer ${tokenCliente}`)
      .send({ cliente_id: idCliente2, barbero_id: idBarbero, servicio_id: 2, fecha_hora: fechaFutura(6) });
    expect(r.status).toBe(403);
  });

  test('INT-19 No se debe agendar dos citas al mismo barbero a la misma hora (409)', async () => {
    const cuerpo = { cliente_id: idCliente, barbero_id: idBarbero, servicio_id: 3, fecha_hora: fechaFutura(7, '15:00:00') };
    await request(app).post(`${API}/citas/agendar`).set('Authorization', `Bearer ${tokenCliente}`).send(cuerpo);
    const r = await request(app).post(`${API}/citas/agendar`).set('Authorization', `Bearer ${tokenCliente2}`)
      .send({ ...cuerpo, cliente_id: idCliente2 });
    expect(r.status).toBe(409);
  });

  test('INT-20 Un cliente solo debe ver sus propias citas', async () => {
    const r = await request(app).get(`${API}/citas`).set('Authorization', `Bearer ${tokenCliente2}`);
    const ajenas = r.body.datos.filter((c) => c.cliente_id !== idCliente2 && c.barbero_id !== idCliente2);
    expect(ajenas).toHaveLength(0);
  });
});
