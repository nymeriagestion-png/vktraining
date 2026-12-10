(function () {
  const DB = window.GymDB;
  let db = DB.loadDB();

  const nowDate = new Date();
  const state = {
    role: 'trainer',           // 'trainer' | 'member'
    tab: 'dashboard',
    activeMemberId: db.members[0] ? db.members[0].id : '',
    selectedMemberId: db.members[0] ? db.members[0].id : '',
    profileCalYear: nowDate.getFullYear(),
    profileCalMonth: nowDate.getMonth(),
    memberSearch: '',
    memberFilter: 'all',
    aptFilter: 'upcoming',
    classDate: DB.toISODate(nowDate),
    dbTableView: 'members',
    progMemberFilter: db.members[0] ? db.members[0].id : '',
    notifyContext: null        // { member, subject, message, category }
  };

  const TRAINER_TABS = [
    { id: 'dashboard', icon: '📊', label: 'Inicio' },
    { id: 'members', icon: '👥', label: 'Socios' },
    { id: 'appointments', icon: '📅', label: 'Citas' },
    { id: 'diets', icon: '🥗', label: 'Dietas' },
    { id: 'classes', icon: '📆', label: 'Clases' },
    { id: 'training', icon: '💪', label: 'Rutinas y Progreso' },
    { id: 'database', icon: '🗄️', label: 'Base de Datos' }
  ];

  const MEMBER_TABS = [
    { id: 'm_home', icon: '🏠', label: 'Mi Resumen' },
    { id: 'm_classes', icon: '📆', label: 'Mis Clases' },
    { id: 'm_diet', icon: '🥗', label: 'Mi Dieta' },
    { id: 'm_appointments', icon: '📅', label: 'Mis Citas' },
    { id: 'm_progress', icon: '📈', label: 'Progreso y Rutina' }
  ];

  const DIET_TEMPLATES = {
    deficit: {
      name: 'Plan Definición 2.000 kcal',
      goal: 'Pérdida de grasa manteniendo masa muscular',
      calories: 2000,
      proteinG: 165,
      carbsG: 185,
      fatG: 65,
      waterL: 3.0,
      notes: 'Priorizar proteína magra y verdura en comida/cena. 8.000-10.000 pasos diarios.',
      meals: [
        { name: 'Desayuno', items: '50g avena + 250ml leche desnatada/soja + 30g proteína + 80g arándanos' },
        { name: 'Media Mañana', items: '2 tortitas de maíz + 100g pavo braseado + 1 pieza fruta' },
        { name: 'Comida', items: '180g pechuga pollo/pavo + 65g arroz basmati (seco) + ensalada + 1 cda AOVE' },
        { name: 'Merienda', items: '1 yogur proteico 0% + 15g almendras + 1 kiwi' },
        { name: 'Cena', items: '200g pescado blanco o salmón + 250g verduras a la plancha + 120g patata cocida' }
      ]
    },
    mant: {
      name: 'Plan Mantenimiento Equilibrado 2.300 kcal',
      goal: 'Rendimiento y composición corporal estable',
      calories: 2300,
      proteinG: 150,
      carbsG: 265,
      fatG: 70,
      waterL: 2.6,
      notes: 'Mantener horarios regulares. Aceptable 1 comida libre controlada el fin de semana.',
      meals: [
        { name: 'Desayuno', items: '2 huevos revueltos + 2 tostadas integrales con tomate y 1 cda AOVE + café' },
        { name: 'Media Mañana', items: '1 yogur griego natural + 40g granola + 1 plátano' },
        { name: 'Comida', items: '170g ternera/pollo + 90g pasta o arroz + salsa casera + verdura' },
        { name: 'Merienda', items: 'Sándwich pan integral con 100g atún o pavo + 1 manzana' },
        { name: 'Cena', items: '180g salmón/merluza + 200g boniato al horno + ensalada variada' }
      ]
    },
    volumen: {
      name: 'Plan Volumen Limpio 2.850 kcal',
      goal: 'Ganancia de masa muscular y fuerza',
      calories: 2850,
      proteinG: 175,
      carbsG: 365,
      fatG: 75,
      waterL: 3.2,
      notes: 'Superávit controlado +250-350 kcal. Suplementación opcional: 5g creatina diaria.',
      meals: [
        { name: 'Desayuno', items: '80g avena + 300ml leche + 1 plátano + 30g proteína + 20g crema cacahuete' },
        { name: 'Media Mañana', items: 'Bocadillo integral (100g pan) con 120g pavo y queso fresco + fruta' },
        { name: 'Comida', items: '200g pollo/ternera + 120g arroz o pasta (en seco) + verduras + 1 cda AOVE' },
        { name: 'Merienda Pre/Post', items: '30g whey + 50g crema de arroz o 3 tortitas + 1 plátano + 20g nueces' },
        { name: 'Cena', items: '200g salmón/pollo + 250g patata cocida/asada + ensalada completa con AOVE' }
      ]
    }
  };

  // ==================== HELPERS ====================
  function $(id) {
    return document.getElementById(id);
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initials(name) {
    return String(name || 'S')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0] || '')
      .join('')
      .toUpperCase() || 'S';
  }

  function getMember(id) {
    return db.members.find((m) => m.id === id) || null;
  }

  function getClass(id) {
    return db.classes.find((c) => c.id === id) || null;
  }

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 3200);
  }

  function persist() {
    DB.saveDB(db);
  }

  function openModal(id) {
    $(id).classList.add('open');
  }

  function closeModal(id) {
    $(id).classList.remove('open');
  }

  function statusBadge(status) {
    const map = {
      confirmed: ['Confirmada', 'badge-green'],
      pending: ['Pendiente', 'badge-amber'],
      completed: ['Completada', 'badge-indigo'],
      cancelled: ['Cancelada', 'badge-red'],
      waitlist: ['Lista espera', 'badge-amber'],
      active: ['Activo', 'badge-green'],
      paused: ['Pausado', 'badge-gray']
    };
    const [label, cls] = map[status] || [status || '—', 'badge-gray'];
    return `<span class="badge ${cls}">${esc(label)}</span>`;
  }

  function planBadge(planType) {
    const p = planType === 'premium' ? 'premium' : 'estandar';
    return p === 'premium'
      ? '<span class="badge tier-premium">⭐ Premium</span>'
      : '<span class="badge tier-estandar">Estándar</span>';
  }

  function tierBadge(tier) {
    const t = tier === 'premium' ? 'premium' : 'estandar';
    return t === 'premium'
      ? '<span class="badge tier-premium">Solo Premium</span>'
      : '<span class="badge tier-estandar">Tarifa Estándar</span>';
  }

  function formatDaysList(days) {
    return (days || [])
      .slice()
      .sort((a, b) => (a === 0 ? 7 : a) - (b === 0 ? 7 : b))
      .map((d) => DB.DAY_NAMES[d])
      .join(' · ');
  }

  function fillMemberSelect(selectId, selectedId) {
    const sel = $(selectId);
    if (!sel) return;
    if (!db.members.length) {
      sel.innerHTML = '<option value="">No hay socios todavía</option>';
      return;
    }
    sel.innerHTML = db.members
      .map((m) => `<option value="${esc(m.id)}" ${m.id === selectedId ? 'selected' : ''}>${esc(m.name)}</option>`)
      .join('');
  }

  // ==================== NAVIGATION & ROLE ====================
  function setRole(role) {
    state.role = role;
    if (role === 'member') {
      if (!getMember(state.activeMemberId) && db.members.length) {
        state.activeMemberId = db.members[0].id;
      }
      state.tab = 'm_home';
    } else {
      state.tab = 'dashboard';
    }
    renderAll();
  }

  function switchTab(tabId) {
    state.tab = tabId;
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderChrome() {
    $('brand-gym-name').textContent = db.meta.gymName || 'VK Training';
    $('brand-role-sub').textContent = state.role === 'trainer' ? 'Entrenamiento y Nutrición' : 'Portal del Socio';
    $('nav-section-title').textContent = state.role === 'trainer' ? 'Gestión del Centro' : 'Mi Área Personal';

    $('btn-role-trainer').className = 'role-btn' + (state.role === 'trainer' ? ' active' : '');
    $('btn-role-member').className = 'role-btn' + (state.role === 'member' ? ' member-active' : '');

    const impSel = $('member-impersonate-select');
    if (state.role === 'member') {
      impSel.style.display = 'inline-block';
      fillMemberSelect('member-impersonate-select', state.activeMemberId);
    } else {
      impSel.style.display = 'none';
    }

    const tabs = state.role === 'trainer' ? TRAINER_TABS : MEMBER_TABS;
    const today = DB.toISODate(new Date());
    const todayAptsCount = db.appointments.filter((a) => a.date === today && a.status !== 'cancelled').length;

    $('side-nav').innerHTML = tabs
      .map((t) => {
        let badge = '';
        if (t.id === 'members') badge = `<span class="nav-badge">${db.members.length}</span>`;
        if (t.id === 'appointments' && todayAptsCount) badge = `<span class="nav-badge">${todayAptsCount} hoy</span>`;
        if (t.id === 'classes') badge = `<span class="nav-badge">${db.classes.length}</span>`;
        return `<button class="nav-item ${state.tab === t.id ? 'active' : ''}" data-tab="${t.id}">
          <span>${t.icon}</span><span>${esc(t.label)}</span>${badge}
        </button>`;
      })
      .join('');

    const mobileSlice = tabs.slice(0, 5);
    $('mobile-nav').innerHTML = mobileSlice
      .map((t) => `<button class="mobile-nav-btn ${state.tab === t.id ? 'active' : ''}" data-tab="${t.id}">
        <span style="font-size:17px">${t.icon}</span><span>${esc(t.label.split(' ')[0])}</span>
      </button>`)
      .join('');

    const curTab = tabs.find((t) => t.id === state.tab);
    if (state.tab === 'member_profile') {
      const pm = getMember(state.selectedMemberId);
      $('page-title').textContent = `👤 Ficha de Socio · ${pm ? pm.name : ''}`;
    } else {
      $('page-title').textContent = curTab ? `${curTab.icon} ${curTab.label}` : 'VK Training';
    }
  }

  function renderAll() {
    renderChrome();
    const container = $('main-content');
    if (state.role === 'trainer') {
      switch (state.tab) {
        case 'dashboard': container.innerHTML = renderDashboard(); break;
        case 'members': container.innerHTML = renderMembersView(); break;
        case 'member_profile': container.innerHTML = renderMemberProfileView(); break;
        case 'appointments': container.innerHTML = renderAppointmentsView(); break;
        case 'diets': container.innerHTML = renderDietsView(); break;
        case 'classes': container.innerHTML = renderClassesView(); break;
        case 'training': container.innerHTML = renderTrainingView(); break;
        case 'database': container.innerHTML = renderDatabaseView(); break;
        default: container.innerHTML = renderDashboard();
      }
    } else {
      switch (state.tab) {
        case 'm_home': container.innerHTML = renderMemberHome(); break;
        case 'm_classes': container.innerHTML = renderMemberClasses(); break;
        case 'm_diet': container.innerHTML = renderMemberDiet(); break;
        case 'm_appointments': container.innerHTML = renderMemberAppointments(); break;
        case 'm_progress': container.innerHTML = renderMemberProgress(); break;
        default: container.innerHTML = renderMemberHome();
      }
    }
  }

  // ==================== TRAINER: DASHBOARD ====================
  function renderDashboard() {
    const today = DB.toISODate(new Date());
    const activeMembers = db.members.filter((m) => m.status === 'active').length;
    const todayApts = db.appointments
      .filter((a) => a.date === today && a.status !== 'cancelled')
      .sort((a, b) => a.time.localeCompare(b.time));
    const pendingRequests = db.appointments.filter((a) => a.status === 'pending').length;

    const wd = DB.getWeekday(today);
    const todayClasses = db.classes.filter((c) => c.active && (c.daysOfWeek || []).includes(wd));

    return `
      <div class="card" style="background:linear-gradient(135deg,#090d16,#131c2e); color:#fff; border:none;">
        <div class="card-header" style="margin-bottom:8px;">
          <div style="display:flex; align-items:center; gap:14px;">
            <img src="logo.png" alt="VK Training" style="width:56px; height:56px; border-radius:50%; background:#fff; padding:2px; object-fit:cover;" />
            <div>
              <div style="font-size:12px; color:#22d3ee; font-weight:800; text-transform:uppercase;">${esc(db.meta.gymName || 'VK Training')} · ${DB.formatDateES(today)}</div>
              <div style="font-size:21px; font-weight:800; margin-top:2px;">Bienvenido, ${esc(db.meta.trainerName)}</div>
            </div>
          </div>
          <div class="btn-row">
            <button class="btn btn-primary btn-sm" onclick="GymApp.openAppointmentModal()">+ Nueva Cita</button>
            <button class="btn btn-accent btn-sm" onclick="GymApp.openDietModal()">+ Nueva Dieta</button>
            <button class="btn btn-outline btn-sm" style="color:#fff; border-color:rgba(255,255,255,0.25)" onclick="GymApp.openEnrollModal()">🗓️ Inscribir Socio (X meses)</button>
          </div>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Socios Activos</div>
          <div class="stat-value">${activeMembers}</div>
          <div class="stat-sub">${db.members.length} registrados en total</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Citas Hoy / Pendientes</div>
          <div class="stat-value">${todayApts.length} <span style="font-size:15px; color:var(--warning);">(${pendingRequests} pend.)</span></div>
          <div class="stat-sub">Agenda 1-a-1</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Dietas Activas</div>
          <div class="stat-value">${db.diets.filter((d) => d.active).length}</div>
          <div class="stat-sub">Planes nutricionales</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Reservas Futuras Clases</div>
          <div class="stat-value">${db.classBookings.filter((b) => b.date >= today && b.status !== 'cancelled').length}</div>
          <div class="stat-sub">${db.classEnrollments.length} inscripciones por meses</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div class="card-title">📅 Citas de Hoy (${todayApts.length})</div>
            <button class="btn btn-soft btn-sm" onclick="GymApp.switchTab('appointments')">Ver todas</button>
          </div>
          <div class="item-list">
            ${todayApts.length ? todayApts.map((a) => renderAppointmentRow(a, true)).join('') : '<div class="row-sub">No hay citas programadas para hoy.</div>'}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">📆 Clases de Hoy (${todayClasses.length})</div>
            <button class="btn btn-soft btn-sm" onclick="GymApp.switchTab('classes')">Gestionar clases</button>
          </div>
          <div class="item-list">
            ${todayClasses.length ? todayClasses.map((c) => renderSessionSummaryRow(c, today)).join('') : '<div class="row-sub">Hoy no hay clases dirigidas configuradas.</div>'}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">📣 Últimos Avisos Enviados (WhatsApp / Correo)</div>
        </div>
        <div class="item-list">
          ${db.notifications.slice(0, 5).map((n) => {
            const m = getMember(n.memberId);
            return `<div class="list-row">
              <div>
                <div class="row-title">${n.channel === 'whatsapp' ? '💬 WhatsApp' : '✉️ Correo'} · ${esc(m ? m.name : 'Socio')}</div>
                <div class="row-sub">${esc(n.category)} — ${esc(n.summary)}</div>
              </div>
              <span class="badge badge-gray">${new Date(n.sentAt).toLocaleString('es-ES')}</span>
            </div>`;
          }).join('') || '<div class="row-sub">Aún no se han registrado avisos.</div>'}
        </div>
      </div>
    `;
  }

  // ==================== TRAINER: MEMBERS ====================
  function renderMembersView() {
    const q = state.memberSearch.trim().toLowerCase();
    const list = db.members.filter((m) => {
      if (state.memberFilter !== 'all' && m.status !== state.memberFilter) return false;
      if (!q) return true;
      return (m.name + ' ' + m.email + ' ' + m.phone + ' ' + m.goal).toLowerCase().includes(q);
    });
    const today = DB.toISODate(new Date());

    return `
      <div class="card">
        <div class="card-header">
          <div class="card-title">👥 Directorio de Socios (${list.length})</div>
          <div class="btn-row">
            <button class="btn btn-accent btn-sm" onclick="GymApp.openEnrollModal()">🗓️ Inscribir en Clases</button>
            <button class="btn btn-primary btn-sm" onclick="GymApp.openMemberModal()">+ Nuevo Socio</button>
          </div>
        </div>
        <div class="grid-2">
          <input type="search" placeholder="🔍 Buscar socio por nombre, teléfono, email u objetivo..."
                 value="${esc(state.memberSearch)}" oninput="GymApp.setMemberSearch(this.value)" />
          <select onchange="GymApp.setMemberFilter(this.value)">
            <option value="all" ${state.memberFilter === 'all' ? 'selected' : ''}>Todos los estados</option>
            <option value="active" ${state.memberFilter === 'active' ? 'selected' : ''}>Solo activos</option>
            <option value="paused" ${state.memberFilter === 'paused' ? 'selected' : ''}>Pausados</option>
          </select>
        </div>
      </div>

      <div class="item-list">
        ${list.map((m) => {
          const dietCount = db.diets.filter((d) => d.memberId === m.id && d.active).length;
          const futureBookings = db.classBookings.filter((b) => b.memberId === m.id && b.date >= today && b.status !== 'cancelled').length;
          const nextApt = db.appointments
            .filter((a) => a.memberId === m.id && a.date >= today && a.status !== 'cancelled')
            .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];

          return `<div class="list-row">
            <div class="row-main clickable-main" onclick="GymApp.openMemberProfile('${m.id}')" title="Pulsa para ver su calendario de clases, dietas y bonos">
              <div class="avatar">${esc(initials(m.name))}</div>
              <div>
                <div class="row-title">${esc(m.name)} ${statusBadge(m.status)} ${planBadge(m.planType)}</div>
                <div class="row-sub">📞 ${esc(m.phone || '—')} · ✉️ ${esc(m.email || '—')}</div>
                <div class="row-sub">🎯 ${esc(m.goal || 'Sin objetivo')} · 🎟️ <strong>${Number(m.bonusCredits || 0)} bonos</strong> · 🥗 ${dietCount} dieta(s) · 📆 ${futureBookings} clases futuras${nextApt ? ' · 📅 Próx. cita: ' + DB.formatDateES(nextApt.date) : ''}</div>
              </div>
            </div>
            <div class="btn-row">
              <button class="btn btn-primary btn-sm" onclick="GymApp.openMemberProfile('${m.id}')">👁️ Ficha / Calendario</button>
              <button class="btn btn-soft btn-sm" onclick="GymApp.openEnrollModal('${m.id}')">📆 +Clases</button>
              <button class="btn btn-outline btn-sm" onclick="GymApp.openAppointmentModal(null, '${m.id}')">📅 +Cita</button>
              <button class="btn btn-outline btn-sm" onclick="GymApp.openDietModal(null, '${m.id}')">🥗 +Dieta</button>
              <button class="btn btn-whatsapp btn-sm" onclick="GymApp.openCustomNotify('${m.id}')">💬 Avisar</button>
              <button class="btn btn-outline btn-sm" onclick="GymApp.openMemberModal('${m.id}')">✏️</button>
              <button class="btn btn-danger btn-sm" onclick="GymApp.deleteMember('${m.id}')">🗑</button>
            </div>
          </div>`;
        }).join('') || '<div class="card row-sub">No se encontraron socios con ese filtro.</div>'}
      </div>
    `;
  }

  function renderMemberCalendarGrid(memberId, year, month) {
    const MONTH_NAMES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    const todayStr = DB.toISODate(new Date());
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Lunes = 0
    const gridStart = new Date(year, month, 1 - startOffset);

    const bookingsByDate = {};
    db.classBookings
      .filter((b) => b.memberId === memberId && b.status !== 'cancelled')
      .forEach((b) => {
        if (!bookingsByDate[b.date]) bookingsByDate[b.date] = [];
        bookingsByDate[b.date].push(b);
      });

    const aptsByDate = {};
    db.appointments
      .filter((a) => a.memberId === memberId && a.status !== 'cancelled')
      .forEach((a) => {
        if (!aptsByDate[a.date]) aptsByDate[a.date] = [];
        aptsByDate[a.date].push(a);
      });

    const cells = [];
    for (let i = 0; i < 42; i++) {
      const dt = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      const iso = DB.toISODate(dt);
      const inMonth = dt.getMonth() === month;
      const dayBookings = bookingsByDate[iso] || [];
      const dayApts = aptsByDate[iso] || [];

      const pills = [
        ...dayBookings.map((b) => {
          const c = getClass(b.classId);
          const color = c ? (c.color || '#06b6d4') : '#06b6d4';
          const prefix = b.status === 'waitlist' ? '⏳ ' : (b.usedBono ? '🎟️ ' : '');
          return `<div class="cal-pill" style="background:${esc(color)};" title="${esc((c ? c.name : 'Clase') + ' ' + (c ? c.time : '') + ' (' + b.status + ') - Clic para gestionar sesión')}" onclick="GymApp.openSessionModal('${esc(b.classId)}','${iso}')">${prefix}${esc((c ? c.time : '') + ' ' + (c ? c.name : 'Clase'))}</div>`;
        }),
        ...dayApts.map((a) => `<div class="cal-pill" style="background:#0f172a;" title="${esc('Cita: ' + a.title + ' ' + a.time)}">📅 ${esc(a.time)} Cita</div>`)
      ].join('');

      cells.push(`<div class="cal-cell ${inMonth ? '' : 'other-month'} ${iso === todayStr ? 'is-today' : ''}">
        <div class="cal-day-num">${dt.getDate()}</div>
        ${pills}
      </div>`);
    }

    return `
      <div class="card">
        <div class="card-header">
          <div class="card-title">📆 Calendario de Clases y Citas · ${MONTH_NAMES[month]} ${year}</div>
          <div class="btn-row">
            <button class="btn btn-outline btn-sm" onclick="GymApp.shiftProfileMonth(-1)">◀ Anterior</button>
            <button class="btn btn-outline btn-sm" onclick="GymApp.shiftProfileMonth(0)">Hoy</button>
            <button class="btn btn-outline btn-sm" onclick="GymApp.shiftProfileMonth(1)">Siguiente ▶</button>
          </div>
        </div>
        <div class="cal-weekdays">
          <div class="cal-wd">Lun</div><div class="cal-wd">Mar</div><div class="cal-wd">Mié</div>
          <div class="cal-wd">Jue</div><div class="cal-wd">Vie</div><div class="cal-wd">Sáb</div><div class="cal-wd">Dom</div>
        </div>
        <div class="cal-grid">${cells.join('')}</div>
        <div class="row-sub" style="margin-top:8px;">💡 Haz clic sobre cualquier clase del calendario para ver asistentes o quitar/gestionar la plaza del socio.</div>
      </div>
    `;
  }

  function renderMemberProfileView() {
    const m = getMember(state.selectedMemberId);
    if (!m) {
      return `<div class="card"><div class="row-sub">Socio no encontrado.</div><button class="btn btn-outline btn-sm" style="margin-top:10px;" onclick="GymApp.switchTab('members')">← Volver a Socios</button></div>`;
    }

    const today = DB.toISODate(new Date());
    const memberDiets = db.diets.filter((d) => d.memberId === m.id);
    const futureBookings = db.classBookings
      .filter((b) => b.memberId === m.id && b.date >= today && b.status !== 'cancelled')
      .sort((a, b) => a.date.localeCompare(b.date));
    const memberEnrollments = db.classEnrollments.filter((e) => e.memberId === m.id);
    const memberApts = db.appointments
      .filter((a) => a.memberId === m.id)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const memberLogs = db.progressLogs.filter((p) => p.memberId === m.id).sort((a, b) => b.date.localeCompare(a.date));

    return `
      <div class="btn-row" style="margin-bottom:14px; justify-content:space-between;">
        <button class="btn btn-outline btn-sm" onclick="GymApp.switchTab('members')">← Volver a Socios</button>
        <div class="btn-row">
          <button class="btn btn-accent btn-sm" onclick="GymApp.openEnrollModal('${m.id}')">🗓️ Inscribir en Clases (X meses)</button>
          <button class="btn btn-primary btn-sm" onclick="GymApp.openDietModal(null, '${m.id}')">🥗 + Nueva Dieta</button>
          <button class="btn btn-outline btn-sm" onclick="GymApp.openAppointmentModal(null, '${m.id}')">📅 + Nueva Cita</button>
          <button class="btn btn-whatsapp btn-sm" onclick="GymApp.openCustomNotify('${m.id}')">💬 Avisar</button>
          <button class="btn btn-outline btn-sm" onclick="GymApp.openMemberModal('${m.id}')">✏️ Editar Ficha</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header" style="margin-bottom:10px;">
          <div style="display:flex; align-items:center; gap:14px;">
            <div class="avatar" style="width:54px; height:54px; font-size:18px;">${esc(initials(m.name))}</div>
            <div>
              <div class="row-title" style="font-size:19px;">${esc(m.name)} ${statusBadge(m.status)} ${planBadge(m.planType)}</div>
              <div class="row-sub">📞 ${esc(m.phone || '—')} · ✉️ ${esc(m.email || '—')} · Alta: ${DB.formatDateES(m.joinedAt)}</div>
              <div class="row-sub">🎯 ${esc(m.goal || 'Sin objetivo')} ${m.notes ? `· 📝 ${esc(m.notes)}` : ''}</div>
            </div>
          </div>
          <div style="background:var(--surface-2); border:1px solid var(--border); border-radius:12px; padding:10px 14px; display:flex; align-items:center; gap:12px;">
            <div>
              <div class="stat-label" style="font-size:10px;">Bonos Disponibles</div>
              <div style="font-size:22px; font-weight:800; color:var(--primary);">🎟️ ${Number(m.bonusCredits || 0)}</div>
            </div>
            <div class="btn-row">
              <button class="btn btn-outline btn-sm" onclick="GymApp.adjustBonoTrainer('${m.id}', -1)">-1</button>
              <button class="btn btn-primary btn-sm" onclick="GymApp.adjustBonoTrainer('${m.id}', 1)">+1</button>
            </div>
          </div>
        </div>
      </div>

      ${renderMemberCalendarGrid(m.id, state.profileCalYear, state.profileCalMonth)}

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div class="card-title">🎟️ Próximas Clases del Socio (${futureBookings.length})</div>
          </div>
          <div class="item-list" style="max-height:300px; overflow-y:auto;">
            ${futureBookings.slice(0, 25).map((b) => {
              const c = getClass(b.classId);
              if (!c) return '';
              return `<div class="list-row">
                <div>
                  <div class="row-title">${esc(c.name)} ${statusBadge(b.status)} ${b.usedBono ? '<span class="badge badge-indigo">Con Bono</span>' : ''}</div>
                  <div class="row-sub">📆 ${DB.formatDateES(b.date)} · ⏰ ${esc(c.time)} · 📍 ${esc(c.room)}</div>
                </div>
                <button class="btn btn-danger btn-sm" onclick="GymApp.cancelBooking('${b.id}')">Cancelar (+Bono)</button>
              </div>`;
            }).join('') || '<div class="row-sub">No tiene clases futuras reservadas.</div>'}
          </div>
          ${memberEnrollments.length ? `
            <div style="margin-top:12px; padding-top:10px; border-top:1px solid var(--border);">
              <div style="font-size:12px; font-weight:800; color:var(--muted); margin-bottom:6px;">INSCRIPCIONES RECURRENTES</div>
              ${memberEnrollments.map((enr) => {
                const names = (enr.classIds || []).map((cid) => (getClass(cid) ? getClass(cid).name : 'Clase')).join(', ');
                return `<div class="list-row" style="margin-bottom:6px;">
                  <div class="row-sub"><strong>${enr.months}m</strong> (${esc(names)}) · Hasta ${DB.formatDateES(enr.endDate)}</div>
                  <button class="btn btn-danger btn-sm" onclick="GymApp.cancelEnrollment('${enr.id}')">Anular lote</button>
                </div>`;
              }).join('')}
            </div>
          ` : ''}
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">🎟️ Historial de Bonos y 📅 Citas (${memberApts.length})</div>
          </div>
          <div class="item-list" style="margin-bottom:12px;">
            ${(m.bonusHistory || []).slice(0, 5).map((bh) => `
              <div class="list-row">
                <div>
                  <div class="row-title">${bh.delta >= 0 ? `<span style="color:var(--primary);">+${bh.delta} Bono</span>` : `<span style="color:var(--accent);">${bh.delta} Bono</span>`}</div>
                  <div class="row-sub">${esc(bh.reason)}</div>
                </div>
                <span class="badge badge-gray">${new Date(bh.date).toLocaleDateString('es-ES')}</span>
              </div>
            `).join('') || '<div class="row-sub">Sin movimientos de bonos todavía.</div>'}
          </div>
          <div style="font-size:12px; font-weight:800; color:var(--muted); margin-bottom:6px;">CITAS DEL SOCIO</div>
          <div class="item-list">
            ${memberApts.slice(0, 5).map((a) => renderAppointmentRow(a, true)).join('') || '<div class="row-sub">Sin citas registradas.</div>'}
          </div>
        </div>
      </div>

      <div class="card-header" style="margin-top:6px;">
        <div class="card-title">🥗 Dietas de ${esc(m.name)} (${memberDiets.length})</div>
        <button class="btn btn-primary btn-sm" onclick="GymApp.openDietModal(null, '${m.id}')">+ Añadir Dieta</button>
      </div>
      ${memberDiets.map((d) => renderDietCard(d, false)).join('') || '<div class="card row-sub">Este socio aún no tiene ninguna dieta asignada.</div>'}

      <div class="card">
        <div class="card-header">
          <div class="card-title">📈 Evolución Corporal</div>
          <button class="btn btn-primary btn-sm" onclick="GymApp.openProgressModal('${m.id}')">+ Medida</button>
        </div>
        ${renderProgressChartSVG(memberLogs)}
      </div>
    `;
  }

  // ==================== TRAINER: APPOINTMENTS ====================
  function renderAppointmentRow(a, compact) {
    const m = getMember(a.memberId);
    return `<div class="list-row">
      <div style="min-width:210px; flex:1;">
        <div class="row-title">${esc(a.title)} ${statusBadge(a.status)}</div>
        <div class="row-sub">
          👤 <strong>${esc(m ? m.name : 'Socio eliminado')}</strong> · 🏷 ${esc(a.type)} · 📆 ${DB.formatDateES(a.date)} a las <strong>${esc(a.time)}</strong> (${a.durationMin} min)
        </div>
        ${a.notes && !compact ? `<div class="row-sub" style="margin-top:3px;">📝 ${esc(a.notes)}</div>` : ''}
      </div>
      <div class="btn-row">
        ${a.status === 'pending' ? `<button class="btn btn-soft btn-sm" onclick="GymApp.setAptStatus('${a.id}','confirmed')">✓ Confirmar</button>` : ''}
        ${a.status === 'confirmed' ? `<button class="btn btn-outline btn-sm" onclick="GymApp.setAptStatus('${a.id}','completed')">🏁 Completar</button>` : ''}
        <button class="btn btn-whatsapp btn-sm" onclick="GymApp.notifyAppointment('${a.id}')">💬/✉️ Avisar</button>
        <button class="btn btn-outline btn-sm" onclick="GymApp.openAppointmentModal('${a.id}')">✏️</button>
        <button class="btn btn-danger btn-sm" onclick="GymApp.deleteAppointment('${a.id}')">🗑</button>
      </div>
    </div>`;
  }

  function renderAppointmentsView() {
    const today = DB.toISODate(new Date());
    const list = db.appointments
      .filter((a) => {
        if (state.aptFilter === 'upcoming') return a.date >= today && a.status !== 'cancelled';
        if (state.aptFilter === 'pending') return a.status === 'pending';
        if (state.aptFilter === 'today') return a.date === today;
        return true;
      })
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

    return `
      <div class="card">
        <div class="card-header">
          <div class="card-title">📅 Agenda de Citas 1-a-1 (${list.length})</div>
          <button class="btn btn-primary btn-sm" onclick="GymApp.openAppointmentModal()">+ Nueva Cita</button>
        </div>
        <div class="btn-row">
          <button class="btn btn-sm ${state.aptFilter === 'upcoming' ? 'btn-primary' : 'btn-outline'}" onclick="GymApp.setAptFilter('upcoming')">Próximas</button>
          <button class="btn btn-sm ${state.aptFilter === 'today' ? 'btn-primary' : 'btn-outline'}" onclick="GymApp.setAptFilter('today')">Hoy</button>
          <button class="btn btn-sm ${state.aptFilter === 'pending' ? 'btn-primary' : 'btn-outline'}" onclick="GymApp.setAptFilter('pending')">Pendientes / Solicitudes</button>
          <button class="btn btn-sm ${state.aptFilter === 'all' ? 'btn-primary' : 'btn-outline'}" onclick="GymApp.setAptFilter('all')">Todas</button>
        </div>
      </div>

      <div class="item-list">
        ${list.map((a) => renderAppointmentRow(a, false)).join('') || '<div class="card row-sub">No hay citas en este filtro.</div>'}
      </div>
    `;
  }

  // ==================== TRAINER: DIETS ====================
  function renderDietCard(d, isMemberPortal) {
    const m = getMember(d.memberId);
    return `
      <div class="card">
        <div class="print-brand-header">
          <img src="logo.png" alt="VK Training" style="width:52px; height:52px; border-radius:50%; object-fit:cover;" />
          <div>
            <div style="font-size:18px; font-weight:800;">${esc(db.meta.gymName || 'VK Training')}</div>
            <div style="font-size:12px; color:#475569;">Entrenamiento y Nutrición · Socio: ${esc(m ? m.name : '—')}</div>
          </div>
        </div>
        <div class="card-header">
          <div>
            <div class="card-title">🥗 ${esc(d.name)} ${d.active ? '<span class="badge badge-green">Activa</span>' : ''}</div>
            <div class="row-sub">
              ${!isMemberPortal ? `👤 <strong>${esc(m ? m.name : '—')}</strong> · ` : ''}🎯 ${esc(d.goal || 'Plan personalizado')} · Actualizada: ${DB.formatDateES(d.updatedAt)}
            </div>
          </div>
          <div class="btn-row no-print">
            ${!isMemberPortal ? `
              <button class="btn btn-whatsapp btn-sm" onclick="GymApp.notifyDiet('${d.id}')">💬/✉️ Avisar Socio</button>
              <button class="btn btn-outline btn-sm" onclick="GymApp.openDietModal('${d.id}')">✏️ Editar</button>
              <button class="btn btn-danger btn-sm" onclick="GymApp.deleteDiet('${d.id}')">🗑</button>
            ` : `
              <button class="btn btn-primary btn-sm" onclick="window.print()">🖨️ Imprimir / PDF</button>
            `}
          </div>
        </div>

        <div class="macros-bar">
          <div class="macro-pill"><div class="macro-val">${d.calories}</div><div class="macro-lbl">kcal / día</div></div>
          <div class="macro-pill"><div class="macro-val" style="color:var(--primary)">${d.proteinG}g</div><div class="macro-lbl">Proteínas</div></div>
          <div class="macro-pill"><div class="macro-val" style="color:var(--accent)">${d.carbsG}g</div><div class="macro-lbl">Carbohidratos</div></div>
          <div class="macro-pill"><div class="macro-val" style="color:var(--warning)">${d.fatG}g</div><div class="macro-lbl">Grasas · 💧 ${d.waterL || 2.5}L</div></div>
        </div>

        ${(d.meals || []).map((meal) => `
          <div class="meal-box">
            <div style="font-weight:800; font-size:13px; margin-bottom:2px;">🍽 ${esc(meal.name)}</div>
            <div style="font-size:13px;">${esc(meal.items)}</div>
          </div>
        `).join('')}

        ${d.notes ? `<div class="row-sub" style="margin-top:8px;">📌 <strong>Indicaciones:</strong> ${esc(d.notes)}</div>` : ''}
      </div>
    `;
  }

  function renderDietsView() {
    return `
      <div class="card">
        <div class="card-header" style="margin-bottom:0;">
          <div class="card-title">🥗 Planes Nutricionales / Dietas (${db.diets.length})</div>
          <button class="btn btn-primary btn-sm" onclick="GymApp.openDietModal()">+ Nueva Dieta</button>
        </div>
      </div>
      ${db.diets.map((d) => renderDietCard(d, false)).join('') || '<div class="card row-sub">Todavía no hay dietas creadas.</div>'}
    `;
  }

  // ==================== TRAINER: CLASSES & ENROLLMENT ====================
  function getSessionStats(classId, date) {
    const confirmed = db.classBookings.filter((b) => b.classId === classId && b.date === date && b.status === 'confirmed').length;
    const waitlist = db.classBookings.filter((b) => b.classId === classId && b.date === date && b.status === 'waitlist').length;
    return { confirmed, waitlist };
  }

  function renderSessionSummaryRow(cls, date) {
    const stats = getSessionStats(cls.id, date);
    const cap = Number(cls.capacity || 15);
    const pct = Math.min(100, Math.round((stats.confirmed / cap) * 100));
    return `<div class="list-row">
      <div style="flex:1; min-width:220px;">
        <div class="row-title" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span style="width:10px; height:10px; border-radius:50%; background:${esc(cls.color || '#06b6d4')}; display:inline-block;"></span>
          ${esc(cls.name)} · ${esc(cls.time)} ${tierBadge(cls.tier)}
        </div>
        <div class="row-sub">${esc(cls.room)} · ${esc(cls.instructor)} · ${stats.confirmed}/${cap} plazas${stats.waitlist ? ` · ⏳ ${stats.waitlist} en espera` : ''}</div>
        <div class="progress-bar" style="margin-top:6px;">
          <div class="progress-fill" style="width:${pct}%; background:${pct >= 100 ? 'var(--danger)' : esc(cls.color || 'var(--primary)')}"></div>
        </div>
      </div>
      <button class="btn btn-outline btn-sm" onclick="GymApp.openSessionModal('${cls.id}', '${date}')">👥 Asistentes</button>
    </div>`;
  }

  function renderClassesView() {
    const selDate = state.classDate;
    const wd = DB.getWeekday(selDate);
    const dayClasses = db.classes.filter((c) => c.active && (c.daysOfWeek || []).includes(wd));

    return `
      <div class="card">
        <div class="card-header">
          <div class="card-title">📆 Clases Dirigidas e Inscripciones</div>
          <div class="btn-row">
            <button class="btn btn-accent" onclick="GymApp.openEnrollModal()">🗓️ Añadir Socio a Clases (X meses / Año)</button>
            <button class="btn btn-primary" onclick="GymApp.openClassModal()">+ Añadir Clase</button>
          </div>
        </div>
        <div class="row-sub">Crea clases recurrentes semanales y matricula a cualquier socio en una o varias clases para los próximos 1, 3, 6 o 12 meses con un clic.</div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">📅 Horario y Aforo por Día: ${DB.formatDateES(selDate)}</div>
          <div class="btn-row">
            <button class="btn btn-outline btn-sm" onclick="GymApp.shiftClassDate(-1)">◀ Ayer</button>
            <input type="date" style="width:auto;" value="${esc(selDate)}" onchange="GymApp.setClassDate(this.value)" />
            <button class="btn btn-outline btn-sm" onclick="GymApp.shiftClassDate(1)">Mañana ▶</button>
          </div>
        </div>
        <div class="item-list">
          ${dayClasses.length ? dayClasses.map((c) => renderSessionSummaryRow(c, selDate)).join('') : '<div class="row-sub">No hay clases programadas para este día de la semana.</div>'}
        </div>
      </div>

      <div class="card-header" style="margin-top:6px;">
        <div class="card-title">🏋️ Catálogo de Clases (${db.classes.length})</div>
      </div>
      <div class="class-cards-grid" style="margin-bottom:18px;">
        ${db.classes.map((c) => `
          <div class="class-card" style="border-top-color:${esc(c.color || '#06b6d4')};">
            <div class="card-header" style="margin-bottom:0;">
              <div class="row-title" style="font-size:16px;">${esc(c.name)}</div>
              <div class="btn-row">${tierBadge(c.tier)} <span class="badge badge-gray">${c.capacity} pl.</span></div>
            </div>
            <div class="row-sub">🗓 <strong>${formatDaysList(c.daysOfWeek)}</strong> · ⏰ ${esc(c.time)} (${c.durationMin} min)</div>
            <div class="row-sub">📍 ${esc(c.room)} · 👤 ${esc(c.instructor)} · ⚡ ${esc(c.level)}</div>
            <div class="btn-row" style="margin-top:auto; padding-top:6px;">
              <button class="btn btn-soft btn-sm" onclick="GymApp.openEnrollModal(null, '${c.id}')">+ Inscribir socio</button>
              <button class="btn btn-outline btn-sm" onclick="GymApp.openClassModal('${c.id}')">✏️</button>
              <button class="btn btn-danger btn-sm" onclick="GymApp.deleteClass('${c.id}')">🗑</button>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">🔁 Inscripciones por Meses / Año Completo (${db.classEnrollments.length})</div>
        </div>
        <div class="item-list">
          ${db.classEnrollments.slice().reverse().map((enr) => {
            const m = getMember(enr.memberId);
            const names = (enr.classIds || []).map((cid) => {
              const c = getClass(cid);
              return c ? c.name : 'Clase';
            }).join(', ');
            return `<div class="list-row">
              <div>
                <div class="row-title">👤 ${esc(m ? m.name : 'Socio')} · <span class="badge badge-indigo">${enr.months} ${enr.months === 1 ? 'mes' : 'meses'}</span></div>
                <div class="row-sub">📆 ${esc(names)} · Del ${DB.formatDateES(enr.startDate)} al ${DB.formatDateES(enr.endDate)} (${enr.createdCount} sesiones confirmadas${enr.waitlistCount ? `, ${enr.waitlistCount} en espera` : ''})</div>
              </div>
              <button class="btn btn-danger btn-sm" onclick="GymApp.cancelEnrollment('${enr.id}')">🗑 Anular lote</button>
            </div>`;
          }).join('') || '<div class="row-sub">No hay inscripciones masivas todavía.</div>'}
        </div>
      </div>
    `;
  }

  // ==================== TRAINER: TRAINING & PROGRESS ====================
  function renderProgressChartSVG(logs) {
    if (!logs || logs.length < 2) {
      return '<div class="row-sub" style="padding:10px 0;">Añade al menos 2 registros de peso para visualizar la gráfica de evolución.</div>';
    }
    const sorted = logs.slice().sort((a, b) => a.date.localeCompare(b.date));
    const weights = sorted.map((l) => Number(l.weightKg));
    const minW = Math.min(...weights) - 1;
    const maxW = Math.max(...weights) + 1;
    const span = Math.max(maxW - minW, 1);
    const W = 540, H = 150, padX = 36, padY = 22;
    const pts = sorted.map((l, idx) => {
      const x = padX + (idx / (sorted.length - 1)) * (W - padX * 2);
      const y = padY + (1 - (Number(l.weightKg) - minW) / span) * (H - padY * 2);
      return { x, y, w: l.weightKg, date: l.date };
    });
    const polyline = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    return `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%; max-height:170px; overflow:visible;">
        <polyline fill="none" stroke="var(--primary)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${polyline}" />
        ${pts.map((p) => `
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="var(--surface)" stroke="var(--primary)" stroke-width="2.5" />
          <text x="${p.x.toFixed(1)}" y="${(p.y - 9).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">${p.w}kg</text>
          <text x="${p.x.toFixed(1)}" y="${H - 2}" text-anchor="middle" font-size="10" fill="var(--muted)">${p.date.slice(5)}</text>
        `).join('')}
      </svg>
    `;
  }

  function renderTrainingView() {
    const mId = state.progMemberFilter || (db.members[0] && db.members[0].id);
    const logs = db.progressLogs.filter((p) => p.memberId === mId).sort((a, b) => b.date.localeCompare(a.date));

    return `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div class="card-title">💪 Rutinas de Entrenamiento (${db.routines.length})</div>
            <button class="btn btn-primary btn-sm" onclick="GymApp.openRoutineModal()">+ Asignar Rutina</button>
          </div>
          <div class="item-list">
            ${db.routines.map((r) => {
              const m = getMember(r.memberId);
              return `<div class="card" style="margin-bottom:0; background:var(--surface-2);">
                <div class="card-header" style="margin-bottom:8px;">
                  <div>
                    <div class="row-title">${esc(r.name)}</div>
                    <div class="row-sub">👤 ${esc(m ? m.name : '—')} · ${r.daysPerWeek} días/semana</div>
                  </div>
                  <button class="btn btn-danger btn-sm" onclick="GymApp.deleteRoutine('${r.id}')">🗑</button>
                </div>
                ${(r.blocks || []).map((b) => `<div style="font-size:12px; margin-bottom:5px;"><strong>${esc(b.day)}:</strong> ${esc(b.exercises)}</div>`).join('')}
              </div>`;
            }).join('') || '<div class="row-sub">No hay rutinas asignadas todavía.</div>'}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">📈 Evolución del Socio</div>
            <div class="btn-row">
              <select style="width:auto;" onchange="GymApp.setProgMember(this.value)">
                ${db.members.map((m) => `<option value="${esc(m.id)}" ${m.id === mId ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}
              </select>
              <button class="btn btn-primary btn-sm" onclick="GymApp.openProgressModal('${mId}')">+ Medida</button>
            </div>
          </div>
          ${renderProgressChartSVG(logs)}
          <div class="item-list" style="margin-top:12px;">
            ${logs.map((l) => `<div class="list-row">
              <div>
                <div class="row-title">${DB.formatDateES(l.date)} · <strong>${l.weightKg} kg</strong></div>
                <div class="row-sub">${l.bodyFatPct ? `Grasa: ${l.bodyFatPct}% · ` : ''}${l.waistCm ? `Cintura: ${l.waistCm}cm · ` : ''}${esc(l.notes)}</div>
              </div>
              <button class="btn btn-danger btn-sm" onclick="GymApp.deleteProgress('${l.id}')">🗑</button>
            </div>`).join('') || '<div class="row-sub">Sin registros de medidas para este socio.</div>'}
          </div>
        </div>
      </div>
    `;
  }

  // ==================== TRAINER: DATABASE & CONFIG ====================
  function renderDatabaseView() {
    const tables = [
      ['members', 'Socios', db.members.length],
      ['appointments', 'Citas', db.appointments.length],
      ['diets', 'Dietas', db.diets.length],
      ['classes', 'Clases', db.classes.length],
      ['classEnrollments', 'Inscripciones (X meses)', db.classEnrollments.length],
      ['classBookings', 'Reservas por Fecha', db.classBookings.length],
      ['routines', 'Rutinas', db.routines.length],
      ['progressLogs', 'Registros Progreso', db.progressLogs.length],
      ['notifications', 'Log Avisos', db.notifications.length]
    ];
    const activeRows = db[state.dbTableView] || [];

    return `
      <div class="card">
        <div class="card-header">
          <div class="card-title">⚙️ Configuración del Centro (usada en avisos a socios)</div>
          <button class="btn btn-primary btn-sm" onclick="GymApp.saveGymSettings()">✓ Guardar Ajustes</button>
        </div>
        <div class="grid-2">
          <label class="field">Nombre del Gimnasio
            <input type="text" id="cfg-gym-name" value="${esc(db.meta.gymName)}" />
          </label>
          <label class="field">Nombre del Entrenador
            <input type="text" id="cfg-trainer-name" value="${esc(db.meta.trainerName)}" />
          </label>
          <label class="field">WhatsApp del Entrenador (para recibir avisos del socio)
            <input type="text" id="cfg-trainer-phone" value="${esc(db.meta.trainerPhone)}" />
          </label>
          <label class="field">Email del Entrenador
            <input type="email" id="cfg-trainer-email" value="${esc(db.meta.trainerEmail)}" />
          </label>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">🗄️ Base de Datos Relacional Local (Lista para migrar a Servidor)</div>
          <div class="btn-row">
            <button class="btn btn-soft btn-sm" onclick="GymApp.exportJSON()">⬇️ Exportar JSON</button>
            <label class="btn btn-outline btn-sm" style="cursor:pointer;">
              ⬆️ Importar JSON <input type="file" accept=".json" style="display:none;" onchange="GymApp.importJSON(this)" />
            </label>
            <button class="btn btn-outline btn-sm" onclick="GymApp.loadDemo()">✨ Restaurar Demo</button>
            <button class="btn btn-danger btn-sm" onclick="GymApp.resetEmpty()">🗑 Vaciar BD</button>
          </div>
        </div>

        <div class="btn-row" style="margin-bottom:12px;">
          ${tables.map(([key, label, count]) => `
            <button class="btn btn-sm ${state.dbTableView === key ? 'btn-primary' : 'btn-outline'}"
                    onclick="GymApp.setDbTable('${key}')">${esc(label)} (${count})</button>
          `).join('')}
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>ID</th><th>Datos del Registro (JSON estructurado)</th></tr>
            </thead>
            <tbody>
              ${activeRows.slice(0, 60).map((row) => `
                <tr>
                  <td style="font-family:monospace; font-size:11px; white-space:nowrap;">${esc(row.id || '—')}</td>
                  <td style="font-family:monospace; font-size:11px; word-break:break-word;">${esc(JSON.stringify(row))}</td>
                </tr>
              `).join('') || '<tr><td colspan="2" class="row-sub">Tabla vacía.</td></tr>'}
            </tbody>
          </table>
        </div>
        ${activeRows.length > 60 ? `<div class="row-sub" style="margin-top:8px;">Mostrando primeros 60 de ${activeRows.length} registros.</div>` : ''}
      </div>
    `;
  }

  // ==================== MEMBER PORTAL VIEWS ====================
  function renderMemberHome() {
    const m = getMember(state.activeMemberId);
    if (!m) return '<div class="card">No hay socios dados de alta todavía. Cambia a Entrenador y añade uno.</div>';

    const today = DB.toISODate(new Date());
    const nextApt = db.appointments
      .filter((a) => a.memberId === m.id && a.date >= today && a.status !== 'cancelled')
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
    const activeDiet = db.diets.find((d) => d.memberId === m.id && d.active);
    const futureBookings = db.classBookings
      .filter((b) => b.memberId === m.id && b.date >= today && b.status !== 'cancelled')
      .sort((a, b) => a.date.localeCompare(b.date));
    const nextBooking = futureBookings[0];
    const nextCls = nextBooking ? getClass(nextBooking.classId) : null;
    const lastProg = db.progressLogs.filter((p) => p.memberId === m.id).sort((a, b) => b.date.localeCompare(a.date))[0];

    return `
      <div class="card" style="background:linear-gradient(135deg,#090d16,#0891b2); color:#fff; border:none;">
        <div style="display:flex; align-items:center; gap:14px;">
          <img src="logo.png" alt="VK Training" style="width:56px; height:56px; border-radius:50%; background:#fff; padding:2px; object-fit:cover;" />
          <div>
            <div style="font-size:12px; color:#a5f3fc; font-weight:800; text-transform:uppercase;">Portal del Socio · ${esc(db.meta.gymName || 'VK Training')}</div>
            <div style="font-size:22px; font-weight:800; margin-top:2px;">¡Hola, ${esc(m.name.split(' ')[0])}! 💪</div>
            <div style="font-size:13px; opacity:0.92; margin-top:4px; display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
              <span>Tarifa: <strong>${m.planType === 'premium' ? '⭐ Premium' : 'Estándar'}</strong></span>
              <span>· 🎟️ <strong>${Number(m.bonusCredits || 0)} bono(s) disponible(s)</strong></span>
              <span>· 🎯 ${esc(m.goal || 'Fitness general')}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Próxima Cita</div>
          <div class="stat-value" style="font-size:18px;">${nextApt ? `${DB.formatDateES(nextApt.date)} · ${esc(nextApt.time)}` : 'Sin citas'}</div>
          <div class="stat-sub">${nextApt ? esc(nextApt.title) : 'Puedes pedir una cita cuando quieras'}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Próxima Clase Reservada</div>
          <div class="stat-value" style="font-size:18px;">${nextCls ? `${esc(nextCls.name)}` : 'Ninguna'}</div>
          <div class="stat-sub">${nextBooking && nextCls ? `${DB.formatDateES(nextBooking.date)} · ${esc(nextCls.time)} (${futureBookings.length} totales)` : 'Apúntate desde Mis Clases'}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Mi Dieta Activa</div>
          <div class="stat-value" style="font-size:18px;">${activeDiet ? `${activeDiet.calories} kcal/día` : 'Sin asignar'}</div>
          <div class="stat-sub">${activeDiet ? `P:${activeDiet.proteinG}g · C:${activeDiet.carbsG}g · G:${activeDiet.fatG}g` : 'Consulta con tu entrenador'}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Último Peso</div>
          <div class="stat-value" style="font-size:18px;">${lastProg ? `${lastProg.weightKg} kg` : '—'}</div>
          <div class="stat-sub">${lastProg ? DB.formatDateES(lastProg.date) : 'Registra tu primer peso'}</div>
        </div>
      </div>

      <div class="btn-row">
        <button class="btn btn-accent" onclick="GymApp.switchTab('m_classes')">📆 Ver Mis Clases / Reservar</button>
        <button class="btn btn-primary" onclick="GymApp.switchTab('m_diet')">🥗 Ver Mi Dieta</button>
        <button class="btn btn-outline" onclick="GymApp.openMemberAptRequest()">📅 Solicitar Cita al Entrenador</button>
      </div>
    `;
  }

  function renderMemberClasses() {
    const m = getMember(state.activeMemberId);
    if (!m) return '';
    const today = DB.toISODate(new Date());
    const upcoming = db.classBookings
      .filter((b) => b.memberId === m.id && b.date >= today && b.status !== 'cancelled')
      .sort((a, b) => a.date.localeCompare(b.date));

    const wd = DB.getWeekday(state.classDate);
    // Filtrado estricto: el socio SOLO ve las clases permitidas por su tarifa (Estándar vs Premium)
    const allowedAll = db.classes.filter((c) => c.active && DB.canMemberAccessClass(m, c));
    const dayClasses = allowedAll.filter((c) => (c.daysOfWeek || []).includes(wd));
    const bonos = Number(m.bonusCredits || 0);

    return `
      <div class="bono-banner">
        <div>
          <div style="font-weight:800; font-size:15px; display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span>🎟️ Tus Bonos de Recuperación: <strong style="color:var(--primary-dark); font-size:18px;">${bonos}</strong></span>
            ${planBadge(m.planType)}
          </div>
          <div class="row-sub" style="margin-top:4px;">
            ${m.planType === 'premium'
              ? 'Tu tarifa <strong>Premium</strong> te da acceso a todas las clases (Estándar + Premium).'
              : 'Tu tarifa <strong>Estándar</strong> muestra solo las clases incluidas en Estándar.'}
            Si cancelas una clase confirmada, recibes automáticamente <strong>+1 bono</strong> para recuperarla otro día.
          </div>
        </div>
        ${(m.bonusHistory || []).length ? `<div class="badge badge-indigo">Último: ${esc((m.bonusHistory[0].delta >= 0 ? '+' : '') + m.bonusHistory[0].delta + ' · ' + m.bonusHistory[0].reason)}</div>` : ''}
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">📆 Clases Disponibles para Ti (${DB.formatDateES(state.classDate)})</div>
            <div class="row-sub">Mostrando solo clases compatibles con tu tarifa (${allowedAll.length} clases en catálogo)</div>
          </div>
          <div class="btn-row">
            <button class="btn btn-outline btn-sm" onclick="GymApp.shiftClassDate(-1)">◀</button>
            <input type="date" style="width:auto;" value="${esc(state.classDate)}" onchange="GymApp.setClassDate(this.value)" />
            <button class="btn btn-outline btn-sm" onclick="GymApp.shiftClassDate(1)">▶</button>
          </div>
        </div>
        <div class="item-list">
          ${dayClasses.length ? dayClasses.map((c) => {
            const stats = getSessionStats(c.id, state.classDate);
            const myBk = db.classBookings.find((b) => b.classId === c.id && b.date === state.classDate && b.memberId === m.id && b.status !== 'cancelled');
            const isFull = stats.confirmed >= Number(c.capacity);
            return `<div class="list-row">
              <div>
                <div class="row-title">${esc(c.name)} · ${esc(c.time)} (${c.durationMin} min) ${tierBadge(c.tier)}</div>
                <div class="row-sub">📍 ${esc(c.room)} · Plazas ocupadas: ${stats.confirmed}/${c.capacity}</div>
              </div>
              <div class="btn-row">
                ${myBk
                  ? `${statusBadge(myBk.status)} ${myBk.usedBono ? '<span class="badge badge-indigo">Con Bono</span>' : ''} <button class="btn btn-danger btn-sm" onclick="GymApp.cancelBooking('${myBk.id}')">Cancelar (+1 Bono)</button>`
                  : isFull
                    ? `<button class="btn btn-outline btn-sm" onclick="GymApp.memberBookClass('${c.id}', '${state.classDate}', false)">⏳ Lista de espera</button>`
                    : `${bonos > 0 ? `<button class="btn btn-primary btn-sm" onclick="GymApp.memberBookClass('${c.id}', '${state.classDate}', true)">🎟️ Canjear 1 Bono</button>` : ''}
                       <button class="btn ${bonos > 0 ? 'btn-outline' : 'btn-primary'} btn-sm" onclick="GymApp.memberBookClass('${c.id}', '${state.classDate}', false)">✓ Apuntarme</button>`
                }
              </div>
            </div>`;
          }).join('') : '<div class="row-sub">No hay clases disponibles para tu tarifa este día. Prueba otro día en el calendario.</div>'}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">🗓️ Mis Próximas Clases Reservadas (${upcoming.length})</div>
        </div>
        <div class="item-list">
          ${upcoming.slice(0, 30).map((b) => {
            const c = getClass(b.classId);
            if (!c) return '';
            return `<div class="list-row">
              <div>
                <div class="row-title">${esc(c.name)} ${statusBadge(b.status)} ${b.usedBono ? '<span class="badge badge-indigo">🎟️ Con Bono</span>' : ''}</div>
                <div class="row-sub">📆 ${DB.formatDateES(b.date)} · ⏰ ${esc(c.time)} · 📍 ${esc(c.room)}</div>
              </div>
              <button class="btn btn-danger btn-sm" onclick="GymApp.cancelBooking('${b.id}')">${b.status === 'confirmed' ? 'Cancelar (+1 Bono)' : 'Quitar de espera'}</button>
            </div>`;
          }).join('') || '<div class="row-sub">No tienes clases reservadas todavía.</div>'}
          ${upcoming.length > 30 ? `<div class="row-sub">Mostrando las próximas 30 de ${upcoming.length} sesiones reservadas en tu calendario.</div>` : ''}
        </div>
      </div>
    `;
  }

  function renderMemberDiet() {
    const m = getMember(state.activeMemberId);
    if (!m) return '';
    const diets = db.diets.filter((d) => d.memberId === m.id);
    return diets.length
      ? diets.map((d) => renderDietCard(d, true)).join('')
      : '<div class="card row-sub">Tu entrenador aún no ha subido tu dieta personalizada.</div>';
  }

  function renderMemberAppointments() {
    const m = getMember(state.activeMemberId);
    if (!m) return '';
    const list = db.appointments.filter((a) => a.memberId === m.id).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    return `
      <div class="card">
        <div class="card-header">
          <div class="card-title">📅 Mis Citas con el Entrenador (${list.length})</div>
          <button class="btn btn-accent btn-sm" onclick="GymApp.openMemberAptRequest()">+ Solicitar Cita</button>
        </div>
        <div class="item-list">
          ${list.map((a) => `<div class="list-row">
            <div>
              <div class="row-title">${esc(a.title)} ${statusBadge(a.status)}</div>
              <div class="row-sub">🏷 ${esc(a.type)} · 📆 ${DB.formatDateES(a.date)} a las ${esc(a.time)} (${a.durationMin} min)</div>
              ${a.notes ? `<div class="row-sub">📝 ${esc(a.notes)}</div>` : ''}
            </div>
            ${a.status !== 'cancelled' && a.status !== 'completed' ? `<button class="btn btn-danger btn-sm" onclick="GymApp.setAptStatus('${a.id}','cancelled')">Cancelar</button>` : ''}
          </div>`).join('') || '<div class="row-sub">No tienes citas registradas.</div>'}
        </div>
      </div>
    `;
  }

  function renderMemberProgress() {
    const m = getMember(state.activeMemberId);
    if (!m) return '';
    const logs = db.progressLogs.filter((p) => p.memberId === m.id).sort((a, b) => b.date.localeCompare(a.date));
    const rut = db.routines.find((r) => r.memberId === m.id);

    return `
      <div class="card">
        <div class="card-header">
          <div class="card-title">📈 Mi Evolución</div>
          <button class="btn btn-primary btn-sm" onclick="GymApp.openProgressModal('${m.id}')">+ Registrar Peso Hoy</button>
        </div>
        ${renderProgressChartSVG(logs)}
        <div class="item-list" style="margin-top:12px;">
          ${logs.map((l) => `<div class="list-row">
            <div>
              <div class="row-title">${DB.formatDateES(l.date)} · <strong>${l.weightKg} kg</strong></div>
              <div class="row-sub">${l.bodyFatPct ? `Grasa: ${l.bodyFatPct}% · ` : ''}${l.waistCm ? `Cintura: ${l.waistCm}cm · ` : ''}${esc(l.notes)}</div>
            </div>
          </div>`).join('') || '<div class="row-sub">Sin registros todavía.</div>'}
        </div>
      </div>

      <div class="card">
        <div class="card-title" style="margin-bottom:10px;">💪 Mi Rutina de Entrenamiento</div>
        ${rut ? `
          <div style="font-weight:800; margin-bottom:6px;">${esc(rut.name)} (${rut.daysPerWeek} días/semana)</div>
          ${(rut.blocks || []).map((b) => `<div class="meal-box"><strong>${esc(b.day)}</strong><div class="row-sub" style="color:var(--text); margin-top:3px;">${esc(b.exercises)}</div></div>`).join('')}
        ` : '<div class="row-sub">Aún no tienes una rutina asignada.</div>'}
      </div>
    `;
  }

  // ==================== MODALS & CRUD ACTIONS ====================
  function openMemberModal(id) {
    const m = id ? getMember(id) : null;
    $('modal-member-title').textContent = m ? 'Editar Socio' : 'Nuevo Socio';
    $('mem-id').value = m ? m.id : '';
    $('mem-name').value = m ? m.name : '';
    $('mem-status').value = m ? m.status : 'active';
    $('mem-plan').value = m ? (m.planType || 'estandar') : 'estandar';
    $('mem-bonos').value = m ? Number(m.bonusCredits || 0) : 0;
    $('mem-phone').value = m ? m.phone : '';
    $('mem-email').value = m ? m.email : '';
    $('mem-goal').value = m ? m.goal : '';
    $('mem-birth').value = m ? (m.birthYear || '') : '';
    $('mem-height').value = m ? (m.heightCm || '') : '';
    $('mem-notes').value = m ? (m.notes || '') : '';
    openModal('modal-member');
  }

  function saveMember() {
    const id = $('mem-id').value;
    const name = $('mem-name').value.trim();
    if (!name) return alert('Introduce el nombre del socio.');

    const payload = {
      name,
      status: $('mem-status').value,
      planType: $('mem-plan').value || 'estandar',
      bonusCredits: Math.max(0, Number($('mem-bonos').value) || 0),
      phone: $('mem-phone').value.trim().replace(/\s+/g, ''),
      email: $('mem-email').value.trim(),
      goal: $('mem-goal').value.trim(),
      birthYear: Number($('mem-birth').value) || null,
      heightCm: Number($('mem-height').value) || null,
      notes: $('mem-notes').value.trim()
    };

    if (id) {
      const idx = db.members.findIndex((m) => m.id === id);
      if (idx >= 0) db.members[idx] = { ...db.members[idx], ...payload };
    } else {
      db.members.push({ id: DB.uid('mem'), joinedAt: DB.toISODate(new Date()), bonusHistory: [], ...payload });
    }
    persist();
    closeModal('modal-member');
    showToast('✓ Socio guardado en la base de datos');
    renderAll();
  }

  function deleteMember(id) {
    if (!confirm('¿Eliminar este socio y sus citas/reservas futuras?')) return;
    db.members = db.members.filter((m) => m.id !== id);
    db.appointments = db.appointments.filter((a) => a.memberId !== id);
    db.classBookings = db.classBookings.filter((b) => b.memberId !== id);
    db.classEnrollments = db.classEnrollments.filter((e) => e.memberId !== id);
    persist();
    showToast('Socio eliminado');
    renderAll();
  }

  function openAppointmentModal(aptId, defaultMemberId) {
    const a = aptId ? db.appointments.find((x) => x.id === aptId) : null;
    $('modal-apt-title').textContent = a ? 'Editar Cita' : 'Nueva Cita';
    fillMemberSelect('apt-member', a ? a.memberId : (defaultMemberId || (db.members[0] && db.members[0].id)));
    $('apt-id').value = a ? a.id : '';
    $('apt-type').value = a ? a.type : 'Entreno Personal 1-a-1';
    $('apt-title').value = a ? a.title : '';
    $('apt-date').value = a ? a.date : DB.toISODate(new Date());
    $('apt-time').value = a ? a.time : '10:00';
    $('apt-duration').value = a ? a.durationMin : 45;
    $('apt-status').value = a ? a.status : 'confirmed';
    $('apt-notes').value = a ? (a.notes || '') : '';
    $('apt-auto-notify').checked = !a;
    openModal('modal-appointment');
  }

  function openMemberAptRequest() {
    openAppointmentModal(null, state.activeMemberId);
    $('apt-status').value = 'pending';
    $('apt-auto-notify').checked = false;
    $('modal-apt-title').textContent = 'Solicitar Cita al Entrenador';
  }

  function saveAppointment() {
    const id = $('apt-id').value;
    const memberId = $('apt-member').value;
    const title = $('apt-title').value.trim() || $('apt-type').value;
    const date = $('apt-date').value;
    const time = $('apt-time').value;
    if (!memberId || !date || !time) return alert('Completa socio, fecha y hora.');

    const payload = {
      memberId,
      type: $('apt-type').value,
      title,
      date,
      time,
      durationMin: Number($('apt-duration').value) || 45,
      status: $('apt-status').value,
      notes: $('apt-notes').value.trim()
    };

    let savedId = id;
    if (id) {
      const idx = db.appointments.findIndex((a) => a.id === id);
      if (idx >= 0) db.appointments[idx] = { ...db.appointments[idx], ...payload };
    } else {
      savedId = DB.uid('apt');
      db.appointments.push({ id: savedId, notifiedAt: '', ...payload });
    }
    persist();
    closeModal('modal-appointment');
    showToast('✓ Cita guardada');
    renderAll();

    if ($('apt-auto-notify').checked) {
      notifyAppointment(savedId);
    }
  }

  function setAptStatus(id, status) {
    const a = db.appointments.find((x) => x.id === id);
    if (!a) return;
    a.status = status;
    persist();
    showToast('Estado de cita actualizado');
    renderAll();
  }

  function deleteAppointment(id) {
    db.appointments = db.appointments.filter((a) => a.id !== id);
    persist();
    showToast('Cita eliminada');
    renderAll();
  }

  // ==================== DIET MODAL ====================
  function renderMealEditorRows(meals) {
    const container = $('diet-meals-editor');
    container.innerHTML = (meals || []).map((meal, idx) => `
      <div class="list-row" data-meal-idx="${idx}" style="align-items:flex-start;">
        <div style="flex:1; display:flex; flex-direction:column; gap:6px;">
          <input type="text" class="meal-name-inp" value="${esc(meal.name)}" placeholder="Ej. Desayuno (08:00)" />
          <textarea class="meal-items-inp" style="min-height:54px;" placeholder="Alimentos y cantidades...">${esc(meal.items)}</textarea>
        </div>
        <button type="button" class="btn btn-danger btn-sm" onclick="this.closest('[data-meal-idx]').remove()">✕</button>
      </div>
    `).join('');
  }

  function addMealEditorRow(name, items) {
    const container = $('diet-meals-editor');
    const div = document.createElement('div');
    div.className = 'list-row';
    div.setAttribute('data-meal-idx', 'new');
    div.style.alignItems = 'flex-start';
    div.innerHTML = `
      <div style="flex:1; display:flex; flex-direction:column; gap:6px;">
        <input type="text" class="meal-name-inp" value="${esc(name || '')}" placeholder="Ej. Comida / Merienda" />
        <textarea class="meal-items-inp" style="min-height:54px;" placeholder="Alimentos y cantidades...">${esc(items || '')}</textarea>
      </div>
      <button type="button" class="btn btn-danger btn-sm" onclick="this.closest('[data-meal-idx]').remove()">✕</button>
    `;
    container.appendChild(div);
  }

  function applyDietTemplate(key) {
    const tpl = DIET_TEMPLATES[key];
    if (!tpl) return;
    $('diet-name').value = tpl.name;
    $('diet-goal').value = tpl.goal;
    $('diet-kcal').value = tpl.calories;
    $('diet-prot').value = tpl.proteinG;
    $('diet-carbs').value = tpl.carbsG;
    $('diet-fat').value = tpl.fatG;
    $('diet-water').value = tpl.waterL;
    $('diet-notes').value = tpl.notes;
    renderMealEditorRows(tpl.meals);
  }

  function openDietModal(dietId, defaultMemberId) {
    const d = dietId ? db.diets.find((x) => x.id === dietId) : null;
    $('modal-diet-title').textContent = d ? 'Editar Plan Nutricional' : 'Nuevo Plan Nutricional';
    fillMemberSelect('diet-member', d ? d.memberId : (defaultMemberId || (db.members[0] && db.members[0].id)));
    $('diet-id').value = d ? d.id : '';
    $('diet-name').value = d ? d.name : '';
    $('diet-goal').value = d ? d.goal : '';
    $('diet-kcal').value = d ? d.calories : 2100;
    $('diet-water').value = d ? (d.waterL || 2.8) : 2.8;
    $('diet-prot').value = d ? d.proteinG : 160;
    $('diet-carbs').value = d ? d.carbsG : 210;
    $('diet-fat').value = d ? d.fatG : 65;
    $('diet-notes').value = d ? (d.notes || '') : '';
    $('diet-auto-notify').checked = true;
    renderMealEditorRows(d ? d.meals : DIET_TEMPLATES.deficit.meals);
    openModal('modal-diet');
  }

  function saveDiet() {
    const id = $('diet-id').value;
    const memberId = $('diet-member').value;
    const name = $('diet-name').value.trim();
    if (!memberId || !name) return alert('Selecciona socio y nombre de la dieta.');

    const meals = [];
    document.querySelectorAll('#diet-meals-editor [data-meal-idx]').forEach((row) => {
      const mName = row.querySelector('.meal-name-inp').value.trim();
      const mItems = row.querySelector('.meal-items-inp').value.trim();
      if (mName || mItems) meals.push({ name: mName || 'Comida', items: mItems });
    });

    const payload = {
      memberId,
      name,
      goal: $('diet-goal').value.trim(),
      calories: Number($('diet-kcal').value) || 2000,
      proteinG: Number($('diet-prot').value) || 0,
      carbsG: Number($('diet-carbs').value) || 0,
      fatG: Number($('diet-fat').value) || 0,
      waterL: Number($('diet-water').value) || 2.5,
      notes: $('diet-notes').value.trim(),
      meals,
      active: true,
      updatedAt: DB.toISODate(new Date())
    };

    let savedId = id;
    if (id) {
      const idx = db.diets.findIndex((d) => d.id === id);
      if (idx >= 0) db.diets[idx] = { ...db.diets[idx], ...payload };
    } else {
      // Marcar anteriores del mismo socio como no activas si prefieres historial
      db.diets.forEach((d) => { if (d.memberId === memberId) d.active = false; });
      savedId = DB.uid('diet');
      db.diets.unshift({ id: savedId, ...payload });
    }
    persist();
    closeModal('modal-diet');
    showToast('✓ Dieta guardada');
    renderAll();

    if ($('diet-auto-notify').checked) {
      notifyDiet(savedId);
    }
  }

  function deleteDiet(id) {
    if (!confirm('¿Eliminar esta dieta?')) return;
    db.diets = db.diets.filter((d) => d.id !== id);
    persist();
    renderAll();
  }

  // ==================== CLASS & RECURRING ENROLLMENT ====================
  function openClassModal(classId) {
    const c = classId ? getClass(classId) : null;
    $('modal-class-title').textContent = c ? 'Editar Clase' : 'Nueva Clase Dirigida';
    $('cls-id').value = c ? c.id : '';
    $('cls-name').value = c ? c.name : '';
    $('cls-instructor').value = c ? c.instructor : db.meta.trainerName;
    $('cls-room').value = c ? c.room : 'Sala Principal';
    $('cls-time').value = c ? c.time : '19:00';
    $('cls-duration').value = c ? c.durationMin : 45;
    $('cls-capacity').value = c ? c.capacity : 16;
    $('cls-level').value = c ? c.level : 'Todos los niveles';
    $('cls-tier').value = c ? (c.tier || 'estandar') : 'estandar';
    $('cls-color').value = c ? (c.color || '#06b6d4') : '#06b6d4';

    const selected = new Set(c ? (c.daysOfWeek || []) : [1, 3, 5]);
    document.querySelectorAll('#cls-days-picker .day-chip').forEach((btn) => {
      const day = Number(btn.getAttribute('data-day'));
      btn.classList.toggle('selected', selected.has(day));
    });
    openModal('modal-class');
  }

  function saveClass() {
    const id = $('cls-id').value;
    const name = $('cls-name').value.trim();
    const daysOfWeek = [];
    document.querySelectorAll('#cls-days-picker .day-chip.selected').forEach((btn) => {
      daysOfWeek.push(Number(btn.getAttribute('data-day')));
    });
    if (!name || !daysOfWeek.length) return alert('Introduce el nombre de la clase y marca al menos un día.');

    const payload = {
      name,
      instructor: $('cls-instructor').value.trim(),
      room: $('cls-room').value.trim(),
      time: $('cls-time').value,
      durationMin: Number($('cls-duration').value) || 45,
      capacity: Number($('cls-capacity').value) || 15,
      level: $('cls-level').value.trim(),
      tier: $('cls-tier').value || 'estandar',
      color: $('cls-color').value,
      daysOfWeek,
      active: true
    };

    if (id) {
      const idx = db.classes.findIndex((c) => c.id === id);
      if (idx >= 0) db.classes[idx] = { ...db.classes[idx], ...payload };
    } else {
      db.classes.push({ id: DB.uid('cls'), ...payload });
    }
    persist();
    closeModal('modal-class');
    showToast('✓ Clase guardada');
    renderAll();
  }

  function deleteClass(id) {
    if (!confirm('¿Eliminar esta clase y sus reservas futuras?')) return;
    db.classes = db.classes.filter((c) => c.id !== id);
    db.classBookings = db.classBookings.filter((b) => b.classId !== id);
    persist();
    renderAll();
  }

  function updateEnrollLivePreview() {
    const startDate = $('enr-start').value;
    const months = Math.max(1, Math.min(12, Number($('enr-months').value) || 1));
    const endDate = DB.addMonths(startDate, months);
    const checkedIds = Array.from(document.querySelectorAll('#enr-classes-list input[type="checkbox"]:checked')).map((el) => el.value);

    let totalSessions = 0;
    const details = [];
    checkedIds.forEach((cid) => {
      const cls = getClass(cid);
      if (!cls) return;
      const dates = DB.generateClassOccurrences(cls, startDate, months);
      totalSessions += dates.length;
      details.push(`${cls.name} (${dates.length} sesiones)`);
    });

    $('enr-live-preview').innerHTML = checkedIds.length
      ? `<strong>📅 Resumen de inscripción automática:</strong> Se generarán <strong>${totalSessions} sesiones</strong> desde el <strong>${DB.formatDateES(startDate)}</strong> hasta el <strong>${DB.formatDateES(endDate)}</strong> (${months} ${months === 1 ? 'mes' : 'meses'}).<br><span style="font-size:12px; color:var(--muted);">${esc(details.join(' · '))}</span>`
      : 'Marca al menos una clase para calcular el calendario de reservas.';
  }

  function openEnrollModal(defaultMemberId, defaultClassId) {
    fillMemberSelect('enr-member', defaultMemberId || (db.members[0] && db.members[0].id));
    $('enr-start').value = DB.toISODate(new Date());
    $('enr-months').value = 3;
    $('enr-auto-notify').checked = true;

    const listEl = $('enr-classes-list');
    listEl.innerHTML = db.classes.map((c) => {
      const checked = defaultClassId ? c.id === defaultClassId : false;
      return `<label class="enroll-class-item">
        <span style="display:flex; align-items:center; gap:10px;">
          <input type="checkbox" value="${esc(c.id)}" ${checked ? 'checked' : ''} style="width:auto;" />
          <span>
            <strong>${esc(c.name)}</strong> ${tierBadge(c.tier)}
            <div class="row-sub">${formatDaysList(c.daysOfWeek)} · ${esc(c.time)} · ${esc(c.room)} (${c.capacity} plazas)</div>
          </span>
        </span>
      </label>`;
    }).join('') || '<div class="row-sub">Primero crea alguna clase.</div>';

    listEl.querySelectorAll('input[type="checkbox"]').forEach((cb) => cb.addEventListener('change', updateEnrollLivePreview));
    updateEnrollLivePreview();
    openModal('modal-enroll');
  }

  function confirmEnroll() {
    const memberId = $('enr-member').value;
    const startDate = $('enr-start').value;
    const months = Math.max(1, Math.min(12, Number($('enr-months').value) || 1));
    const fullPolicy = $('enr-policy').value;
    const classIds = Array.from(document.querySelectorAll('#enr-classes-list input[type="checkbox"]:checked')).map((el) => el.value);

    if (!memberId) return alert('Selecciona un socio.');
    if (!classIds.length) return alert('Selecciona al menos una clase.');

    const res = DB.enrollMemberInClasses(db, { memberId, classIds, startDate, months, fullPolicy });
    persist();
    closeModal('modal-enroll');
    showToast(`✓ Inscrito en ${res.createdCount} sesiones (${res.waitlistCount} en espera)`);
    renderAll();

    if ($('enr-auto-notify').checked) {
      const m = getMember(memberId);
      const classNames = classIds.map((id) => (getClass(id) ? getClass(id).name : '')).filter(Boolean).join(', ');
      openNotifyModal(
        m,
        'Calendario de clases',
        `Confirmación de clases en ${db.meta.gymName}`,
        `¡Hola ${m ? m.name.split(' ')[0] : ''}! 💪\n\nTe hemos inscrito en: *${classNames}* durante los próximos *${months} ${months === 1 ? 'mes' : 'meses'}* (hasta el ${DB.formatDateES(res.endDate)}).\n• Sesiones confirmadas: ${res.createdCount}${res.waitlistCount ? `\n• Sesiones en lista de espera: ${res.waitlistCount}` : ''}\n\n¡Nos vemos entrenando!`
      );
    }
  }

  function cancelEnrollment(enrollmentId) {
    if (!confirm('¿Anular todas las reservas futuras de esta inscripción recurrente?')) return;
    const today = DB.toISODate(new Date());
    db.classBookings = db.classBookings.filter((b) => !(b.enrollmentId === enrollmentId && b.date >= today));
    db.classEnrollments = db.classEnrollments.filter((e) => e.id !== enrollmentId);
    persist();
    showToast('Inscripción y reservas futuras anuladas');
    renderAll();
  }

  function openSessionModal(classId, date) {
    const cls = getClass(classId);
    if (!cls) return;
    const bookings = db.classBookings.filter((b) => b.classId === classId && b.date === date && b.status !== 'cancelled');
    $('modal-session-title').textContent = `${cls.name} · ${DB.formatDateES(date)} (${cls.time})`;

    const bookedIds = new Set(bookings.map((b) => b.memberId));
    const availableMembers = db.members.filter((m) => !bookedIds.has(m.id));

    $('modal-session-body').innerHTML = `
      <div class="row-sub">Sala: <strong>${esc(cls.room)}</strong> · Aforo: <strong>${bookings.filter((b) => b.status === 'confirmed').length}/${cls.capacity}</strong></div>
      <div class="btn-row">
        <select id="sess-add-member" style="flex:1;">
          ${availableMembers.map((m) => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('') || '<option value="">Todos los socios ya están apuntados</option>'}
        </select>
        ${availableMembers.length ? `<button class="btn btn-primary btn-sm" onclick="GymApp.addMemberToSession('${classId}','${date}')">+ Añadir a esta sesión</button>` : ''}
      </div>
      <div class="item-list">
        ${bookings.map((b) => {
          const m = getMember(b.memberId);
          return `<div class="list-row">
            <div>
              <div class="row-title">${esc(m ? m.name : 'Socio')} ${statusBadge(b.status)}</div>
              <div class="row-sub">${b.enrollmentId ? 'Inscripción recurrente' : 'Reserva puntual'}</div>
            </div>
            <div class="btn-row">
              ${b.status === 'waitlist' ? `<button class="btn btn-soft btn-sm" onclick="GymApp.promoteBooking('${b.id}','${classId}','${date}')">Pasar a confirmada</button>` : ''}
              <button class="btn btn-danger btn-sm" onclick="GymApp.removeFromSession('${b.id}','${classId}','${date}')">Quitar</button>
            </div>
          </div>`;
        }).join('') || '<div class="row-sub">Nadie inscrito todavía para este día.</div>'}
      </div>
    `;
    openModal('modal-session');
  }

  function addMemberToSession(classId, date) {
    const memberId = $('sess-add-member').value;
    if (!memberId) return;
    const res = DB.bookClassForMember(db, { classId, memberId, date, useBono: false, byTrainer: true });
    if (!res.ok) return alert(res.error);
    persist();
    openSessionModal(classId, date);
    renderAll();
  }

  function promoteBooking(bookingId, classId, date) {
    const b = db.classBookings.find((x) => x.id === bookingId);
    if (b) b.status = 'confirmed';
    persist();
    openSessionModal(classId, date);
    renderAll();
  }

  function removeFromSession(bookingId, classId, date) {
    db.classBookings = db.classBookings.filter((b) => b.id !== bookingId);
    persist();
    openSessionModal(classId, date);
    renderAll();
  }

  function memberBookClass(classId, date, useBono) {
    const res = DB.bookClassForMember(db, {
      classId,
      memberId: state.activeMemberId,
      date,
      useBono: Boolean(useBono),
      byTrainer: false
    });
    if (!res.ok) return alert(res.error);
    persist();
    if (res.status === 'waitlist') {
      showToast('⏳ Clase llena: añadido a lista de espera (no se gasta bono)');
    } else if (res.usedBono) {
      showToast('🎟️ ¡Plaza reservada canjeando 1 Bono!');
    } else {
      showToast('✓ Plaza reservada');
    }
    renderAll();
  }

  function cancelBooking(bookingId) {
    const res = DB.cancelBookingWithBono(db, bookingId, true);
    if (!res.ok) return;
    persist();
    if (res.bonoAwarded) {
      showToast(`✓ Reserva cancelada · ¡+1 Bono añadido! (Total: ${res.bonusCredits})`);
    } else {
      showToast('Reserva quitada de lista de espera');
    }
    renderAll();
  }

  function openMemberProfile(memberId) {
    const now = new Date();
    state.selectedMemberId = memberId;
    state.profileCalYear = now.getFullYear();
    state.profileCalMonth = now.getMonth();
    switchTab('member_profile');
  }

  function shiftProfileMonth(delta) {
    if (delta === 0) {
      const now = new Date();
      state.profileCalYear = now.getFullYear();
      state.profileCalMonth = now.getMonth();
    } else {
      const d = new Date(state.profileCalYear, state.profileCalMonth + delta, 1);
      state.profileCalYear = d.getFullYear();
      state.profileCalMonth = d.getMonth();
    }
    renderAll();
  }

  function adjustBonoTrainer(memberId, delta) {
    const m = getMember(memberId);
    if (!m) return;
    const total = DB.adjustMemberBonus(m, delta, delta > 0 ? 'Bono añadido por el entrenador' : 'Bono descontado por el entrenador');
    persist();
    showToast(`🎟️ Bonos de ${m.name.split(' ')[0]}: ${total}`);
    renderAll();
  }

  // ==================== NOTIFICATIONS (WHATSAPP & EMAIL) ====================
  function openNotifyModal(member, category, subject, message) {
    state.notifyContext = { member, category };
    $('modal-notify-title').textContent = `📣 Avisar a ${member ? member.name : 'Socio'}`;
    $('notify-recipient-info').innerHTML = member
      ? `📱 WhatsApp: <strong>${esc(member.phone || 'No indicado')}</strong> · ✉️ Email: <strong>${esc(member.email || 'No indicado')}</strong>`
      : 'Sin datos de contacto';
    $('notify-subject').value = subject;
    $('notify-message').value = message;
    openModal('modal-notify');
  }

  function notifyAppointment(aptId) {
    const a = db.appointments.find((x) => x.id === aptId);
    if (!a) return;
    const m = getMember(a.memberId);
    const first = m ? m.name.split(' ')[0] : '';
    const msg = `¡Hola ${first}! 👋\n\nTe confirmamos tu cita en *${db.meta.gymName}*:\n📅 Fecha: *${DB.formatDateES(a.date)}*\n⏰ Hora: *${a.time}* (${a.durationMin} min)\n🏷 Tipo: ${a.type} — ${a.title}${a.notes ? `\n📝 Nota: ${a.notes}` : ''}\n\nSi necesitas cambiarla, avísanos con antelación. ¡Un saludo!`;
    openNotifyModal(m, 'Cita', `Recordatorio de cita - ${DB.formatDateES(a.date)} ${a.time}`, msg);
  }

  function notifyDiet(dietId) {
    const d = db.diets.find((x) => x.id === dietId);
    if (!d) return;
    const m = getMember(d.memberId);
    const first = m ? m.name.split(' ')[0] : '';
    const mealsTxt = (d.meals || []).map((meal) => `• *${meal.name}*: ${meal.items}`).join('\n');
    const msg = `¡Hola ${first}! 🥗\n\nTu entrenador ha actualizado tu plan nutricional: *${d.name}*\n🔥 Objetivo: ${d.calories} kcal/día (P: ${d.proteinG}g · C: ${d.carbsG}g · G: ${d.fatG}g · 💧 ${d.waterL || 2.5}L)\n\n${mealsTxt}${d.notes ? `\n\n📌 Notas: ${d.notes}` : ''}\n\nYa puedes consultarlo completo en tu Portal del Socio.`;
    openNotifyModal(m, 'Dieta', `Tu nueva dieta: ${d.name}`, msg);
  }

  function openCustomNotify(memberId) {
    const m = getMember(memberId);
    const first = m ? m.name.split(' ')[0] : '';
    openNotifyModal(m, 'Mensaje', `Mensaje de tu entrenador - ${db.meta.gymName}`, `¡Hola ${first}! ¿Cómo va la semana de entrenos? `);
  }

  function recordNotification(channel) {
    if (!state.notifyContext || !state.notifyContext.member) return;
    db.notifications.unshift({
      id: DB.uid('not'),
      memberId: state.notifyContext.member.id,
      channel,
      category: state.notifyContext.category,
      summary: $('notify-subject').value.trim(),
      sentAt: new Date().toISOString()
    });
    persist();
    renderAll();
  }

  function sendViaWhatsApp() {
    const m = state.notifyContext && state.notifyContext.member;
    const text = $('notify-message').value;
    const rawPhone = (m && m.phone ? m.phone : '').replace(/\D/g, '');
    if (!rawPhone) return alert('Este socio no tiene teléfono WhatsApp guardado.');
    const url = `https://wa.me/${rawPhone}?text=${encodeURIComponent(text)}`;
    recordNotification('whatsapp');
    window.open(url, '_blank', 'noopener');
    closeModal('modal-notify');
    showToast('💬 Abriendo WhatsApp y aviso registrado');
  }

  function sendViaEmail() {
    const m = state.notifyContext && state.notifyContext.member;
    const email = m && m.email ? m.email : '';
    if (!email) return alert('Este socio no tiene email guardado.');
    const sub = $('notify-subject').value;
    const body = $('notify-message').value;
    recordNotification('email');
    window.location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(sub)}&body=${encodeURIComponent(body)}`;
    closeModal('modal-notify');
    showToast('✉️ Abriendo gestor de correo y aviso registrado');
  }

  // ==================== ROUTINE & PROGRESS ====================
  function openRoutineModal() {
    fillMemberSelect('rut-member', state.progMemberFilter);
    $('rut-id').value = '';
    $('rut-name').value = '';
    $('rut-days').value = 3;
    $('rut-blocks-editor').innerHTML = '';
    addRoutineBlockRow('Día 1 - Tren Superior', 'Press banca 4x8 · Remo 4x10 · Elevaciones laterales 3x15');
    addRoutineBlockRow('Día 2 - Tren Inferior', 'Sentadilla 4x8 · Peso muerto rumano 4x10 · Prensa 3x12');
    openModal('modal-routine');
  }

  function addRoutineBlockRow(day, exercises) {
    const row = document.createElement('div');
    row.className = 'list-row';
    row.setAttribute('data-rut-block', '1');
    row.innerHTML = `
      <div style="flex:1; display:flex; flex-direction:column; gap:6px;">
        <input type="text" class="rut-day-inp" value="${esc(day || '')}" placeholder="Día 1 - Torso" />
        <textarea class="rut-ex-inp" style="min-height:50px;" placeholder="Ejercicios, series y repeticiones...">${esc(exercises || '')}</textarea>
      </div>
      <button type="button" class="btn btn-danger btn-sm" onclick="this.closest('[data-rut-block]').remove()">✕</button>
    `;
    $('rut-blocks-editor').appendChild(row);
  }

  function saveRoutine() {
    const memberId = $('rut-member').value;
    const name = $('rut-name').value.trim();
    if (!memberId || !name) return alert('Selecciona socio y nombre de rutina.');
    const blocks = [];
    document.querySelectorAll('#rut-blocks-editor [data-rut-block]').forEach((el) => {
      const day = el.querySelector('.rut-day-inp').value.trim();
      const exercises = el.querySelector('.rut-ex-inp').value.trim();
      if (day || exercises) blocks.push({ day: day || 'Sesión', exercises });
    });
    db.routines.unshift({
      id: DB.uid('rut'),
      memberId,
      name,
      daysPerWeek: Number($('rut-days').value) || 3,
      blocks,
      updatedAt: DB.toISODate(new Date())
    });
    persist();
    closeModal('modal-routine');
    showToast('✓ Rutina asignada');
    renderAll();
  }

  function deleteRoutine(id) {
    db.routines = db.routines.filter((r) => r.id !== id);
    persist();
    renderAll();
  }

  function openProgressModal(defaultMemberId) {
    fillMemberSelect('prog-member', defaultMemberId || state.progMemberFilter);
    $('prog-date').value = DB.toISODate(new Date());
    $('prog-weight').value = '';
    $('prog-fat').value = '';
    $('prog-waist').value = '';
    $('prog-notes').value = '';
    openModal('modal-progress');
  }

  function saveProgress() {
    const memberId = $('prog-member').value;
    const date = $('prog-date').value;
    const weightKg = Number($('prog-weight').value);
    if (!memberId || !date || !weightKg) return alert('Introduce fecha y peso.');
    db.progressLogs.push({
      id: DB.uid('prog'),
      memberId,
      date,
      weightKg,
      bodyFatPct: Number($('prog-fat').value) || null,
      waistCm: Number($('prog-waist').value) || null,
      notes: $('prog-notes').value.trim()
    });
    state.progMemberFilter = memberId;
    persist();
    closeModal('modal-progress');
    showToast('✓ Medida registrada');
    renderAll();
  }

  function deleteProgress(id) {
    db.progressLogs = db.progressLogs.filter((p) => p.id !== id);
    persist();
    renderAll();
  }

  // ==================== DATABASE MANAGEMENT ====================
  function saveGymSettings() {
    db.meta.gymName = $('cfg-gym-name').value.trim() || 'VK Training';
    db.meta.trainerName = $('cfg-trainer-name').value.trim() || 'Entrenador Principal';
    db.meta.trainerPhone = $('cfg-trainer-phone').value.trim();
    db.meta.trainerEmail = $('cfg-trainer-email').value.trim();
    persist();
    showToast('✓ Ajustes guardados');
    renderAll();
  }

  function exportJSON() {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `vk-training-backup-${DB.toISODate(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('💾 Backup JSON descargado');
  }

  function importJSON(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || !Array.isArray(parsed.members) || !Array.isArray(parsed.classes)) {
          throw new Error('Formato inválido');
        }
        db = DB.normalizeDB(parsed);
        persist();
        state.activeMemberId = db.members[0] ? db.members[0].id : '';
        showToast('✓ Base de datos importada correctamente');
        renderAll();
      } catch (e) {
        alert('No se pudo importar el archivo JSON: ' + e.message);
      }
    };
    reader.readAsText(file);
  }

  function loadDemo() {
    if (!confirm('¿Restaurar los datos de demostración?')) return;
    db = DB.createDemoData();
    persist();
    state.activeMemberId = db.members[0] ? db.members[0].id : '';
    showToast('✨ Datos demo restaurados');
    renderAll();
  }

  function resetEmpty() {
    if (!confirm('¿Vaciar toda la base de datos local?')) return;
    db = DB.createEmptySchema();
    persist();
    state.activeMemberId = '';
    showToast('Base de datos vaciada');
    renderAll();
  }

  // ==================== EVENT WIRING ====================
  function bindStaticEvents() {
    document.body.addEventListener('click', (e) => {
      const navBtn = e.target.closest('[data-tab]');
      if (navBtn) {
        switchTab(navBtn.getAttribute('data-tab'));
      }
    });

    $('btn-role-trainer').addEventListener('click', () => setRole('trainer'));
    $('btn-role-member').addEventListener('click', () => setRole('member'));
    $('member-impersonate-select').addEventListener('change', (e) => {
      state.activeMemberId = e.target.value;
      renderAll();
    });

    $('btn-toggle-theme').addEventListener('click', () => {
      document.body.classList.toggle('dark');
      $('btn-toggle-theme').textContent = document.body.classList.contains('dark') ? '☀️' : '🌙';
    });

    $('btn-quick-export').addEventListener('click', exportJSON);
    $('btn-save-member').addEventListener('click', saveMember);
    $('btn-save-apt').addEventListener('click', saveAppointment);
    $('btn-save-diet').addEventListener('click', saveDiet);
    $('btn-add-meal-row').addEventListener('click', () => addMealEditorRow('', ''));
    $('btn-save-class').addEventListener('click', saveClass);
    $('btn-confirm-enroll').addEventListener('click', confirmEnroll);
    $('btn-save-routine').addEventListener('click', saveRoutine);
    $('btn-add-rut-block').addEventListener('click', () => addRoutineBlockRow('', ''));
    $('btn-save-progress').addEventListener('click', saveProgress);

    $('btn-notify-whatsapp').addEventListener('click', sendViaWhatsApp);
    $('btn-notify-email').addEventListener('click', sendViaEmail);
    $('btn-notify-copy').addEventListener('click', () => {
      navigator.clipboard && navigator.clipboard.writeText($('notify-message').value);
      showToast('📋 Texto copiado al portapapeles');
    });

    document.querySelectorAll('#cls-days-picker .day-chip').forEach((btn) => {
      btn.addEventListener('click', () => btn.classList.toggle('selected'));
    });

    document.querySelectorAll('.enr-preset').forEach((btn) => {
      btn.addEventListener('click', () => {
        $('enr-months').value = btn.getAttribute('data-months');
        updateEnrollLivePreview();
      });
    });
    $('enr-months').addEventListener('input', updateEnrollLivePreview);
    $('enr-start').addEventListener('change', updateEnrollLivePreview);
  }

  window.GymApp = {
    switchTab,
    openModal,
    closeModal,
    openMemberModal,
    openMemberProfile,
    shiftProfileMonth,
    adjustBonoTrainer,
    deleteMember,
    setMemberSearch: (v) => { state.memberSearch = v; renderAll(); },
    setMemberFilter: (v) => { state.memberFilter = v; renderAll(); },
    openAppointmentModal,
    openMemberAptRequest,
    setAptStatus,
    deleteAppointment,
    setAptFilter: (v) => { state.aptFilter = v; renderAll(); },
    openDietModal,
    applyDietTemplate,
    deleteDiet,
    openClassModal,
    deleteClass,
    setClassDate: (v) => { state.classDate = v || DB.toISODate(new Date()); renderAll(); },
    shiftClassDate: (d) => { state.classDate = DB.addDays(state.classDate, d); renderAll(); },
    openEnrollModal,
    cancelEnrollment,
    openSessionModal,
    addMemberToSession,
    promoteBooking,
    removeFromSession,
    memberBookClass,
    cancelBooking,
    notifyAppointment,
    notifyDiet,
    openCustomNotify,
    openRoutineModal,
    deleteRoutine,
    openProgressModal,
    deleteProgress,
    setProgMember: (v) => { state.progMemberFilter = v; renderAll(); },
    saveGymSettings,
    setDbTable: (v) => { state.dbTableView = v; renderAll(); },
    exportJSON,
    importJSON,
    loadDemo,
    resetEmpty
  };

  bindStaticEvents();
  renderAll();
})();
