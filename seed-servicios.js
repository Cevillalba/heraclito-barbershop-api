// Carga los 3 servicios del catálogo en la base de datos de la API.
// Ubicación: raíz de heraclito-barbershop-api. Ejecutar una sola vez: node seed-servicios.js
const sequelize = require('./src/config/database');
const { Servicio } = require('./src/models');

(async () => {
  await sequelize.sync();
  const servicios = [
    { id: 1, nombre: 'Corte + Barba', precio: 35000, duracion_min: 45 },
    { id: 2, nombre: 'Corte clásico', precio: 25000, duracion_min: 30 },
    { id: 3, nombre: 'Barba y perilla', precio: 20000, duracion_min: 25 },
  ];
  for (const s of servicios) await Servicio.upsert(s);
  console.log('Servicios creados:', await Servicio.count());
  process.exit(0);
})();
