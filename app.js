// ============================================================
//  CONFIGURACIÓN — edita estas dos líneas con tus datos de Supabase
// ============================================================
const SUPABASE_URL = 'https://rvpanauumdozrftllpfw.supabase.co';       // ← pega aquí tu URL
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ2cGFuYXV1bWRvenJmdGxscGZ3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYzMDMxNTIsImV4cCI6MjA5MTg3OTE1Mn0.w6KDTvnUugj2zYN6inZiR9jc9QbQgnvJoY0esA06rAQ';            // ← pega aquí tu anon key
// ============================================================

const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Estado en memoria
let state = { eventos: [], tareas: [], equipo: [] };
let currentView = 'dashboard';
let calState = { month: 3, year: 2026 }; // Abril 2026

const TIPO_COLORS = {
  Torneo: '#1e40af', Comunión: '#92400e',
  Boda: '#9d174d', Empresa: '#166534', Otro: '#374151'
};
const TIPO_BADGE = {
  Torneo: 'badge-torneo', Comunión: 'badge-comunion',
  Boda: 'badge-boda', Empresa: 'badge-empresa', Otro: 'badge-otro'
};
const ESTADO_BADGE = {
  'Planificación': 'badge-planif', 'Confirmado': 'badge-confirm',
  'En curso': 'badge-encurso', 'Completado': 'badge-complet'
};
const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio',
               'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

// ============================================================
//  INICIALIZACIÓN
// ============================================================
async function init() {
  setMsg('Cargando eventos y tareas…');
  try {
    await loadAll();
    document.getElementById('app-loading').style.display = 'none';
    document.getElementById('app').style.display = 'flex';
    renderDashboard();
    suscribirCambios();
  } catch (e) {
    console.error(e);
    setMsg('Error de conexión. Revisa la URL y clave de Supabase en app.js');
  }
}

function setMsg(t) { document.getElementById('loading-msg').textContent = t; }

async function loadAll() {
  const [evRes, tRes, eqRes] = await Promise.all([
    db.from('eventos').select('*').order('fecha'),
    db.from('tareas').select('*').order('created_at'),
    db.from('equipo').select('*').order('nombre'),
  ]);
  if (evRes.error) throw evRes.error;
  if (tRes.error)  throw tRes.error;
  if (eqRes.error) throw eqRes.error;
  state.eventos = evRes.data || [];
  state.tareas  = tRes.data  || [];
  state.equipo  = eqRes.data || [];
}

// Actualizaciones en tiempo real para equipo compartido
function suscribirCambios() {
  const tablas = ['eventos', 'tareas', 'equipo'];
  tablas.forEach(tabla => {
    db.channel('public:' + tabla)
      .on('postgres_changes', { event: '*', schema: 'public', table: tabla }, async () => {
        setSyncStatus('syncing');
        await loadAll();
        renderView(currentView);
        setSyncStatus('ok');
      })
      .subscribe();
  });
}

function setSyncStatus(s) {
  const dot = document.querySelector('.sync-dot');
  const lbl = document.getElementById('sync-label');
  dot.className = 'sync-dot' + (s === 'ok' ? '' : s === 'syncing' ? ' syncing' : ' offline');
  lbl.textContent = s === 'ok' ? 'Conectado' : s === 'syncing' ? 'Sincronizando…' : 'Sin conexión';
}

