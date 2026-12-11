(function () {
  const DB = window.GymDB;
  const SESSION_KEY = 'vk_member_session_id';

  let db = DB.loadDB();
  const nowDate = new Date();

  const state = {
    memberId: localStorage.getItem(SESSION_KEY) || '',
    tab: 'm_home',
    classDate: DB.toISODate(nowDate),
    calYear: nowDate.getFullYear(),
    calMonth: nowDate.getMonth()
  };

  // Nombres claros y cortos en móvil (mobileLabel) — nunca "Mi / Mis / Mi / Mis"
  const MEMBER_TABS = [
    { id: 'm_home', icon: '🏠', label: 'Mi Resumen', mobileLabel: 'Resumen' },
    { id: 'm_classes', icon: '📆', label: 'Mis Clases', mobileLabel: 'Clases' },
    { id: 'm_diet', icon: '🥗', label: 'Mi Dieta', mobileLabel: 'Dieta' },
    { id: 'm_appointments', icon: '📅', label: 'Mis Citas', mobileLabel: 'Citas' },
    { id: 'm_progress', icon: '📈', label: 'Progreso y Rutina', mobileLabel: 'Progreso' }
  ];

  function $(id) { return document.getElementById(id); }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getCurrentMember() {
    return db.members.find((m) => m.id === state.memberId) || null;
  }

  function getClass(id) {
    return db.classes.find((c) => c.id === id) || null;
  }

  function persist() { DB.saveDB(db); }

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 3400);
  }

  function openModal(id) { $(id).classList.add('open'); }
  function closeModal(id) { $(id).classList.remove('open'); }

  function statusBadge(status) {
    const map = {
      confirmed: ['Confirmada', 'badge-green'],
      pending: ['Pendiente', 'badge-amber'],
      completed: ['Completada', 'badge-indigo'],
      cancelled: ['Cancelada', 'badge-red'],
      waitlist: ['Lista espera', 'badge-amber']
    };
    const [label, cls] = map[status] || [status || '—', 'badge-gray'];
    return `<span class="badge ${cls}">${esc(label)}</span>`;
  }

  function tierBadge(tier) {
    return tier === 'premium'
      ? '<span class="badge tier-premium">⭐ Clase Premium</span>'
      : '<span class="badge tier-estandar">Clase Estándar</span>';
  }

  function getSessionStats(classId, date) {
    const confirmed = db.classBookings.filter((b) => b.classId === classId && b.date === date && b.status === 'confirmed').length;
    const waitlist = db.classBookings.filter((b) => b.classId === classId && b.date === date && b.status === 'waitlist').length;
    return { confirmed, waitlist };
  }

  // ==================== AUTHENTICATION ====================
  function showAuthTab(which) {
    const isLogin = which === 'login';
    $('tab-btn-login').classList.toggle('active', isLogin);
    $('tab-btn-register').classList.toggle('active', !isLogin);
    $('form-login').style.display = isLogin ? 'flex' : 'none';
    $('form-register').style.display = isLogin ? 'none' : 'flex';
  }

  function renderDemoQuickLogins() {
    const container = $('demo-quick-logins');
    if (!container) return;
    container.innerHTML = db.members.slice(0, 4).map((m) => `
      <button type="button" class="btn btn-outline btn-sm" onclick="MemberApp.quickLogin('${esc(m.email || m.phone)}')">
        ${esc(m.name.split(' ')[0])} (E:${Number(m.bonusEstandar || 0)} · P:${Number(m.bonusPremium || 0)})
      </button>
    `).join('');
  }

  function loginSuccess(member) {
    state.memberId = member.id;
    state.tab = 'm_home';
    localStorage.setItem(SESSION_KEY, member.id);
    renderApp();
  }

  function quickLogin(identifier) {
    const res = DB.loginMember(db, identifier, '1234');
    if (!res.ok) return alert(res.error);
    loginSuccess(res.member);
    showToast(`¡Bienvenido, ${res.member.name.split(' ')[0]}!`);
  }

  function logout() {
    state.memberId = '';
    localStorage.removeItem(SESSION_KEY);
    renderApp();
  }

  // ==================== NAVIGATION & SHELL ====================
  function switchTab(tabId) {
    state.tab = tabId;
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderApp() {
    db = DB.loadDB();
    const member = getCurrentMember();

    if (!member) {
      $('auth-screen').style.display = 'flex';
      $('member-shell').style.display = 'none';
      $('mobile-nav').style.display = 'none';
      renderDemoQuickLogins();
      return;
    }

    $('auth-screen').style.display = 'none';
    $('member-shell').style.display = 'flex';
    $('mobile-nav').style.display = '';

    $('brand-gym-name').textContent = db.meta.gymName || 'VK Training';
    $('member-sidebar-name').textContent = member.name;
    $('topbar-member-badge').textContent = `👤 ${member.name.split(' ')[0]}`;

    $('side-nav').innerHTML = MEMBER_TABS.map((t) => `
      <button class="nav-item ${state.tab === t.id ? 'active' : ''}" data-tab="${t.id}">
        <span>${t.icon}</span><span>${esc(t.label)}</span>
      </button>
    `).join('');

    $('mobile-nav').innerHTML = MEMBER_TABS.map((t) => `
      <button class="mobile-nav-btn ${state.tab === t.id ? 'active' : ''}" data-tab="${t.id}">
        <span style="font-size:17px">${t.icon}</span><span>${esc(t.mobileLabel)}</span>
      </button>
    `).join('');

    const cur = MEMBER_TABS.find((t) => t.id === state.tab);
    $('page-title').textContent = cur ? `${cur.icon} ${cur.label}` : 'Mi Portal';

    const main = $('main-content');
    switch (state.tab) {
      case 'm_home': main.innerHTML = renderHome(member); break;
      case 'm_classes': main.innerHTML = renderClasses(member); break;
      case 'm_diet': main.innerHTML = renderDiet(member); break;
      case 'm_appointments': main.innerHTML = renderAppointments(member); break;
      case 'm_progress': main.innerHTML = renderProgress(member); break;
      default: main.innerHTML = renderHome(member);
    }
  }

  // ==================== VIEWS ====================
  function renderBonosPair(m) {
    return `
      <div class="bonos-pair">
        <div class="bono-card">
          <div>
            <div class="stat-label" style="font-size:10px;">Bonos Clases Estándar</div>
            <div style="font-size:24px; font-weight:800; color:var(--primary);">🎟️ ${Number(m.bonusEstandar || 0)}</div>
            <div class="row-sub">Para clases tipo Estándar</div>
          </div>
          <span class="badge tier-estandar">Estándar</span>
        </div>
        <div class="bono-card premium-card">
          <div>
            <div class="stat-label" style="font-size:10px; color:#a5f3fc;">Bonos Clases Premium</div>
            <div style="font-size:24px; font-weight:800;">⭐ ${Number(m.bonusPremium || 0)}</div>
            <div style="font-size:12px; opacity:0.88;">Para clases tipo Premium</div>
          </div>
          <span class="badge" style="background:rgba(255,255,255,0.18); color:#fff;">Premium</span>
        </div>
      </div>
    `;
  }

  function renderHome(m) {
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
            <div style="font-size:12px; color:#a5f3fc; font-weight:800; text-transform:uppercase;">${esc(db.meta.gymName || 'VK Training')} · Área Personal</div>
            <div style="font-size:22px; font-weight:800; margin-top:2px;">¡Hola, ${esc(m.name.split(' ')[0])}! 💪</div>
            <div style="font-size:13px; opacity:0.92; margin-top:2px;">Objetivo: ${esc(m.goal || 'Entrenamiento general')}</div>
          </div>
        </div>
      </div>

      ${renderBonosPair(m)}

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Próxima Cita</div>
          <div class="stat-value" style="font-size:18px;">${nextApt ? `${DB.formatDateES(nextApt.date)} · ${esc(nextApt.time)}` : 'Sin citas'}</div>
          <div class="stat-sub">${nextApt ? esc(nextApt.title) : 'Puedes solicitar cita cuando quieras'}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Próxima Clase</div>
          <div class="stat-value" style="font-size:18px;">${nextCls ? esc(nextCls.name) : 'Ninguna'}</div>
          <div class="stat-sub">${nextBooking && nextCls ? `${DB.formatDateES(nextBooking.date)} · ${esc(nextCls.time)} (${futureBookings.length} reservas)` : 'Apúntate desde Clases'}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Mi Dieta Activa</div>
          <div class="stat-value" style="font-size:18px;">${activeDiet ? `${activeDiet.calories} kcal/día` : 'Sin asignar'}</div>
          <div class="stat-sub">${activeDiet ? `P:${activeDiet.proteinG}g · C:${activeDiet.carbsG}g · G:${activeDiet.fatG}g` : 'Tu entrenador la subirá pronto'}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Último Peso</div>
          <div class="stat-value" style="font-size:18px;">${lastProg ? `${lastProg.weightKg} kg` : '—'}</div>
          <div class="stat-sub">${lastProg ? DB.formatDateES(lastProg.date) : 'Registra tu peso'}</div>
        </div>
      </div>

      <div class="btn-row">
        <button class="btn btn-primary" onclick="MemberApp.switchTab('m_classes')">📆 Reservar / Ver Mis Clases</button>
        <button class="btn btn-outline" onclick="MemberApp.switchTab('m_diet')">🥗 Ver Mi Dieta</button>
        <button class="btn btn-outline" onclick="MemberApp.openRequestApt()">📅 Solicitar Cita</button>
      </div>
    `;
  }

  function renderMemberCalendar(memberId) {
    const MONTH_NAMES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    const year = state.calYear;
    const month = state.calMonth;
    const todayStr = DB.toISODate(new Date());
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const gridStart = new Date(year, month, 1 - startOffset);

    const bookingsByDate = {};
    db.classBookings.filter((b) => b.memberId === memberId && b.status !== 'cancelled').forEach((b) => {
      if (!bookingsByDate[b.date]) bookingsByDate[b.date] = [];
      bookingsByDate[b.date].push(b);
    });

    const cells = [];
    for (let i = 0; i < 42; i++) {
      const dt = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      const iso = DB.toISODate(dt);
      const inMonth = dt.getMonth() === month;
      const pills = (bookingsByDate[iso] || []).map((b) => {
        const c = getClass(b.classId);
        const color = c ? (c.color || '#06b6d4') : '#06b6d4';
        return `<div class="cal-pill" style="background:${esc(color)};" onclick="MemberApp.setClassDate('${iso}')">${esc((c ? c.time : '') + ' ' + (c ? c.name : 'Clase'))}</div>`;
      }).join('');

      cells.push(`<div class="cal-cell ${inMonth ? '' : 'other-month'} ${iso === todayStr ? 'is-today' : ''}">
        <div class="cal-day-num">${dt.getDate()}</div>
        ${pills}
      </div>`);
    }

    return `
      <div class="card">
        <div class="card-header">
          <div class="card-title">🗓️ Mi Calendario de Clases · ${MONTH_NAMES[month]} ${year}</div>
          <div class="btn-row">
            <button class="btn btn-outline btn-sm" onclick="MemberApp.shiftCalMonth(-1)">◀</button>
            <button class="btn btn-outline btn-sm" onclick="MemberApp.shiftCalMonth(0)">Hoy</button>
            <button class="btn btn-outline btn-sm" onclick="MemberApp.shiftCalMonth(1)">▶</button>
          </div>
        </div>
        <div class="cal-weekdays">
          <div class="cal-wd">Lun</div><div class="cal-wd">Mar</div><div class="cal-wd">Mié</div>
          <div class="cal-wd">Jue</div><div class="cal-wd">Vie</div><div class="cal-wd">Sáb</div><div class="cal-wd">Dom</div>
        </div>
        <div class="cal-grid">${cells.join('')}</div>
      </div>
    `;
  }

  function renderClasses(m) {
    const today = DB.toISODate(new Date());
    const upcoming = db.classBookings
      .filter((b) => b.memberId === m.id && b.date >= today && b.status !== 'cancelled')
      .sort((a, b) => a.date.localeCompare(b.date));

    const wd = DB.getWeekday(state.classDate);
    // SOLO aparecen las clases para las que el socio tiene bono disponible (>0)
    const allowedClasses = db.classes.filter((c) => c.active && DB.canMemberAccessClass(m, c));
    const dayAllowedClasses = allowedClasses.filter((c) => (c.daysOfWeek || []).includes(wd));
    const totalBonos = Number(m.bonusEstandar || 0) + Number(m.bonusPremium || 0);

    return `
      ${renderBonosPair(m)}

      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">📆 Clases Disponibles según Tus Bonos (${DB.formatDateES(state.classDate)})</div>
            <div class="row-sub">
              ${totalBonos > 0
                ? 'Solo te aparecen las clases a las que te puedes apuntar con tus bonos activos. Si cancelas una clase confirmada, ese bono se libera.'
                : 'No tienes bonos disponibles ahora mismo. Si cancelas alguna clase confirmada se liberará +1 bono automáticamente, o pide un bono nuevo a tu entrenador.'}
            </div>
          </div>
          <div class="btn-row">
            <button class="btn btn-outline btn-sm" onclick="MemberApp.shiftClassDate(-1)">◀</button>
            <input type="date" style="width:auto;" value="${esc(state.classDate)}" onchange="MemberApp.setClassDate(this.value)" />
            <button class="btn btn-outline btn-sm" onclick="MemberApp.shiftClassDate(1)">▶</button>
          </div>
        </div>
        <div class="item-list">
          ${dayAllowedClasses.length ? dayAllowedClasses.map((c) => {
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
                  ? `${statusBadge(myBk.status)} <button class="btn btn-danger btn-sm" onclick="MemberApp.cancelMyBooking('${myBk.id}')">Cancelar y liberar bono</button>`
                  : `<button class="btn ${isFull ? 'btn-outline' : 'btn-primary'} btn-sm" onclick="MemberApp.bookClass('${c.id}', '${state.classDate}')">
                      ${isFull ? '⏳ Apuntarme a espera' : `✓ Apuntarme (-1 Bono ${c.tier === 'premium' ? 'Premium' : 'Estándar'})`}
                    </button>`
                }
              </div>
            </div>`;
          }).join('') : `<div class="row-sub">${allowedClasses.length ? 'No hay clases compatibles con tus bonos en este día concreto. Prueba otro día en el calendario.' : 'No tienes bonos activos disponibles para reservar clases nuevas.'}</div>`}
        </div>
      </div>

      ${renderMemberCalendar(m.id)}

      <div class="card">
        <div class="card-header">
          <div class="card-title">🎟️ Mis Próximas Clases Reservadas (${upcoming.length})</div>
        </div>
        <div class="item-list">
          ${upcoming.slice(0, 30).map((b) => {
            const c = getClass(b.classId);
            if (!c) return '';
            const bonoLabel = (b.bonoType || c.tier) === 'premium' ? 'Premium' : 'Estándar';
            return `<div class="list-row">
              <div>
                <div class="row-title">${esc(c.name)} ${statusBadge(b.status)} ${tierBadge(c.tier)}</div>
                <div class="row-sub">📆 ${DB.formatDateES(b.date)} · ⏰ ${esc(c.time)} · 📍 ${esc(c.room)}</div>
              </div>
              <button class="btn btn-danger btn-sm" onclick="MemberApp.cancelMyBooking('${b.id}')">
                ${b.status === 'confirmed' ? `Cancelar (+1 Bono ${bonoLabel})` : 'Quitar de espera'}
              </button>
            </div>`;
          }).join('') || '<div class="row-sub">No tienes clases reservadas todavía.</div>'}
        </div>
      </div>
    `;
  }

  function renderDiet(m) {
    const diets = db.diets.filter((d) => d.memberId === m.id);
    if (!diets.length) {
      return '<div class="card row-sub">Tu entrenador aún no ha subido tu plan nutricional.</div>';
    }
    return diets.map((d) => `
      <div class="card">
        <div class="print-brand-header">
          <img src="logo.png" alt="VK Training" style="width:52px; height:52px; border-radius:50%; object-fit:cover;" />
          <div>
            <div style="font-size:18px; font-weight:800;">${esc(db.meta.gymName || 'VK Training')}</div>
            <div style="font-size:12px; color:#475569;">Entrenamiento y Nutrición · Socio: ${esc(m.name)}</div>
          </div>
        </div>
        <div class="card-header">
          <div>
            <div class="card-title">🥗 ${esc(d.name)} ${d.active ? '<span class="badge badge-green">Activa</span>' : ''}</div>
            <div class="row-sub">🎯 ${esc(d.goal || 'Plan personalizado')} · Actualizada: ${DB.formatDateES(d.updatedAt)}</div>
          </div>
          <button class="btn btn-primary btn-sm no-print" onclick="window.print()">🖨️ Imprimir / PDF</button>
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
    `).join('');
  }

  function renderAppointments(m) {
    const list = db.appointments.filter((a) => a.memberId === m.id).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    return `
      <div class="card">
        <div class="card-header">
          <div class="card-title">📅 Mis Citas con el Entrenador (${list.length})</div>
          <button class="btn btn-primary btn-sm" onclick="MemberApp.openRequestApt()">+ Solicitar Cita</button>
        </div>
        <div class="item-list">
          ${list.map((a) => `<div class="list-row">
            <div>
              <div class="row-title">${esc(a.title)} ${statusBadge(a.status)}</div>
              <div class="row-sub">🏷 ${esc(a.type)} · 📆 ${DB.formatDateES(a.date)} a las ${esc(a.time)} (${a.durationMin} min)</div>
              ${a.notes ? `<div class="row-sub">📝 ${esc(a.notes)}</div>` : ''}
            </div>
            ${a.status !== 'cancelled' && a.status !== 'completed' ? `<button class="btn btn-danger btn-sm" onclick="MemberApp.cancelMyApt('${a.id}')">Cancelar</button>` : ''}
          </div>`).join('') || '<div class="row-sub">No tienes citas registradas.</div>'}
        </div>
      </div>
    `;
  }

  function renderProgressChartSVG(logs) {
    if (!logs || logs.length < 2) return '<div class="row-sub">Añade al menos 2 registros de peso para ver la gráfica.</div>';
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

  function renderProgress(m) {
    const logs = db.progressLogs.filter((p) => p.memberId === m.id).sort((a, b) => b.date.localeCompare(a.date));
    const rut = db.routines.find((r) => r.memberId === m.id);
    return `
      <div class="card">
        <div class="card-header">
          <div class="card-title">📈 Mi Evolución Corporal</div>
          <button class="btn btn-primary btn-sm" onclick="MemberApp.openMyProgressModal()">+ Registrar Peso Hoy</button>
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
        ` : '<div class="row-sub">Tu entrenador aún no ha subido tu rutina.</div>'}
      </div>
    `;
  }

  // ==================== MEMBER ACTIONS (SIN WHATSAPP DE ENTRENADOR) ====================
  function bookClass(classId, date) {
    const m = getCurrentMember();
    if (!m) return;
    const res = DB.bookClassForMember(db, { classId, memberId: m.id, date, byTrainer: false });
    if (!res.ok) return alert(res.error);
    persist();
    if (res.status === 'waitlist') {
      showToast('⏳ Clase llena: añadido a lista de espera (no gasta bono)');
    } else {
      showToast(`✓ ¡Plaza reservada! (-1 Bono ${res.tier === 'premium' ? 'Premium' : 'Estándar'})`);
    }
    renderApp();
  }

  function cancelMyBooking(bookingId) {
    const res = DB.cancelBookingWithBono(db, bookingId, { grantBono: true, byMember: true });
    if (!res.ok) return;
    persist();
    if (res.bonoAwarded) {
      const label = res.tier === 'premium' ? 'Premium' : 'Estándar';
      showToast(`✓ Clase cancelada · ¡Se ha liberado +1 Bono ${label}! (Tienes ${res.newBalance})`);
    } else {
      showToast('Reserva eliminada de la lista de espera');
    }
    renderApp();
  }

  function openRequestApt() {
    $('req-apt-title').value = '';
    $('req-apt-date').value = DB.toISODate(new Date());
    $('req-apt-time').value = '18:00';
    $('req-apt-notes').value = '';
    openModal('modal-req-apt');
  }

  function saveRequestApt() {
    const m = getCurrentMember();
    if (!m) return;
    const date = $('req-apt-date').value;
    const time = $('req-apt-time').value;
    if (!date || !time) return alert('Indica fecha y hora.');
    const type = $('req-apt-type').value;
    const title = $('req-apt-title').value.trim() || type;
    db.appointments.push({
      id: DB.uid('apt'),
      memberId: m.id,
      type,
      title,
      date,
      time,
      durationMin: 45,
      status: 'pending',
      notes: $('req-apt-notes').value.trim(),
      notifiedAt: ''
    });
    db.notifications.unshift({
      id: DB.uid('not'),
      memberId: m.id,
      channel: 'portal',
      category: 'Solicitud Cita',
      summary: `${m.name} solicitó cita (${title}) para ${DB.formatDateES(date)} a las ${time}`,
      sentAt: new Date().toISOString()
    });
    persist();
    closeModal('modal-req-apt');
    showToast('✓ Solicitud de cita enviada al entrenador');
    renderApp();
  }

  function cancelMyApt(aptId) {
    const a = db.appointments.find((x) => x.id === aptId);
    if (!a) return;
    a.status = 'cancelled';
    persist();
    showToast('Cita cancelada');
    renderApp();
  }

  function openMyProgressModal() {
    $('my-prog-date').value = DB.toISODate(new Date());
    $('my-prog-weight').value = '';
    $('my-prog-fat').value = '';
    $('my-prog-waist').value = '';
    $('my-prog-notes').value = '';
    openModal('modal-my-progress');
  }

  function saveMyProgress() {
    const m = getCurrentMember();
    if (!m) return;
    const date = $('my-prog-date').value;
    const weightKg = Number($('my-prog-weight').value);
    if (!date || !weightKg) return alert('Introduce fecha y peso.');
    db.progressLogs.push({
      id: DB.uid('prog'),
      memberId: m.id,
      date,
      weightKg,
      bodyFatPct: Number($('my-prog-fat').value) || null,
      waistCm: Number($('my-prog-waist').value) || null,
      notes: $('my-prog-notes').value.trim()
    });
    persist();
    closeModal('modal-my-progress');
    showToast('✓ Peso registrado');
    renderApp();
  }

  function shiftCalMonth(delta) {
    if (delta === 0) {
      const now = new Date();
      state.calYear = now.getFullYear();
      state.calMonth = now.getMonth();
    } else {
      const d = new Date(state.calYear, state.calMonth + delta, 1);
      state.calYear = d.getFullYear();
      state.calMonth = d.getMonth();
    }
    renderApp();
  }

  // ==================== EVENTS ====================
  function bindEvents() {
    $('tab-btn-login').addEventListener('click', () => showAuthTab('login'));
    $('tab-btn-register').addEventListener('click', () => showAuthTab('register'));

    $('form-login').addEventListener('submit', (e) => {
      e.preventDefault();
      db = DB.loadDB();
      const res = DB.loginMember(db, $('login-identifier').value, $('login-password').value);
      if (!res.ok) return alert(res.error);
      loginSuccess(res.member);
      showToast(`¡Bienvenido, ${res.member.name.split(' ')[0]}!`);
    });

    $('form-register').addEventListener('submit', (e) => {
      e.preventDefault();
      db = DB.loadDB();
      const res = DB.registerMember(db, {
        name: $('reg-name').value,
        email: $('reg-email').value,
        phone: $('reg-phone').value,
        password: $('reg-password').value,
        goal: $('reg-goal').value,
        notes: $('reg-notes').value
      });
      if (!res.ok) return alert(res.error);
      persist();
      loginSuccess(res.member);
      showToast('✓ Cuenta creada. ¡Bienvenido a VK Training!');
    });

    $('btn-logout-side').addEventListener('click', logout);
    $('btn-logout-top').addEventListener('click', logout);

    $('btn-toggle-theme').addEventListener('click', () => {
      document.body.classList.toggle('dark');
      $('btn-toggle-theme').textContent = document.body.classList.contains('dark') ? '☀️' : '🌙';
    });

    document.body.addEventListener('click', (e) => {
      const navBtn = e.target.closest('[data-tab]');
      if (navBtn) switchTab(navBtn.getAttribute('data-tab'));
    });

    $('btn-save-req-apt').addEventListener('click', saveRequestApt);
    $('btn-save-my-progress').addEventListener('click', saveMyProgress);
  }

  window.MemberApp = {
    switchTab,
    openModal,
    closeModal,
    quickLogin,
    bookClass,
    cancelMyBooking,
    setClassDate: (v) => { state.classDate = v || DB.toISODate(new Date()); renderApp(); },
    shiftClassDate: (d) => { state.classDate = DB.addDays(state.classDate, d); renderApp(); },
    shiftCalMonth,
    openRequestApt,
    cancelMyApt,
    openMyProgressModal
  };

  bindEvents();
  renderApp();
})();
