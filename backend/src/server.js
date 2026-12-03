const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const apiRoutes = require('./routes/apiRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use('/api', apiRoutes);

const frontendPath = path.join(__dirname, '../../frontend/public');
app.use(express.static(frontendPath));

app.get('*', (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log('=====================================================');
  console.log(`  BarberShop PRO (Heráclito Barbershop) - SENA ADSO`);
  console.log(`  Web App & API REST activa en: http://localhost:${PORT}`);
  console.log('=====================================================');
});
