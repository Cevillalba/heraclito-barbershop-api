const API_URL = '/api';
let token = localStorage.getItem('bsp_token') || '';
let currentUser = JSON.parse(localStorage.getItem('bsp_user') || 'null');
let serviciosCache = [];
let citasCache = [];

function fillLogin(correo) {
  document.getElementById('loginCorreo').value = correo;
  document.getElementById('loginPassword').value = 'Admin123*';
}

function showAlert(elId, msg, isOk = true) {
  const el = document.getElementById(elId);
  el.textContent = msg;
  el.className = `alert ${isOk ? 'alert-ok' : 'alert-err'}`;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 5000);
}

async function apiFetch(endpoint, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || `Error HTTP ${res.status}`);
  return data;
}

async function handleLogin(e) {
  e.preventDefault();
  try {
    const correo = document.getElementById('loginCorreo').value;
    const password = document.getElementById('loginPassword').value;
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ correo, password })
    });
    token = res.token;
    currentUser = res.user;
    localStorage.setItem('bsp_token', token);
    localStorage.setItem('bsp_user', JSON.stringify(currentUser));
    iniciarPanel();
  } catch (err) {
    showAlert('loginAlert', err.message, false);
  }
}

function logout() {
  token = '';
  currentUser = null;
  localStorage.removeItem('bsp_token');
  localStorage.removeItem('bsp_user');
  document.getElementById('appSection').classList.add('hidden');
  document.getElementById('userBar').classList.add('hidden');
  document.getElementById('loginWrapper')?.classList.remove('hidden');
  document.getElementById('loginSection').classList.remove('hidden');
}

function showTab(tabId, btn) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(tabId).classList.remove('hidden');
  btn.classList.add('active');
}

async function iniciarPanel() {
  if (!token || !currentUser) return;
  document.getElementById('loginWrapper')?.classList.add('hidden');
  document.getElementById('loginSection').classList.add('hidden');
  document.getElementById('appSection').classList.remove('hidden');
  document.getElementById('userBar').classList.remove('hidden');
  document.getElementById('userInfo').textContent = `${currentUser.nombre} • Rol: ${currentUser.rol}`;

  const hoy = new Date().toISOString().split('T')[0];
  document.getElementById('citaFecha').value = hoy;

  if (currentUser.rol === 'CLIENTE') {
    document.getElementById('clienteSelectGroup').classList.add('hidden');
  } else {
    document.getElementById('clienteSelectGroup').classList.remove('hidden');
  }

  await Promise.all([cargarUsuarios(), cargarServicios(), cargarCitas()]);
  if (['ADMIN', 'RECEPCION'].includes(currentUser.rol)) {
    await cargarPagos();
  }
}

async function cargarUsuarios() {
  try {
    const [barberosRes, clientesRes] = await Promise.all([
      apiFetch('/usuarios?rol=BARBERO'),
      apiFetch('/usuarios?rol=CLIENTE')
    ]);
    const selBarbero = document.getElementById('citaBarbero');
    selBarbero.innerHTML = barberosRes.data.map(b => `<option value="${b.id}">${b.nombre} (${b.especialidad || 'General'})</option>`).join('');

    const selCliente = document.getElementById('citaCliente');
    selCliente.innerHTML = clientesRes.data.map(c => `<option value="${c.id}">${c.nombre}</option>`).join('');
  } catch (err) {
    console.error(err);
  }
}

async function cargarServicios() {
  try {
    const res = await apiFetch('/servicios');
    serviciosCache = res.data;
    document.getElementById('kpiServicios').textContent = serviciosCache.length;

    const selSrv = document.getElementById('citaServicio');
    selSrv.innerHTML = serviciosCache.map(s => `<option value="${s.id}">${s.nombre} — $${Number(s.precio).toLocaleString('es-CO')} (${s.duracion_min} min)</option>`).join('');

    const tbody = document.getElementById('tablaServicios');
    tbody.innerHTML = serviciosCache.map(s => `
      <tr>
        <td>#${s.id}</td>
        <td><strong>${s.nombre}</strong></td>
        <td>${s.descripcion || '-'}</td>
        <td>${s.duracion_min} min</td>
        <td>$${Number(s.precio).toLocaleString('es-CO')}</td>
      </tr>
    `).join('');
  } catch (err) {
    showAlert('globalAlert', err.message, false);
  }
}

async function crearServicio(e) {
  e.preventDefault();
  try {
    await apiFetch('/servicios', {
      method: 'POST',
      body: JSON.stringify({
        nombre: document.getElementById('srvNombre').value,
        descripcion: document.getElementById('srvDesc').value,
        precio: Number(document.getElementById('srvPrecio').value),
        duracion_min: Number(document.getElementById('srvDuracion').value)
      })
    });
    document.getElementById('servicioForm').reset();
    showAlert('globalAlert', 'Servicio registrado correctamente en el catálogo.');
    await cargarServicios();
  } catch (err) {
    showAlert('globalAlert', err.message, false);
  }
}

