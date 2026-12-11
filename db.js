/**
 * VK Training DB - Base de datos relacional local compartida por entrenador.html y socio.html
 * Lista para migrar en Fase 2 a backend Node.js / PostgreSQL / SQLite.
 */
(function (global) {
  const STORAGE_KEY = 'vk_training_db_v1';

  const DAY_NAMES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const DAY_NAMES_FULL = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

  function uid(prefix) {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function toISODate(d) {
    const dt = (d instanceof Date) ? d : new Date(d);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function addDays(dateStr, days) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + days);
    return toISODate(dt);
  }

  function addMonths(dateStr, months) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setMonth(dt.getMonth() + months);
    return toISODate(dt);
  }

  function getWeekday(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d).getDay();
  }

  function formatDateES(dateStr) {
    if (!dateStr) return '—';
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return `${DAY_NAMES[dt.getDay()]} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
  }

  function createEmptySchema() {
    return {
      meta: {
        version: 2,
        gymName: 'VK Training',
        trainerName: 'Entrenador Principal',
        trainerPhone: '+34600111222',
        trainerEmail: 'coach@vktraining.es',
        trainerPin: '1234',
        updatedAt: new Date().toISOString()
      },
      members: [],
      appointments: [],
      diets: [],
      routines: [],
      progressLogs: [],
      classes: [],
      classEnrollments: [],
      classBookings: [],
      notifications: []
    };
  }

  function createDemoData() {
    const today = toISODate(new Date());
    const tomorrow = addDays(today, 1);
    const in3Days = addDays(today, 3);
    const yesterday = addDays(today, -1);
    const weekAgo = addDays(today, -7);
    const twoWeeksAgo = addDays(today, -14);

    const db = createEmptySchema();

    // Socios demo con sus bonos por tipo de clase (Estándar y Premium) y credenciales de acceso
    const m1 = {
      id: 'mem_carlos',
      name: 'Carlos Ruiz Mendoza',
      phone: '34612345678',
      email: 'carlos.ruiz@correo.es',
      password: '1234',
      goal: 'Pérdida de grasa y tonificación',
      bonusEstandar: 6,
      bonusPremium: 3,
      bonusHistory: [
        { id: 'bono_c1', tier: 'estandar', delta: 6, reason: 'Pack 6 clases Estándar asignado', date: yesterday + 'T10:00:00Z' },
        { id: 'bono_c2', tier: 'premium', delta: 3, reason: 'Bono 3 clases Premium asignado', date: yesterday + 'T10:05:00Z' }
      ],
      status: 'active',
      joinedAt: addDays(today, -60),
      notes: 'Ligera molestia en rodilla derecha al hacer sentadilla profunda.',
      birthYear: 1992,
      heightCm: 178
    };
    const m2 = {
      id: 'mem_lucia',
      name: 'Lucía Fernández Gómez',
      phone: '34623456789',
      email: 'lucia.fg@correo.es',
      password: '1234',
      goal: 'Ganancia muscular y rendimiento',
      bonusEstandar: 2,
      bonusPremium: 5,
      bonusHistory: [
        { id: 'bono_l1', tier: 'premium', delta: 5, reason: 'Bono 5 clases Premium asignado', date: yesterday + 'T11:00:00Z' }
      ],
      status: 'active',
      joinedAt: addDays(today, -45),
      notes: 'Intolerancia leve a la lactosa. Prefiere entrenar por la tarde.',
      birthYear: 1996,
      heightCm: 165
    };
    const m3 = {
      id: 'mem_javier',
      name: 'Javier Navarro Soler',
      phone: '34634567890',
      email: 'javi.navarro@correo.es',
      password: '1234',
      goal: 'Preparación física y resistencia',
      bonusEstandar: 4,
      bonusPremium: 0,
      bonusHistory: [
        { id: 'bono_j1', tier: 'estandar', delta: 4, reason: 'Pack 4 clases Estándar asignado', date: yesterday + 'T12:00:00Z' }
      ],
      status: 'active',
      joinedAt: addDays(today, -15),
      notes: 'Sin lesiones. Disponible mañanas y tardes.',
      birthYear: 1988,
      heightCm: 182
    };
    const m4 = {
      id: 'mem_elena',
      name: 'Elena Morales Torres',
      phone: '34645678901',
      email: 'elena.mt@correo.es',
      password: '1234',
      goal: 'Movilidad, espalda sana y boxeo',
      bonusEstandar: 0,
      bonusPremium: 2,
      bonusHistory: [
        { id: 'bono_e1', tier: 'premium', delta: 2, reason: 'Bono 2 clases Premium asignado', date: yesterday + 'T13:00:00Z' }
      ],
      status: 'active',
      joinedAt: addDays(today, -120),
      notes: 'Solo entrena sesiones Premium por las tardes.',
      birthYear: 1985,
      heightCm: 169
    };
    db.members = [m1, m2, m3, m4];

    // Citas demo
    db.appointments = [
      {
        id: 'apt_1',
        memberId: m1.id,
        title: 'Revisión antropométrica y ajuste dieta',
        type: 'Revisión Nutrición',
        date: today,
        time: '10:30',
        durationMin: 45,
        status: 'confirmed',
        notes: 'Traer registro de pasos de la última semana.',
        notifiedAt: yesterday + 'T18:00:00Z'
      },
      {
        id: 'apt_2',
        memberId: m2.id,
        title: 'Sesión técnica fuerza tren inferior',
        type: 'Entreno Personal 1-a-1',
        date: today,
        time: '18:00',
        durationMin: 60,
        status: 'confirmed',
        notes: 'Revisar técnica de peso muerto rumano.',
        notifiedAt: yesterday + 'T19:15:00Z'
      },
      {
        id: 'apt_3',
        memberId: m3.id,
        title: 'Valoración inicial y objetivos trimestre',
        type: 'Valoración Inicial',
        date: tomorrow,
        time: '11:00',
        durationMin: 50,
        status: 'pending',
        notes: 'Medición de pliegues y test de movilidad.',
        notifiedAt: ''
      },
      {
        id: 'apt_4',
        memberId: m1.id,
        title: 'Control quincenal progreso',
        type: 'Seguimiento',
        date: in3Days,
        time: '17:00',
        durationMin: 30,
        status: 'pending',
        notes: '',
        notifiedAt: ''
      }
    ];

    // Dietas demo
    db.diets = [
      {
        id: 'diet_1',
        memberId: m1.id,
        name: 'Plan Definición Limpia 2.100 kcal',
        goal: 'Déficit calórico progresivo',
        calories: 2100,
        proteinG: 165,
        carbsG: 205,
        fatG: 65,
        waterL: 3.0,
        active: true,
        updatedAt: today,
        notes: 'Priorizar proteína en cada ingesta. Cocinar a la plancha o al horno.',
        meals: [
          { name: 'Desayuno (08:00)', items: '60g copos de avena + 250ml bebida vegetal o leche + 1 cazo proteína whey (30g) + 100g frutos rojos' },
          { name: 'Media Mañana (11:30)', items: '2 tostadas integrales + 120g pechuga de pavo + 1 manzana' },
          { name: 'Comida (14:30)', items: '180g pechuga de pollo + 80g arroz basmati (en seco) + ensalada variada con 1 cda AOVE' },
          { name: 'Merienda / Pre-entreno (17:30)', items: '1 yogur proteico natural + 1 plátano + 15g nueces' },
          { name: 'Cena (21:00)', items: '200g merluza o salmón + 250g verduras asadas + 150g patata cocida' }
        ]
      },
      {
        id: 'diet_2',
        memberId: m2.id,
        name: 'Plan Hipertrofia Sin Lactosa 2.350 kcal',
        goal: 'Superávit ligero / Masa muscular',
        calories: 2350,
        proteinG: 145,
        carbsG: 280,
        fatG: 70,
        waterL: 2.8,
        active: true,
        updatedAt: yesterday,
        notes: 'Productos sin lactosa. Tomar 5g creatina monohidrato al día.',
        meals: [
          { name: 'Desayuno', items: 'Tortilla de 2 huevos + 3 claras + 2 rebanadas pan masa madre + 1/2 aguacate + kiwi' },
          { name: 'Media Mañana', items: 'Yogur de soja alto en proteína + 40g granola sin azúcar + 15g almendras' },
          { name: 'Comida', items: '180g ternera magra + 100g pasta integral + salsa tomate casera + brócoli' },
          { name: 'Merienda Post-entreno', items: 'Batido aislado proteína (sin lactosa) + 1 plátano maduro + 2 tortitas de arroz' },
          { name: 'Cena', items: '180g salmón o pollo + 200g boniato asado + ensalada verde con AOVE' }
        ]
      }
    ];

    // Rutinas demo
    db.routines = [
      {
        id: 'rut_1',
        memberId: m1.id,
        name: 'Torso / Pierna 4 días (Enfoque Recomposición)',
        daysPerWeek: 4,
        updatedAt: today,
        blocks: [
          { day: 'Día 1 - Torso Fuerza', exercises: 'Press banca 4x8 · Remo con barra 4x10 · Press militar mancuernas 3x10 · Jalón al pecho 3x12 · Plancha 3x45s' },
          { day: 'Día 2 - Pierna (Rodilla segura)', exercises: 'Peso muerto rumano 4x8 · Prensa inclinada 4x12 · Hip Thrust 4x10 · Curl femoral 3x12 · Gemelos 4x15' },
          { day: 'Día 3 - Torso Hipertrofia', exercises: 'Press inclinado mancuernas 4x10 · Remo en polea 4x12 · Elevaciones laterales 4x15 · Bíceps + Tríceps 3x12' },
          { day: 'Día 4 - Pierna + Core', exercises: 'Zancadas atrás 3x10/lado · Sentadilla caja controlada 3x10 · Extensión cuádriceps 3x15 · Rueda abdominal 3x12' }
        ]
      }
    ];

    // Progreso demo
    db.progressLogs = [
      { id: 'prog_1', memberId: m1.id, date: twoWeeksAgo, weightKg: 84.6, bodyFatPct: 21.4, waistCm: 91, notes: 'Inicio bloque 2' },
      { id: 'prog_2', memberId: m1.id, date: weekAgo, weightKg: 83.8, bodyFatPct: 20.8, waistCm: 89.5, notes: 'Buena adherencia' },
      { id: 'prog_3', memberId: m1.id, date: today, weightKg: 83.1, bodyFatPct: 20.1, waistCm: 88.5, notes: 'Bajando cintura y manteniendo fuerza' },
      { id: 'prog_4', memberId: m2.id, date: weekAgo, weightKg: 60.2, bodyFatPct: 22.0, waistCm: 68, notes: 'Subida limpia' },
      { id: 'prog_5', memberId: m2.id, date: today, weightKg: 60.7, bodyFatPct: 21.8, waistCm: 68, notes: '+2.5kg en hip thrust' }
    ];

    // Clases dirigidas: el tipo (estandar / premium) es de la clase
    const c1 = {
      id: 'cls_spinning',
      name: 'Spinning Power',
      instructor: 'Entrenador Principal',
      room: 'Sala Ciclo',
      daysOfWeek: [1, 3, 5],
      time: '19:00',
      durationMin: 45,
      capacity: 18,
      level: 'Todos los niveles',
      tier: 'estandar',
      color: '#06b6d4',
      active: true
    };
    const c2 = {
      id: 'cls_crosstrain',
      name: 'Functional & HIIT',
      instructor: 'Entrenador Principal',
      room: 'Box Funcional',
      daysOfWeek: [2, 4],
      time: '18:30',
      durationMin: 50,
      capacity: 14,
      level: 'Intermedio',
      tier: 'premium',
      color: '#6366f1',
      active: true
    };
    const c3 = {
      id: 'cls_pilates',
      name: 'Pilates & Core',
      instructor: 'Laura Coach',
      room: 'Sala Zen',
      daysOfWeek: [1, 3],
      time: '10:00',
      durationMin: 50,
      capacity: 12,
      level: 'Suave / Espalda',
      tier: 'estandar',
      color: '#f59e0b',
      active: true
    };
    const c4 = {
      id: 'cls_boxeo',
      name: 'Fit Boxing',
      instructor: 'Marcos Coach',
      room: 'Zona Saco',
      daysOfWeek: [2, 4, 6],
      time: '20:00',
      durationMin: 55,
      capacity: 16,
      level: 'Intenso',
      tier: 'premium',
      color: '#ef4444',
      active: true
    };
    db.classes = [c1, c2, c3, c4];

    // Inscripciones demo recurrentes
    enrollMemberInClassesInternal(db, { memberId: m1.id, classIds: [c1.id], startDate: today, months: 3, fullPolicy: 'waitlist' });
    enrollMemberInClassesInternal(db, { memberId: m2.id, classIds: [c2.id], startDate: today, months: 12, fullPolicy: 'waitlist' });
    enrollMemberInClassesInternal(db, { memberId: m3.id, classIds: [c1.id, c3.id], startDate: today, months: 1, fullPolicy: 'waitlist' });

    db.notifications = [
      {
        id: 'not_1',
        memberId: m1.id,
        channel: 'whatsapp',
        category: 'Dieta',
        summary: 'Plan Definición Limpia 2.100 kcal enviado por WhatsApp',
        sentAt: new Date().toISOString()
      },
      {
        id: 'not_2',
        memberId: m2.id,
        channel: 'email',
        category: 'Cita',
        summary: 'Confirmación cita Sesión técnica fuerza enviada por correo',
        sentAt: new Date(Date.now() - 86400000).toISOString()
      }
    ];

    return db;
  }

  function generateClassOccurrences(cls, startDate, months) {
    const endDate = addMonths(startDate, months);
    const allowedDays = new Set((cls.daysOfWeek || []).map(Number));
    const dates = [];
    if (allowedDays.size === 0) return dates;

    let cur = startDate;
    for (let i = 0; i < 400; i++) {
      if (cur > endDate) break;
      if (allowedDays.has(getWeekday(cur))) {
        dates.push(cur);
      }
      cur = addDays(cur, 1);
    }
    return dates;
  }

  function enrollMemberInClassesInternal(db, opts) {
    const {
      memberId,
      classIds,
      startDate,
      months,
      fullPolicy = 'waitlist'
    } = opts;

    const endDate = addMonths(startDate, months);
    const enrollmentId = uid('enr');
    let createdCount = 0;
    let waitlistCount = 0;
    let skippedDuplicate = 0;
    let skippedFull = 0;

    const existingSet = new Set(
      db.classBookings
        .filter((b) => b.status !== 'cancelled')
        .map((b) => `${b.classId}|${b.date}|${b.memberId}`)
    );

    const occupancyMap = {};
    db.classBookings.forEach((b) => {
      if (b.status === 'confirmed') {
        const key = `${b.classId}|${b.date}`;
        occupancyMap[key] = (occupancyMap[key] || 0) + 1;
      }
    });

    classIds.forEach((classId) => {
      const cls = db.classes.find((c) => c.id === classId);
      if (!cls) return;
      const dates = generateClassOccurrences(cls, startDate, months);
      const bonoType = cls.tier === 'premium' ? 'premium' : 'estandar';

      dates.forEach((date) => {
        const dupKey = `${classId}|${date}|${memberId}`;
        if (existingSet.has(dupKey)) {
          skippedDuplicate++;
          return;
        }

        const occKey = `${classId}|${date}`;
        const currentOcc = occupancyMap[occKey] || 0;
        const isFull = currentOcc >= Number(cls.capacity || 15);

        let status = 'confirmed';
        if (isFull) {
          if (fullPolicy === 'skip') {
            skippedFull++;
            return;
          } else if (fullPolicy === 'waitlist') {
            status = 'waitlist';
            waitlistCount++;
          } else {
            status = 'confirmed';
          }
        }

        db.classBookings.push({
          id: uid('bk'),
          enrollmentId,
          classId,
          memberId,
          date,
          status,
          bonoType,
          createdAt: new Date().toISOString()
        });

        existingSet.add(dupKey);
        if (status === 'confirmed') {
          occupancyMap[occKey] = currentOcc + 1;
          createdCount++;
        }
      });
    });

    db.classEnrollments.push({
      id: enrollmentId,
      memberId,
      classIds: [...classIds],
      startDate,
      endDate,
      months: Number(months),
      fullPolicy,
      createdCount,
      waitlistCount,
      createdAt: new Date().toISOString()
    });

    return {
      enrollmentId,
      endDate,
      createdCount,
      waitlistCount,
      skippedDuplicate,
      skippedFull
    };
  }

  function getMemberBonoCount(member, tier) {
    if (!member) return 0;
    return tier === 'premium'
      ? Math.max(0, Number(member.bonusPremium || 0))
      : Math.max(0, Number(member.bonusEstandar || 0));
  }

  function canMemberAccessClass(member, cls) {
    if (!member || !cls) return false;
    const tier = cls.tier === 'premium' ? 'premium' : 'estandar';
    return getMemberBonoCount(member, tier) > 0;
  }

  function adjustMemberBono(member, tier, delta, reason) {
    if (!member) return 0;
    const t = tier === 'premium' ? 'premium' : 'estandar';
    const field = t === 'premium' ? 'bonusPremium' : 'bonusEstandar';
    const next = Math.max(0, Number(member[field] || 0) + Number(delta));
    member[field] = next;
    member.bonusHistory = member.bonusHistory || [];
    member.bonusHistory.unshift({
      id: uid('bono'),
      tier: t,
      delta: Number(delta),
      reason: reason || (delta >= 0 ? `Bono ${t} añadido` : `Bono ${t} consumido`),
      date: new Date().toISOString()
    });
    return next;
  }

  function bookClassForMember(db, opts) {
    const { classId, memberId, date, byTrainer = false } = opts;
    const member = db.members.find((m) => m.id === memberId);
    const cls = db.classes.find((c) => c.id === classId);
    if (!member || !cls) return { ok: false, error: 'Socio o clase no encontrados' };

    const tier = cls.tier === 'premium' ? 'premium' : 'estandar';

    const dup = db.classBookings.find(
      (b) => b.classId === classId && b.date === date && b.memberId === memberId && b.status !== 'cancelled'
    );
    if (dup) return { ok: false, error: 'Ya tienes reserva en esta sesión' };

    const confirmedCount = db.classBookings.filter(
      (b) => b.classId === classId && b.date === date && b.status === 'confirmed'
    ).length;
    const status = confirmedCount >= Number(cls.capacity || 15) ? 'waitlist' : 'confirmed';

    if (!byTrainer) {
      const avail = getMemberBonoCount(member, tier);
      if (avail <= 0) {
        return {
          ok: false,
          error: `No te quedan bonos ${tier === 'premium' ? 'Premium' : 'Estándar'}. Cancela otra clase o pide bonos a tu entrenador.`
        };
      }
      if (status === 'confirmed') {
        adjustMemberBono(member, tier, -1, `Reserva ${cls.name} (${formatDateES(date)})`);
      }
    }

    const booking = {
      id: uid('bk'),
      enrollmentId: null,
      classId,
      memberId,
      date,
      status,
      bonoType: tier,
      usedBono: !byTrainer && status === 'confirmed',
      createdAt: new Date().toISOString()
    };
    db.classBookings.push(booking);

    if (!byTrainer) {
      db.notifications.unshift({
        id: uid('not'),
        memberId: member.id,
        channel: 'portal',
        category: 'Reserva Socio',
        summary: `${member.name} reservó ${cls.name} (${formatDateES(date)})`,
        sentAt: new Date().toISOString()
      });
    }

    return { ok: true, booking, status, tier };
  }

  function cancelBookingWithBono(db, bookingId, opts = {}) {
    const { grantBono = true, byMember = false } = opts;
    const b = db.classBookings.find((x) => x.id === bookingId);
    if (!b || b.status === 'cancelled') return { ok: false, bonoAwarded: false };

    const prevStatus = b.status;
    b.status = 'cancelled';
    b.cancelledAt = new Date().toISOString();

    const member = db.members.find((m) => m.id === b.memberId);
    const cls = db.classes.find((c) => c.id === b.classId);
    const tier = b.bonoType || (cls && cls.tier === 'premium' ? 'premium' : 'estandar');

    let bonoAwarded = false;
    let newBalance = member ? getMemberBonoCount(member, tier) : 0;
    if (grantBono && prevStatus === 'confirmed' && member) {
      newBalance = adjustMemberBono(
        member,
        tier,
        1,
        `Bono liberado por cancelar ${cls ? cls.name : 'clase'} (${formatDateES(b.date)})`
      );
      bonoAwarded = true;
    }

    if (byMember && member) {
      db.notifications.unshift({
        id: uid('not'),
        memberId: member.id,
        channel: 'portal',
        category: 'Cancelación Socio',
        summary: `${member.name} canceló ${cls ? cls.name : 'clase'} (${formatDateES(b.date)})${bonoAwarded ? ` · +1 bono ${tier} liberado` : ''}`,
        sentAt: new Date().toISOString()
      });
    }

    return {
      ok: true,
      bonoAwarded,
      tier,
      newBalance
    };
  }

  function registerMember(db, opts) {
    const name = String(opts.name || '').trim();
    const email = String(opts.email || '').trim().toLowerCase();
    const phone = String(opts.phone || '').trim().replace(/\s+/g, '');
    const password = String(opts.password || '').trim();
    if (!name || (!email && !phone) || !password) {
      return { ok: false, error: 'Nombre, correo o teléfono, y contraseña son obligatorios.' };
    }
    const exists = db.members.find((m) => {
      const mEmail = String(m.email || '').trim().toLowerCase();
      const mPhone = String(m.phone || '').replace(/\D/g, '');
      const inPhone = phone.replace(/\D/g, '');
      return (email && mEmail === email) || (inPhone && mPhone === inPhone);
    });
    if (exists) {
      return { ok: false, error: 'Ya existe un socio registrado con ese correo o teléfono.' };
    }

    const member = {
      id: uid('mem'),
      name,
      email,
      phone,
      password,
      goal: String(opts.goal || '').trim() || 'Entrenamiento general',
      notes: String(opts.notes || '').trim(),
      bonusEstandar: 0,
      bonusPremium: 0,
      bonusHistory: [],
      status: 'active',
      joinedAt: toISODate(new Date()),
      birthYear: null,
      heightCm: null
    };
    db.members.push(member);
    db.notifications.unshift({
      id: uid('not'),
      memberId: member.id,
      channel: 'portal',
      category: 'Nuevo Registro',
      summary: `${member.name} se ha registrado desde el Portal del Socio`,
      sentAt: new Date().toISOString()
    });
    return { ok: true, member };
  }

  function loginMember(db, identifier, password) {
    const idRaw = String(identifier || '').trim().toLowerCase();
    const idDigits = idRaw.replace(/\D/g, '');
    const pass = String(password || '').trim();
    const found = db.members.find((m) => {
      const mEmail = String(m.email || '').trim().toLowerCase();
      const mPhone = String(m.phone || '').replace(/\D/g, '');
      return (idRaw && mEmail === idRaw) || (idDigits && mPhone === idDigits);
    });
    if (!found) return { ok: false, error: 'No existe ningún socio con ese correo o teléfono.' };
    if (String(found.password || '1234') !== pass) {
      return { ok: false, error: 'Contraseña incorrecta.' };
    }
    return { ok: true, member: found };
  }

  function normalizeDB(parsed) {
    if (!parsed.meta) parsed.meta = createEmptySchema().meta;
    if (!parsed.meta.gymName || parsed.meta.gymName === 'GymPro Studio') {
      parsed.meta.gymName = 'VK Training';
      if (parsed.meta.trainerEmail === 'coach@gympro.es') {
        parsed.meta.trainerEmail = 'coach@vktraining.es';
      }
    }
    if (!parsed.meta.trainerPin) parsed.meta.trainerPin = '1234';

    (parsed.members || []).forEach((m) => {
      if (!m.password) m.password = '1234';
      if (typeof m.bonusEstandar !== 'number') {
        m.bonusEstandar = m.planType === 'estandar' ? Math.max(2, Number(m.bonusCredits || 0)) : (m.id === 'mem_carlos' ? 6 : 2);
      }
      if (typeof m.bonusPremium !== 'number') {
        m.bonusPremium = m.planType === 'premium' ? Math.max(2, Number(m.bonusCredits || 0)) : 0;
      }
      if (!Array.isArray(m.bonusHistory)) m.bonusHistory = [];
      delete m.planType;
      delete m.bonusCredits;
    });

    (parsed.classes || []).forEach((c) => {
      if (!c.tier) c.tier = (c.id === 'cls_crosstrain' || c.id === 'cls_boxeo') ? 'premium' : 'estandar';
    });

    (parsed.classBookings || []).forEach((b) => {
      if (!b.bonoType) {
        const cls = (parsed.classes || []).find((c) => c.id === b.classId);
        b.bonoType = (cls && cls.tier === 'premium') ? 'premium' : 'estandar';
      }
    });
    return parsed;
  }

  function loadDB() {
    try {
      const raw = global.localStorage
        ? (global.localStorage.getItem(STORAGE_KEY) || global.localStorage.getItem('gympro_db_v1'))
        : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.members) && Array.isArray(parsed.classes)) {
          return normalizeDB(parsed);
        }
      }
    } catch (e) {
      console.warn('Error leyendo localStorage, cargando demo:', e);
    }
    const demo = createDemoData();
    saveDB(demo);
    return demo;
  }

  function saveDB(db) {
    db.meta = db.meta || {};
    db.meta.updatedAt = new Date().toISOString();
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      }
    } catch (e) {
      console.warn('No se pudo guardar en localStorage:', e);
    }
    return db;
  }

  global.GymDB = {
    STORAGE_KEY,
    DAY_NAMES,
    DAY_NAMES_FULL,
    uid,
    toISODate,
    addDays,
    addMonths,
    getWeekday,
    formatDateES,
    createEmptySchema,
    createDemoData,
    generateClassOccurrences,
    enrollMemberInClasses: enrollMemberInClassesInternal,
    getMemberBonoCount,
    canMemberAccessClass,
    adjustMemberBono,
    bookClassForMember,
    cancelBookingWithBono,
    registerMember,
    loginMember,
    normalizeDB,
    loadDB,
    saveDB
  };
})(typeof window !== 'undefined' ? window : globalThis);