// ============================================================
//  NAVEGACIÓN
// ============================================================
function showView(v) {
  document.querySelectorAll('.view').forEach(x => x.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(x => x.classList.remove('active'));
  document.getElementById('view-' + v).classList.add('active');

  document.querySelectorAll('.nav-link').forEach(el => {
    if (el.getAttribute('onclick') && el.getAttribute('onclick').includes("'" + v + "'"))
      el.classList.add('active');
  });

  currentView = v;
  const titles = {
    dashboard: 'Dashboard', eventos: 'Eventos', tareas: 'Tareas',
    equipo: 'Equipo', calendario: 'Calendario', asistente: 'Asistente IA'
  };
  document.getElementById('view-title').textContent = titles[v];

  const mainBtn = document.getElementById('main-action-btn');
  const expBtn  = document.getElementById('btn-export');

  mainBtn.style.display = v === 'asistente' ? 'none' : '';
  expBtn.style.display  = ['eventos','tareas','dashboard'].includes(v) ? '' : 'none';

  const fns = {
    dashboard: openEventoModal, eventos: openEventoModal,
    tareas: openTareaModal, equipo: openPersonaModal, calendario: openEventoModal
  };
  mainBtn.onclick = fns[v] || openEventoModal;

  if (v === 'tareas') populateTareaFilters();
  renderView(v);
}

function renderView(v) {
  if (v === 'dashboard')   renderDashboard();
  else if (v === 'eventos')    renderEventos();
  else if (v === 'tareas')     renderTareas();
  else if (v === 'equipo')     renderEquipo();
  else if (v === 'calendario') renderCalendario();
}

// ============================================================
//  HELPERS
// ============================================================
function fmtDate(d) {
  if (!d) return '';
  const p = d.split('-');
  return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : d;
}

function getEvNombre(id) {
  const e = state.eventos.find(e => e.id === id);
  return e ? e.nombre : '';
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

function esc(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ============================================================
//  MODALES
// ============================================================
function openEventoModal(id) {
  document.getElementById('evento-edit-id').value = id || '';
  if (id) {
    const ev = state.eventos.find(e => e.id === id) || {};
    document.getElementById('modal-evento-title').textContent = 'Editar evento';
    document.getElementById('ev-nombre').value    = ev.nombre || '';
    document.getElementById('ev-tipo').value      = ev.tipo || 'Torneo';
    document.getElementById('ev-fecha').value     = ev.fecha || '';
    document.getElementById('ev-estado').value    = ev.estado || 'Planificación';
    document.getElementById('ev-invitados').value = ev.invitados || '';
    document.getElementById('ev-responsable').value = ev.responsable || '';
    document.getElementById('ev-notas').value     = ev.notas || '';
  } else {
    document.getElementById('modal-evento-title').textContent = 'Nuevo evento';
    ['ev-nombre','ev-fecha','ev-invitados','ev-responsable','ev-notas']
      .forEach(i => document.getElementById(i).value = '');
    document.getElementById('ev-tipo').value   = 'Torneo';
    document.getElementById('ev-estado').value = 'Planificación';
  }
  document.getElementById('modal-evento').classList.add('open');
}

function openTareaModal(eventoId) {
  const sel  = document.getElementById('t-evento');
  const asel = document.getElementById('t-asignado');
  sel.innerHTML  = state.eventos.map(e => `<option value="${e.id}">${esc(e.nombre)}</option>`).join('');
  asel.innerHTML = '<option value="">Sin asignar</option>' +
    state.equipo.map(p => `<option value="${esc(p.nombre)}">${esc(p.nombre)}</option>`).join('');
  if (eventoId) sel.value = eventoId;
  ['t-nombre','t-notas','t-fecha'].forEach(i => document.getElementById(i).value = '');
  document.getElementById('t-prio').value = 'Media';
  document.getElementById('modal-tarea').classList.add('open');
}

function openPersonaModal() {
  ['p-nombre','p-rol','p-email'].forEach(i => document.getElementById(i).value = '');
  document.getElementById('modal-persona').classList.add('open');
}

function closeModal(id) { document.getElementById(id).classList.remove('open'); }

// ============================================================
//  GUARDAR — SUPABASE
// ============================================================
async function saveEvento() {
  const id = document.getElementById('evento-edit-id').value;
  const data = {
    nombre:      document.getElementById('ev-nombre').value || 'Sin nombre',
    tipo:        document.getElementById('ev-tipo').value,
    fecha:       document.getElementById('ev-fecha').value || null,
    estado:      document.getElementById('ev-estado').value,
    invitados:   parseInt(document.getElementById('ev-invitados').value) || null,
    responsable: document.getElementById('ev-responsable').value || null,
    notas:       document.getElementById('ev-notas').value || null,
  };
  setSyncStatus('syncing');
  let res;
  if (id) {
    res = await db.from('eventos').update(data).eq('id', id);
  } else {
    res = await db.from('eventos').insert(data);
  }
  if (res.error) { alert('Error al guardar: ' + res.error.message); return; }
  closeModal('modal-evento');
  await loadAll();
  setSyncStatus('ok');
  renderView(currentView);
  showToast(id ? 'Evento actualizado ✓' : 'Evento creado ✓');
}

async function saveTarea() {
  const data = {
    nombre:    document.getElementById('t-nombre').value || 'Sin nombre',
    evento_id: document.getElementById('t-evento').value || null,
    asignado:  document.getElementById('t-asignado').value || null,
    prioridad: document.getElementById('t-prio').value,
    fecha:     document.getElementById('t-fecha').value || null,
    notas:     document.getElementById('t-notas').value || null,
    completada: false,
  };
  setSyncStatus('syncing');
  const res = await db.from('tareas').insert(data);
  if (res.error) { alert('Error al guardar: ' + res.error.message); return; }
  closeModal('modal-tarea');
  await loadAll();
  setSyncStatus('ok');
  renderView(currentView);
  showToast('Tarea creada ✓');
}

async function savePersona() {
  const data = {
    nombre: document.getElementById('p-nombre').value || 'Sin nombre',
    rol:    document.getElementById('p-rol').value || null,
    email:  document.getElementById('p-email').value || null,
  };
  setSyncStatus('syncing');
  const res = await db.from('equipo').insert(data);
  if (res.error) { alert('Error al guardar: ' + res.error.message); return; }
  closeModal('modal-persona');
  await loadAll();
  setSyncStatus('ok');
  renderView(currentView);
  showToast('Persona añadida ✓');
}

async function toggleTarea(id) {
  const t = state.tareas.find(t => t.id === id);
  if (!t) return;
  const res = await db.from('tareas').update({ completada: !t.completada }).eq('id', id);
  if (res.error) return;
  t.completada = !t.completada;
  renderView(currentView);
  renderDashboard();
}

async function deleteEvento(id) {
  if (!confirm('¿Eliminar este evento y todas sus tareas?')) return;
  setSyncStatus('syncing');
  await db.from('tareas').delete().eq('evento_id', id);
  await db.from('eventos').delete().eq('id', id);
  await loadAll();
  setSyncStatus('ok');
  renderView(currentView);
  showToast('Evento eliminado');
}

async function deleteTarea(id) {
  await db.from('tareas').delete().eq('id', id);
  state.tareas = state.tareas.filter(t => t.id !== id);
  renderView(currentView);
  renderDashboard();
  showToast('Tarea eliminada');
}

async function deletePersona(id) {
  if (!confirm('¿Eliminar este miembro del equipo?')) return;
  await db.from('equipo').delete().eq('id', id);
  state.equipo = state.equipo.filter(p => p.id !== id);
  renderEquipo();
  showToast('Persona eliminada');
}

// ============================================================
//  RENDER DASHBOARD
// ============================================================
function renderDashboard() {
  const today = new Date(); today.setHours(0,0,0,0);
  const in4w  = new Date(today); in4w.setDate(in4w.getDate() + 28);
  const upEv  = state.eventos.filter(e => {
    if (!e.fecha) return false;
    const d = new Date(e.fecha);
    return d >= today && d <= in4w;
  });
  const pend  = state.tareas.filter(t => !t.completada);
  const urg   = pend.filter(t => t.prioridad === 'Alta');

  document.getElementById('m-eventos').textContent  = upEv.length;
  document.getElementById('m-tareas').textContent   = pend.length;
  document.getElementById('m-urgentes').textContent = urg.length;
  document.getElementById('m-equipo').textContent   = state.equipo.length;

  // Próximos eventos
  const evList = document.getElementById('dash-events');
  const sorted = [...state.eventos].sort((a,b) => (a.fecha||'') > (b.fecha||'') ? 1 : -1).slice(0, 6);
  evList.innerHTML = sorted.length
    ? sorted.map(e => `
      <div class="event-row">
        <div class="ev-dot" style="background:${TIPO_COLORS[e.tipo]||'#888'}"></div>
        <div class="ev-name">${esc(e.nombre)}</div>
        <div class="ev-date">${fmtDate(e.fecha)}</div>
        <span class="badge ${TIPO_BADGE[e.tipo]||'badge-otro'}">${e.tipo}</span>
      </div>`).join('')
    : '<div class="empty-state">Sin eventos próximos. ¡Añade el primero!</div>';

  // Tareas urgentes
  const tList = document.getElementById('dash-tasks');
  tList.innerHTML = urg.length
    ? urg.slice(0, 6).map(t => `
      <div class="task-row">
        <div class="task-check ${t.completada?'done':''}" onclick="toggleTarea('${t.id}')">${t.completada?'✓':''}</div>
        <div class="task-name ${t.completada?'done':''}">${esc(t.nombre)}</div>
        <div class="task-ev-lbl">${esc(getEvNombre(t.evento_id))}</div>
        ${t.asignado ? `<div class="task-who">${esc(t.asignado)}</div>` : ''}
      </div>`).join('')
    : '<div class="empty-state">Sin tareas urgentes ✓</div>';

  // Progreso por evento
  const prog = document.getElementById('dash-progress');
  const evConTareas = state.eventos.filter(e => state.tareas.some(t => t.evento_id === e.id));
  prog.innerHTML = evConTareas.length
    ? evConTareas.map(e => {
        const tot = state.tareas.filter(t => t.evento_id === e.id).length;
        const don = state.tareas.filter(t => t.evento_id === e.id && t.completada).length;
        const pct = tot > 0 ? Math.round(don/tot*100) : 0;
        return `<div class="progress-wrap">
          <div class="progress-meta">
            <span>${esc(e.nombre)}</span>
            <span class="progress-meta-right">${don}/${tot} · ${pct}%</span>
          </div>
          <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>`;
      }).join('')
    : '<div class="empty-state">Los eventos con tareas aparecerán aquí</div>';
}

// ============================================================
//  RENDER EVENTOS
// ============================================================
function renderEventos() {
  const tipoF  = document.getElementById('filter-tipo').value;
  const estadoF = document.getElementById('filter-estado').value;
  let evs = state.eventos.filter(e => {
    if (tipoF && e.tipo !== tipoF) return false;
    if (estadoF && e.estado !== estadoF) return false;
    return true;
  }).sort((a,b) => (a.fecha||'') > (b.fecha||'') ? 1 : -1);

  const cont = document.getElementById('eventos-list');
  if (!evs.length) {
    cont.innerHTML = '<div class="card"><div class="empty-state">No hay eventos. Pulsa "+ Nuevo evento".</div></div>';
    return;
  }
  cont.innerHTML = evs.map(e => {
    const tot = state.tareas.filter(t => t.evento_id === e.id).length;
    const don = state.tareas.filter(t => t.evento_id === e.id && t.completada).length;
    const pct = tot > 0 ? Math.round(don/tot*100) : 0;
    return `<div class="ev-card">
      <div class="ev-card-header">
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:4px;">
            <div class="ev-dot" style="background:${TIPO_COLORS[e.tipo]||'#888'};width:10px;height:10px;border-radius:50%;flex-shrink:0;"></div>
            <strong style="font-size:15px;font-weight:600;">${esc(e.nombre)}</strong>
            <span class="badge ${TIPO_BADGE[e.tipo]||'badge-otro'}">${e.tipo}</span>
            <span class="badge ${ESTADO_BADGE[e.estado]||'badge-planif'}">${e.estado}</span>
          </div>
          <div class="ev-card-meta">
            ${e.fecha ? `<span>📅 ${fmtDate(e.fecha)}</span>` : ''}
            ${e.invitados ? `<span>👥 ${e.invitados} invitados</span>` : ''}
            ${e.responsable ? `<span>👤 ${esc(e.responsable)}</span>` : ''}
          </div>
          ${e.notas ? `<div class="ev-card-notes">${esc(e.notas)}</div>` : ''}
          ${tot > 0 ? `
            <div style="margin-top:10px;">
              <div class="progress-meta"><span style="font-size:12px;color:#6b7280;">${don}/${tot} tareas completadas</span><span class="progress-meta-right">${pct}%</span></div>
              <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
            </div>` : ''}
        </div>
        <div class="ev-card-actions">
          <button class="btn btn-ghost btn-sm" onclick="openEventoModal('${e.id}')">Editar</button>
          <button class="btn btn-ghost btn-sm" onclick="openTareaModal('${e.id}')">+ Tarea</button>
          <button class="btn btn-danger btn-sm" onclick="deleteEvento('${e.id}')">×</button>
        </div>
      </div>
    </div>`;
  }).join('');
}

// ============================================================
//  RENDER TAREAS
// ============================================================
function populateTareaFilters() {
  const asel = document.getElementById('filter-asignado');
  const cur  = asel.value;
  asel.innerHTML = '<option value="">Todos</option>' +
    state.equipo.map(p => `<option value="${esc(p.nombre)}">${esc(p.nombre)}</option>`).join('');
  if (cur) asel.value = cur;
}

function renderTareas() {
  const prioF  = document.getElementById('filter-prio').value;
  const asigF  = document.getElementById('filter-asignado').value;
  const compF  = document.getElementById('filter-comp').value;
  let tareas = state.tareas.filter(t => {
    if (prioF && t.prioridad !== prioF) return false;
    if (asigF && t.asignado !== asigF)  return false;
    if (compF === 'pendiente'  && t.completada)  return false;
    if (compF === 'completada' && !t.completada) return false;
    return true;
  });
  tareas.sort((a,b) => { const p={Alta:0,Media:1,Baja:2}; return p[a.prioridad]-p[b.prioridad]; });

  const cont = document.getElementById('tareas-list');
  if (!tareas.length) {
    cont.innerHTML = '<div class="empty-state">No hay tareas con estos filtros.</div>';
    return;
  }
  const prioBadge = { Alta:'prio-alta', Media:'prio-media', Baja:'prio-baja' };
  cont.innerHTML = tareas.map(t => `
    <div class="task-row">
      <div class="task-check ${t.completada?'done':''}" onclick="toggleTarea('${t.id}')">${t.completada?'✓':''}</div>
      <div class="task-name ${t.completada?'done':''}">${esc(t.nombre)}</div>
      <div class="task-ev-lbl">${esc(getEvNombre(t.evento_id))}</div>
      ${t.asignado ? `<div class="task-who">${esc(t.asignado)}</div>` : ''}
      <span class="badge ${prioBadge[t.prioridad]||'prio-media'}">${t.prioridad}</span>
      ${t.fecha ? `<span style="font-size:11px;color:#9ca3af;flex-shrink:0;">${fmtDate(t.fecha)}</span>` : ''}
      <button onclick="deleteTarea('${t.id}')" style="background:none;border:none;cursor:pointer;color:#d1d5db;font-size:16px;padding:0 4px;flex-shrink:0;">×</button>
    </div>`).join('');
}

// ============================================================
//  RENDER EQUIPO
// ============================================================
function renderEquipo() {
  const grid = document.getElementById('equipo-grid');
  if (!state.equipo.length) {
    grid.innerHTML = '<div class="card"><div class="empty-state">No hay miembros. Añade a tu equipo.</div></div>';
  } else {
    grid.innerHTML = `<div class="equipo-grid">${state.equipo.map(p => {
      const ini  = p.nombre.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase();
      const pend = state.tareas.filter(t => t.asignado === p.nombre && !t.completada).length;
      return `<div class="persona-card">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
          <div class="persona-avatar">${ini}</div>
          <div>
            <div style="font-weight:600;font-size:14px;">${esc(p.nombre)}</div>
            <div style="font-size:12px;color:#6b7280;">${esc(p.rol||'Sin rol')}</div>
          </div>
        </div>
        ${p.email ? `<div style="font-size:12px;color:#9ca3af;margin-bottom:10px;">${esc(p.email)}</div>` : ''}
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:12px;color:#6b7280;">${pend} tarea${pend!==1?'s':''} pendiente${pend!==1?'s':''}</span>
          <button onclick="deletePersona('${p.id}')" style="background:none;border:none;cursor:pointer;color:#d1d5db;font-size:16px;">×</button>
        </div>
      </div>`;
    }).join('')}</div>`;
  }

  const carga = document.getElementById('carga-list');
  if (!state.equipo.length) { carga.innerHTML = '<div class="empty-state">Añade miembros del equipo</div>'; return; }
  carga.innerHTML = state.equipo.map(p => {
    const pend = state.tareas.filter(t => t.asignado === p.nombre && !t.completada).length;
    const don  = state.tareas.filter(t => t.asignado === p.nombre && t.completada).length;
    const tot  = pend + don;
    const pct  = tot > 0 ? Math.round(don/tot*100) : 0;
    return `<div style="display:flex;align-items:center;gap:14px;padding:10px 0;border-bottom:1px solid #f3f4f6;">
      <div style="min-width:130px;font-size:13px;font-weight:500;">${esc(p.nombre)}</div>
      <div style="flex:1;"><div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div></div>
      <div style="font-size:12px;color:#9ca3af;min-width:100px;text-align:right;">${pend} pend · ${don} hechas</div>
    </div>`;
  }).join('');
}

// ============================================================
//  RENDER CALENDARIO
// ============================================================
function renderCalendario() {
  const { month, year } = calState;
  const dias = ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
  document.getElementById('cal-header').innerHTML = dias.map(d => `<div class="cal-day-name">${d}</div>`).join('');
  document.getElementById('cal-month-label').textContent = MESES[month] + ' ' + year;

  const firstDay = new Date(year, month, 1);
  const lastDay  = new Date(year, month + 1, 0);
  let startDow = firstDay.getDay();
  if (startDow === 0) startDow = 7;
  startDow--;

  const today = new Date(); today.setHours(0,0,0,0);
  let cells = '';
  for (let i = 0; i < startDow; i++) cells += '<div></div>';
  for (let d = 1; d <= lastDay.getDate(); d++) {
    const ds = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const evs = state.eventos.filter(e => e.fecha === ds);
    const isT = new Date(year, month, d).getTime() === today.getTime();
    cells += `<div class="cal-cell ${evs.length?'has-event':''} ${isT?'is-today':''}" title="${evs.map(e=>e.nombre).join(', ')}">
      <div class="cal-cell-num">${d}</div>
      ${evs.map(e => `<div class="cal-dot" style="background:${TIPO_COLORS[e.tipo]||'#888'}"></div>`).join('')}
    </div>`;
  }
  document.getElementById('cal-grid').innerHTML = cells;

  const tipos = [...new Set(state.eventos.map(e => e.tipo))];
  document.getElementById('cal-legend').innerHTML = tipos.map(t =>
    `<div class="cal-legend-item">
      <div class="cal-dot" style="background:${TIPO_COLORS[t]};width:8px;height:8px;border-radius:50%;"></div>
      <span>${t}</span>
    </div>`).join('');
}

function changeMonth(dir) {
  calState.month += dir;
  if (calState.month > 11) { calState.month = 0; calState.year++; }
  if (calState.month < 0)  { calState.month = 11; calState.year--; }
  renderCalendario();
}

// ============================================================
//  EXPORTAR CSV
// ============================================================
function esc_csv(v) {
  const s = String(v === null || v === undefined ? '' : v);
  if (s.includes(',') || s.includes('"') || s.includes('\n'))
    return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function downloadCsv(filename, rows) {
  const csv  = rows.map(r => r.map(esc_csv).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function exportData() {
  const v = currentView;
  if (v === 'eventos') {
    const rows = [['Nombre','Tipo','Fecha','Estado','Invitados','Responsable','Tareas totales','Tareas completadas','Notas']];
    state.eventos.forEach(e => {
      const tot = state.tareas.filter(t => t.evento_id === e.id).length;
      const don = state.tareas.filter(t => t.evento_id === e.id && t.completada).length;
      rows.push([e.nombre, e.tipo, e.fecha||'', e.estado, e.invitados||'', e.responsable||'', tot, don, e.notas||'']);
    });
    downloadCsv('guadalhorce_eventos_2026.csv', rows);
  } else if (v === 'tareas') {
    const rows = [['Tarea','Evento','Asignado a','Prioridad','Fecha límite','Completada','Notas']];
    state.tareas.forEach(t => {
      rows.push([t.nombre, getEvNombre(t.evento_id), t.asignado||'', t.prioridad, t.fecha||'', t.completada?'Sí':'No', t.notas||'']);
    });
    downloadCsv('guadalhorce_tareas_2026.csv', rows);
  } else {
    // Dashboard → exporta ambos
    const r1 = [['Nombre','Tipo','Fecha','Estado','Invitados','Responsable','Notas']];
    state.eventos.forEach(e => r1.push([e.nombre, e.tipo, e.fecha||'', e.estado, e.invitados||'', e.responsable||'', e.notas||'']));
    downloadCsv('guadalhorce_eventos_2026.csv', r1);
    const r2 = [['Tarea','Evento','Asignado a','Prioridad','Fecha límite','Completada']];
    state.tareas.forEach(t => r2.push([t.nombre, getEvNombre(t.evento_id), t.asignado||'', t.prioridad, t.fecha||'', t.completada?'Sí':'No']));
    downloadCsv('guadalhorce_tareas_2026.csv', r2);
    showToast('Exportados: eventos + tareas');
    return;
  }
  showToast('CSV descargado ✓');
}

// ============================================================
//  ASISTENTE IA
// ============================================================
async function askAI(q) {
  document.getElementById('ai-input').value = q;
  sendAI();
}

async function sendAI() {
  const inp = document.getElementById('ai-input');
  const q   = inp.value.trim();
  if (!q) return;
  inp.value = '';
  const area = document.getElementById('ai-response-area');
  area.innerHTML = `<div class="ai-response"><span class="ai-spinner"></span>Pensando…</div>`;

  const ctx = `Eres un asistente experto en gestión de eventos para clubes de golf de alto nivel.
El usuario es Director de Operaciones del Real Guadalhorce Club de Golf (Málaga). Temporada 2026.
Eventos actuales: ${JSON.stringify(state.eventos.map(e => ({ nombre:e.nombre, tipo:e.tipo, fecha:e.fecha, estado:e.estado })))}.
Equipo: ${state.equipo.map(p => p.nombre + ' (' + (p.rol||'') + ')').join(', ') || 'ninguno aún'}.
Responde siempre en español, de forma concisa, práctica y profesional. Usa listas cuando corresponda.`;

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: ctx,
        messages: [{ role: 'user', content: q }]
      })
    });
    const data = await res.json();
    const text = data.content?.map(c => c.text || '').join('') || 'Sin respuesta.';
    area.innerHTML = `<div class="ai-response">${text.replace(/\n/g, '<br>')}</div>`;
  } catch (e) {
    area.innerHTML = `<div class="ai-response" style="color:#991b1b;">Error al conectar con el asistente IA.</div>`;
  }
}

// ============================================================
//  ARRANQUE
// ============================================================
window.addEventListener('DOMContentLoaded', init);