async function cargarCitas() {
  try {
    const res = await apiFetch('/citas');
    citasCache = res.data;
    document.getElementById('kpiCitas').textContent = citasCache.length;
    const activas = citasCache.filter(c => ['PENDIENTE', 'CONFIRMADA'].includes(c.estado)).length;
    document.getElementById('kpiPendientes').textContent = activas;

    const tbody = document.getElementById('tablaCitas');
    tbody.innerHTML = citasCache.map(c => `
      <tr>
        <td>#${c.id}</td>
        <td>${c.fecha} <strong>${c.hora_inicio}</strong></td>
        <td>${c.cliente_nombre}</td>
        <td>${c.barbero_nombre}</td>
        <td>${c.servicio_nombre} ($${Number(c.servicio_precio).toLocaleString('es-CO')})</td>
        <td><span class="status-pill st-${c.estado}">${c.estado}</span></td>
        <td>
          ${c.estado === 'PENDIENTE' && currentUser.rol !== 'CLIENTE' ? `<button class="btn-confirm" onclick="cambiarEstado(${c.id}, 'CONFIRMADA')">Confirmar</button>` : ''}
          ${['PENDIENTE', 'CONFIRMADA'].includes(c.estado) ? `<button class="btn-danger" onclick="cambiarEstado(${c.id}, 'CANCELADA')">Cancelar</button>` : '-'}
        </td>
      </tr>
    `).join('');

    const facturables = citasCache.filter(c => ['PENDIENTE', 'CONFIRMADA'].includes(c.estado) && !c.pago_id);
    const selPago = document.getElementById('pagoCitaId');
    selPago.innerHTML = facturables.length
      ? facturables.map(c => `<option value="${c.id}" data-precio="${c.servicio_precio}">Cita #${c.id} — ${c.cliente_nombre} (${c.servicio_nombre} - $${Number(c.servicio_precio).toLocaleString('es-CO')})</option>`).join('')
      : '<option value="">No hay citas pendientes por cobrar</option>';
    actualizarMontoSugerido();
  } catch (err) {
    showAlert('globalAlert', err.message, false);
  }
}

async function crearCita(e) {
  e.preventDefault();
  try {
    await apiFetch('/citas', {
      method: 'POST',
      body: JSON.stringify({
        cliente_id: document.getElementById('citaCliente').value,
        barbero_id: document.getElementById('citaBarbero').value,
        servicio_id: document.getElementById('citaServicio').value,
        fecha: document.getElementById('citaFecha').value,
        hora_inicio: document.getElementById('citaHora').value,
        observaciones: document.getElementById('citaObs').value
      })
    });
    document.getElementById('citaObs').value = '';
    showAlert('globalAlert', 'Cita agendada exitosamente (HTTP 201 Created).');
    await cargarCitas();
  } catch (err) {
    showAlert('globalAlert', err.message, false);
  }
}

async function cambiarEstado(id, estado) {
  try {
    await apiFetch(`/citas/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ estado })
    });
    showAlert('globalAlert', `Cita #${id} actualizada a ${estado}.`);
    await cargarCitas();
  } catch (err) {
    showAlert('globalAlert', err.message, false);
  }
}

function actualizarMontoSugerido() {
  const sel = document.getElementById('pagoCitaId');
  const opt = sel.options[sel.selectedIndex];
  const precio = opt ? opt.getAttribute('data-precio') : '';
  document.getElementById('pagoMonto').value = precio || '';
}

async function cargarPagos() {
  try {
    const res = await apiFetch('/pagos');
    document.getElementById('kpiCaja').textContent = `$${Number(res.totalRecaudado).toLocaleString('es-CO')}`;

    const tbody = document.getElementById('tablaPagos');
    tbody.innerHTML = res.data.map(p => `
      <tr>
        <td><strong>#REC-${p.id}</strong></td>
        <td>Cita #${p.cita_id}</td>
        <td>${p.cliente_nombre}</td>
        <td>${p.servicio_nombre}</td>
        <td>${p.metodo_pago} (${p.referencia || '-'})</td>
        <td><strong>$${Number(p.monto).toLocaleString('es-CO')}</strong></td>
      </tr>
    `).join('');
  } catch (err) {
  }
}

async function registrarPago(e) {
  e.preventDefault();
  const btn = document.getElementById('btnCobrar');
  btn.disabled = true;
  try {
    const cita_id = document.getElementById('pagoCitaId').value;
    if (!cita_id) throw new Error('Seleccione una cita válida para cobrar.');

    await apiFetch('/pagos', {
      method: 'POST',
      body: JSON.stringify({
        cita_id: Number(cita_id),
        monto: Number(document.getElementById('pagoMonto').value),
        metodo_pago: document.getElementById('pagoMetodo').value,
        referencia: document.getElementById('pagoRef').value
      })
    });
    document.getElementById('pagoRef').value = '';
    showAlert('globalAlert', 'Pago registrado y cita marcada como COMPLETADA.');
    await Promise.all([cargarCitas(), cargarPagos()]);
  } catch (err) {
    showAlert('globalAlert', err.message, false);
  } finally {
    btn.disabled = false;
  }
}

if (token && currentUser) {
  iniciarPanel();
}
