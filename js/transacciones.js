import { supabase, requireAuth, formatSoles, formatFecha } from '../js/supabase.js';

const user = await requireAuth();
document.getElementById('userName').textContent = user.user_metadata?.full_name?.split(' ')[0] || user.email;

document.getElementById('btnLogout').addEventListener('click', async () => {
  await supabase.auth.signOut();
  window.location.replace('/index.html');
});

let allTransactions = [];
let currentPage = 1;
const itemsPerPage = 5;

// ── Cargar transacciones con filtros opcionales ────────
async function cargarTransacciones() {
  const tipo   = document.getElementById('filtroTipo').value;
  const desde  = document.getElementById('filtroDesde').value;
  const hasta  = document.getElementById('filtroHasta').value;

  let query = supabase
    .from('transacciones')
    .select(`*, cuentas(tipo, numero_cuenta)`)
    .eq('user_id', user.id)
    .order('fecha', { ascending: false });

  if (tipo)   query = query.eq('tipo', tipo);
  if (desde)  query = query.gte('fecha', desde);
  if (hasta)  query = query.lte('fecha', hasta + 'T23:59:59');

  const { data: txns, error } = await query;
  allTransactions = txns || [];
  currentPage = 1;
  renderTabla();
  renderResumen(allTransactions);
  renderPaginacion();
}

function renderTabla() {
  const start = (currentPage - 1) * itemsPerPage;
  const end = start + itemsPerPage;
  const txns = allTransactions.slice(start, end);

  const tbody = document.getElementById('txnBody');
  if (txns.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-4">
      <i class="bi bi-inbox fs-2 d-block mb-2"></i>No se encontraron transacciones con esos filtros.
    </td></tr>`;
    return;
  }
  tbody.innerHTML = txns.map(t => `
    <tr>
      <td class="ps-3 text-muted small">${formatFecha(t.fecha)}</td>
      <td>
        <div class="d-flex align-items-center gap-2">
          <i class="bi ${t.tipo === 'debito' ? 'bi-arrow-up-right-circle text-danger' : 'bi-arrow-down-left-circle text-success'} fs-5"></i>
          <span class="fw-semibold small">${t.descripcion}</span>
        </div>
      </td>
      <td class="text-muted small">
        ${t.cuentas ? (t.cuentas.tipo === 'corriente' ? 'Cta. Corriente' : 'Cta. Ahorro') : '—'}
      </td>
      <td>
        <span class="badge ${t.tipo === 'debito' ? 'badge-debito' : 'badge-credito'} px-2 py-1">
          ${t.tipo === 'debito' ? 'Débito' : 'Crédito'}
        </span>
      </td>
      <td class="text-end pe-3">
        <span class="${t.tipo === 'debito' ? 'monto-debito' : 'monto-credito'} fw-bold">
          ${t.tipo === 'debito' ? '- ' : '+ '}${formatSoles(t.monto)}
        </span>
      </td>
    </tr>
  `).join('');
}

function renderResumen(txns) {
  const debitos  = txns.filter(t => t.tipo === 'debito').reduce((s, t)  => s + Number(t.monto), 0);
  const creditos = txns.filter(t => t.tipo === 'credito').reduce((s, t) => s + Number(t.monto), 0);
  const neto = creditos - debitos;
  document.getElementById('resTotal').textContent    = txns.length;
  document.getElementById('resDebitos').textContent  = formatSoles(debitos);
  document.getElementById('resCreditoss').textContent = formatSoles(creditos);
  const netoEl = document.getElementById('resNeto');
  netoEl.textContent = formatSoles(Math.abs(neto));
  netoEl.className   = `fw-bold fs-5 ${neto >= 0 ? 'text-success' : 'text-danger'}`;
}

// ── Renderizar paginación ─────────────────────────────
function renderPaginacion() {
  const totalPages = Math.ceil(allTransactions.length / itemsPerPage);
  const pagEl = document.getElementById('paginacion');

  if (totalPages <= 1) {
    pagEl.innerHTML = '';
    return;
  }

  let html = '';
  if (currentPage > 1) {
    html += `<li class="page-item"><a class="page-link" href="#" data-page="${currentPage - 1}">Anterior</a></li>`;
  }

  for (let i = 1; i <= totalPages; i++) {
    html += `<li class="page-item ${i === currentPage ? 'active' : ''}"><a class="page-link" href="#" data-page="${i}">${i}</a></li>`;
  }

  if (currentPage < totalPages) {
    html += `<li class="page-item"><a class="page-link" href="#" data-page="${currentPage + 1}">Siguiente</a></li>`;
  }

  pagEl.innerHTML = html;

  // Eventos de clic
  pagEl.querySelectorAll('.page-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const page = parseInt(e.target.dataset.page);
      if (page && page !== currentPage) {
        currentPage = page;
        renderTabla();
        renderPaginacion();
      }
    });
  });
}

// Eventos filtros
document.getElementById('btnFiltrar').addEventListener('click', cargarTransacciones);
document.getElementById('btnLimpiar').addEventListener('click', () => {
  document.getElementById('filtroTipo').value  = '';
  document.getElementById('filtroDesde').value = '';
  document.getElementById('filtroHasta').value = '';
  cargarTransacciones();
});

// Carga inicial
cargarTransacciones();

// ── Toggle Modo Oscuro ───────────────────────────────
document.getElementById('toggleDarkMode').addEventListener('click', () => {
  document.body.classList.toggle('dark-mode');
  const icon = document.querySelector('#toggleDarkMode i');
  const text = document.querySelector('#toggleDarkMode span') || document.createTextNode('');
  if (document.body.classList.contains('dark-mode')) {
    icon.className = 'bi bi-sun';
    if (!document.querySelector('#toggleDarkMode span')) {
      document.getElementById('toggleDarkMode').innerHTML = '<i class="bi bi-sun"></i> Modo Claro';
    } else {
      document.querySelector('#toggleDarkMode span').textContent = ' Modo Claro';
    }
  } else {
    icon.className = 'bi bi-moon';
    if (!document.querySelector('#toggleDarkMode span')) {
      document.getElementById('toggleDarkMode').innerHTML = '<i class="bi bi-moon"></i> Modo Oscuro';
    } else {
      document.querySelector('#toggleDarkMode span').textContent = ' Modo Oscuro';
    }
  }
});