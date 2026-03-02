/* Barber Prime — SPA estático (GitHub Pages) + LocalStorage
   - Seed inicial via JSON (assets/data) com fallback interno (pra file://)
   - Clientes e Agendamentos em LocalStorage
   - Wizard em etapas (1 página)
*/

(() => {
  "use strict";

  // =========================
  // Config / Keys
  // =========================
  const LS_KEYS = {
    clients: "bp_clients_v1",
    appointments: "bp_appointments_v1",
    seeded: "bp_seeded_v1"
  };

  const SEED_PATHS = {
    branches: "./assets/data/branches.json",
    barbers: "./assets/data/barbers.json",
    services: "./assets/data/services.json"
  };

  // ✅ Fallback seed (caso fetch falhe em file:// ou algum bloqueio)
  const FALLBACK_SEED = {
    branches: [
      { id: "asa-sul", name: "Asa Sul" },
      { id: "asa-norte", name: "Asa Norte" },
      { id: "lago-sul", name: "Lago Sul" }
    ],
    barbers: [
      { id: "as1", branchId: "asa-sul", name: "Gabriel Monteiro", specialty: "Degradê e navalha" },
      { id: "as2", branchId: "asa-sul", name: "Lucas Almeida", specialty: "Corte social clássico" },
      { id: "as3", branchId: "asa-sul", name: "Rafael Duarte", specialty: "Barba desenhada" },
      { id: "as4", branchId: "asa-sul", name: "Matheus Rocha", specialty: "Acabamento e pezinho" },
      { id: "as5", branchId: "asa-sul", name: "Bruno Carvalho", specialty: "Hidratação e finalização" },

      { id: "an1", branchId: "asa-norte", name: "Henrique Ferreira", specialty: "Fade e tesoura" },
      { id: "an2", branchId: "asa-norte", name: "Pedro Nogueira", specialty: "Corte + barba" },
      { id: "an3", branchId: "asa-norte", name: "Diego Martins", specialty: "Barba completa" },
      { id: "an4", branchId: "asa-norte", name: "João Vitor Lima", specialty: "Sobrancelha na navalha" },
      { id: "an5", branchId: "asa-norte", name: "Thiago Ribeiro", specialty: "Pigmentação capilar" },

      { id: "ls1", branchId: "lago-sul", name: "Felipe Azevedo", specialty: "Progressiva masculina" },
      { id: "ls2", branchId: "lago-sul", name: "André Silveira", specialty: "Selagem e tratamento" },
      { id: "ls3", branchId: "lago-sul", name: "Caio Menezes", specialty: "Camuflagem e barba" },
      { id: "ls4", branchId: "lago-sul", name: "Rodrigo Santos", specialty: "Corte social premium" },
      { id: "ls5", branchId: "lago-sul", name: "Victor Oliveira", specialty: "Relaxamento e acabamento" }
    ],
    services: [
      { id: "srv1",  name: "Corte social", price: 40 },
      { id: "srv2",  name: "Degradê (fade)", price: 50 },
      { id: "srv3",  name: "Corte + barba", price: 75 },
      { id: "srv4",  name: "Barba completa", price: 45 },
      { id: "srv5",  name: "Barba desenhada", price: 55 },
      { id: "srv6",  name: "Sobrancelha na navalha", price: 20 },
      { id: "srv7",  name: "Pigmentação capilar", price: 60 },
      { id: "srv8",  name: "Hidratação capilar", price: 35 },
      { id: "srv9",  name: "Limpeza de pele masculina", price: 70 },
      { id: "srv10", name: "Selagem", price: 90 },
      { id: "srv11", name: "Progressiva masculina", price: 120 },
      { id: "srv12", name: "Pezinho / acabamento", price: 15 },
      { id: "srv13", name: "Lavagem + finalização", price: 25 },
      { id: "srv14", name: "Relaxamento", price: 110 },
      { id: "srv15", name: "Camuflagem de barba/cabelo", price: 65 }
    ]
  };

  // Estado global (SPA)
  const state = {
    seed: {
      branches: [],
      barbers: [],
      services: []
    },
    route: "home",
    wizard: {
      step: 1,
      data: {
        branchId: "",
        barberId: "none",
        serviceIds: [],
        date: "",
        time: "",
        clientId: ""
      },
      resumeAfterRegister: false
    }
  };

  // =========================
  // Helpers
  // =========================
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const moneyBR = (value) =>
    (Number(value) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const uid = () => (crypto?.randomUUID?.() || `id_${Date.now()}_${Math.random().toString(16).slice(2)}`);

  const toast = (msg) => {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("is-show"), 2400);
  };

  const safeJSONParse = (str, fallback) => {
    try { return JSON.parse(str); } catch { return fallback; }
  };

  const storage = {
    get(key, fallback) {
      const raw = localStorage.getItem(key);
      if (raw === null || raw === undefined) return fallback;
      return safeJSONParse(raw, fallback);
    },
    set(key, value) {
      localStorage.setItem(key, JSON.stringify(value));
    },
    del(key) {
      localStorage.removeItem(key);
    }
  };

  const normalizePhone = (phone) => String(phone || "").trim();
  const isValidEmail = (email) => {
    if (!email) return true; // opcional
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email).trim());
  };

  const isPastDateTime = (yyyyMmDd, hhMm) => {
    if (!yyyyMmDd || !hhMm) return false;
    const [y, m, d] = yyyyMmDd.split("-").map(Number);
    const [hh, mm] = hhMm.split(":").map(Number);
    const dt = new Date(y, m - 1, d, hh, mm, 0, 0);
    return dt.getTime() < Date.now();
  };

  const weekdayLabel = (yyyyMmDd) => {
    if (!yyyyMmDd) return "";
    const [y, m, d] = yyyyMmDd.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    const days = ["Domingo","Segunda","Terça","Quarta","Quinta","Sexta","Sábado"];
    return days[dt.getDay()];
  };

  function escapeHTML(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  // =========================
  // Seed load
  // =========================
  async function loadSeed() {
    try {
      const [branchesRes, barbersRes, servicesRes] = await Promise.all([
        fetch(SEED_PATHS.branches),
        fetch(SEED_PATHS.barbers),
        fetch(SEED_PATHS.services)
      ]);

      if (!branchesRes.ok || !barbersRes.ok || !servicesRes.ok) {
        throw new Error("Fetch OK=false");
      }

      const [branches, barbers, services] = await Promise.all([
        branchesRes.json(),
        barbersRes.json(),
        servicesRes.json()
      ]);

      state.seed.branches = branches;
      state.seed.barbers = barbers;
      state.seed.services = services;
    } catch (err) {
      console.warn("Seed JSON falhou, usando fallback interno:", err);
      state.seed.branches = FALLBACK_SEED.branches;
      state.seed.barbers = FALLBACK_SEED.barbers;
      state.seed.services = FALLBACK_SEED.services;
      toast("Seed via JSON bloqueado — usando fallback local ✅");
    }
  }

  function ensureSeededStorage() {
    const seeded = localStorage.getItem(LS_KEYS.seeded);
    if (seeded) return;

    const existingClients = storage.get(LS_KEYS.clients, null);
    const existingApps = storage.get(LS_KEYS.appointments, null);

    if (!Array.isArray(existingClients)) storage.set(LS_KEYS.clients, []);
    if (!Array.isArray(existingApps)) storage.set(LS_KEYS.appointments, []);

    localStorage.setItem(LS_KEYS.seeded, "1");
  }

  // =========================
  // Data access
  // =========================
  function getClients() {
    return storage.get(LS_KEYS.clients, []);
  }
  function setClients(list) {
    storage.set(LS_KEYS.clients, list);
    updateStats();
  }
  function getAppointments() {
    return storage.get(LS_KEYS.appointments, []);
  }
  function setAppointments(list) {
    storage.set(LS_KEYS.appointments, list);
    updateStats();
  }

  function branchById(id) {
    return state.seed.branches.find(b => b.id === id) || null;
  }
  function barberById(id) {
    return state.seed.barbers.find(b => b.id === id) || null;
  }
  function serviceById(id) {
    return state.seed.services.find(s => s.id === id) || null;
  }
  function barbersByBranch(branchId) {
    return state.seed.barbers.filter(b => b.branchId === branchId);
  }
  function servicesTotal(serviceIds) {
    return serviceIds.reduce((acc, id) => acc + (serviceById(id)?.price || 0), 0);
  }

  // =========================
  // Routing / Screens
  // =========================
  function setRoute(route) {
    state.route = route || "home";

    $$(".screen").forEach(s => s.classList.remove("screen--active"));
    const screen = $(`[data-screen="${state.route}"]`);
    if (screen) screen.classList.add("screen--active");

    // nav highlight
    $$(".nav__link").forEach(a => a.classList.remove("is-active"));
    const active = $(`.nav__link[data-route="${state.route}"]`);
    if (active) active.classList.add("is-active");

    // Close mobile menu
    const menu = $("#navMenu");
    menu?.classList.remove("is-open");
    const toggle = $("[data-action='toggleNav']");
    toggle?.setAttribute("aria-expanded", "false");

    // ✅ fecha modal ao trocar de tela
    closeModal();

    // screen-specific refresh
    if (state.route === "agendar") {
      wizardRender();
    } else if (state.route === "cadastrar") {
      fillBranchesSelect($("#clientBranch"));
    } else if (state.route === "clientes") {
      fillBranchesSelect($("#clientsBranch"), true);
      renderClientsList();
    } else if (state.route === "agendamentos") {
      fillBranchesSelect($("#appsBranch"), true, true);
      renderAppointmentsList();
    } else if (state.route === "home") {
      updateStats();
    }
  }

  function readHashRoute() {
    const hash = (location.hash || "#home").replace("#", "").trim();
    const allowed = ["home","agendar","cadastrar","clientes","agendamentos"];
    return allowed.includes(hash) ? hash : "home";
  }

  // =========================
  // UI Fillers
  // =========================
  function fillBranchesSelect(selectEl, includePlaceholder = true, includeAllOption = false) {
    if (!selectEl) return;

    const current = selectEl.value;
    selectEl.innerHTML = "";

    if (includeAllOption) {
      const optAll = document.createElement("option");
      optAll.value = "";
      optAll.textContent = "Todas";
      selectEl.appendChild(optAll);
    } else if (includePlaceholder) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "Selecione...";
      selectEl.appendChild(opt);
    }

    state.seed.branches.forEach(b => {
      const opt = document.createElement("option");
      opt.value = b.id;
      opt.textContent = b.name;
      selectEl.appendChild(opt);
    });

    if ([...selectEl.options].some(o => o.value === current)) selectEl.value = current;
  }

  // =========================
  // HOME Stats
  // =========================
  function updateStats() {
    const clients = getClients();
    const apps = getAppointments();

    $("#statClients") && ($("#statClients").textContent = String(clients.length));
    $("#statAppointments") && ($("#statAppointments").textContent = String(apps.length));
    $("#statBranches") && ($("#statBranches").textContent = String(state.seed.branches.length));
  }

  // =========================
  // Wizard (Agendar)
  // =========================
  function wizardReset(keepBranch = false) {
    const prevBranch = state.wizard.data.branchId;
    state.wizard.step = 1;
    state.wizard.data = {
      branchId: keepBranch ? prevBranch : "",
      barberId: "none",
      serviceIds: [],
      date: "",
      time: "",
      clientId: ""
    };
    const res = $("#wizResult");
    if (res) res.hidden = true;
  }

  function wizardGo(step) {
    const s = Math.max(1, Math.min(5, Number(step) || 1));
    state.wizard.step = s;

    $$(".step").forEach(btn => btn.classList.toggle("step--active", Number(btn.dataset.step) === s));
    $$(".wstep").forEach(ws => ws.classList.toggle("wstep--active", Number(ws.dataset.wstep) === s));

    wizardRenderPartial();
  }

  function wizardRender() {
    fillBranchesSelect($("#wizBranch"));

    $("#wizBranch").value = state.wizard.data.branchId || "";
    renderBarbersForBranch();
    renderServicesList();
    renderTimeOptions();

    // min date = today
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    const minDate = `${yyyy}-${mm}-${dd}`;

    const dateInput = $("#wizDate");
    if (dateInput) {
      dateInput.min = minDate;
      dateInput.value = state.wizard.data.date || "";
    }

    const timeSel = $("#wizTime");
    if (timeSel) timeSel.value = state.wizard.data.time || "";

    renderClientsForBranch();

    wizardGo(state.wizard.step);
    updateServicesTotalUI();
    updateDateHint();
  }

  function wizardRenderPartial() {
    updateServicesTotalUI();
    updateDateHint();
  }

  function renderBarbersForBranch() {
    const sel = $("#wizBarber");
    const info = $("#barberInfo");
    const branchId = state.wizard.data.branchId;

    if (!sel) return;

    if (!branchId) {
      sel.innerHTML = `<option value="">Escolha a filial primeiro...</option>`;
      sel.disabled = true;
      if (info) info.textContent = "";
      return;
    }

    const barbers = barbersByBranch(branchId);
    sel.disabled = false;

    sel.innerHTML = "";
    const optNone = document.createElement("option");
    optNone.value = "none";
    optNone.textContent = "Sem preferência";
    sel.appendChild(optNone);

    barbers.forEach(b => {
      const opt = document.createElement("option");
      opt.value = b.id;
      opt.textContent = b.name;
      sel.appendChild(opt);
    });

    sel.value = state.wizard.data.barberId || "none";

    const chosen = sel.value === "none" ? null : barberById(sel.value);
    if (info) {
      info.textContent = chosen
        ? `Você selecionou: ${chosen.name} • Especialidade: ${chosen.specialty}`
        : "Você pode deixar sem preferência e a unidade definirá o barbeiro.";
    }
  }

  function renderServicesList() {
    const wrap = $("#wizServices");
    if (!wrap) return;

    wrap.innerHTML = "";
    state.seed.services.forEach(s => {
      const checked = state.wizard.data.serviceIds.includes(s.id);
      const item = document.createElement("label");
      item.className = "service";
      item.innerHTML = `
        <input class="service__check" type="checkbox" value="${s.id}" ${checked ? "checked" : ""} />
        <div class="service__meta">
          <div class="service__name">${escapeHTML(s.name)}</div>
          <div class="service__price">${moneyBR(s.price)}</div>
        </div>
      `;
      wrap.appendChild(item);
    });
  }

  function updateServicesTotalUI() {
    const total = servicesTotal(state.wizard.data.serviceIds);
    $("#wizTotal") && ($("#wizTotal").textContent = moneyBR(total));
    $("#wizCount") && ($("#wizCount").textContent = String(state.wizard.data.serviceIds.length));
  }

  function renderTimeOptions() {
    const sel = $("#wizTime");
    if (!sel) return;

    const times = buildTimes("09:00", "19:00", 30);
    sel.innerHTML = `<option value="">Selecione...</option>`;
    times.forEach(t => {
      const opt = document.createElement("option");
      opt.value = t;
      opt.textContent = t;
      sel.appendChild(opt);
    });
  }

  function buildTimes(startHHMM, endHHMM, intervalMinutes) {
    const [sh, sm] = startHHMM.split(":").map(Number);
    const [eh, em] = endHHMM.split(":").map(Number);
    const start = sh * 60 + sm;
    const end = eh * 60 + em;

    const out = [];
    for (let m = start; m <= end; m += intervalMinutes) {
      const hh = String(Math.floor(m / 60)).padStart(2, "0");
      const mm = String(m % 60).padStart(2, "0");
      out.push(`${hh}:${mm}`);
    }
    return out;
  }

  function renderClientsForBranch() {
    const sel = $("#wizClient");
    const box = $("#noClientsBox");
    const branchId = state.wizard.data.branchId;

    if (!sel) return;

    if (!branchId) {
      sel.innerHTML = `<option value="">Escolha a filial primeiro...</option>`;
      sel.disabled = true;
      if (box) box.hidden = true;
      return;
    }

    const clients = getClients().filter(c => c.branchId === branchId);

    sel.innerHTML = `<option value="">Selecione...</option>`;
    clients.forEach(c => {
      const opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = `${c.name} — ${c.phone}`;
      sel.appendChild(opt);
    });

    sel.disabled = false;

    if (clients.length === 0) {
      if (box) box.hidden = false;
      sel.disabled = true;
    } else {
      if (box) box.hidden = true;

      if (clients.some(c => c.id === state.wizard.data.clientId)) {
        sel.value = state.wizard.data.clientId;
      } else {
        sel.value = "";
      }
    }
  }

  function updateDateHint() {
    const hint = $("#dateHint");
    const d = state.wizard.data.date;
    const t = state.wizard.data.time;
    if (!hint) return;

    if (!d) {
      hint.textContent = "Selecione uma data futura para continuar.";
      return;
    }

    const day = weekdayLabel(d);
    hint.textContent = day ? `Dia da semana: ${day}` : "";

    if (d && t && isPastDateTime(d, t)) {
      hint.textContent = `⚠️ ${day} — Esse horário está no passado. Escolha outro.`;
    }
  }

  function wizardValidateStep(step) {
    const s = Number(step);

    if (s === 1) {
      if (!state.wizard.data.branchId) return (toast("Selecione uma filial."), false);
      return true;
    }

    if (s === 2) {
      if (!state.wizard.data.branchId) return (toast("Selecione uma filial antes do barbeiro."), false);
      if (!state.wizard.data.barberId) return (toast("Selecione barbeiro ou 'Sem preferência'."), false);
      return true;
    }

    if (s === 3) {
      if (!state.wizard.data.serviceIds.length) return (toast("Selecione pelo menos 1 serviço."), false);
      return true;
    }

    if (s === 4) {
      const { date, time } = state.wizard.data;
      if (!date || !time) return (toast("Selecione data e horário."), false);
      if (isPastDateTime(date, time)) return (toast("Não é permitido agendar no passado."), false);
      return true;
    }

    if (s === 5) {
      const branchId = state.wizard.data.branchId;
      const clients = getClients().filter(c => c.branchId === branchId);
      if (!clients.length) return (toast("Cadastre um cliente para finalizar."), false);
      if (!state.wizard.data.clientId) return (toast("Selecione um cliente."), false);
      return true;
    }

    return true;
  }

  function wizardNext() {
    const cur = state.wizard.step;
    if (!wizardValidateStep(cur)) return;
    if (cur < 5) wizardGo(cur + 1);
  }

  function wizardPrev() {
    const cur = state.wizard.step;
    if (cur > 1) wizardGo(cur - 1);
  }

  function wizardFinish() {
    if (!wizardValidateStep(5)) return;

    const data = state.wizard.data;
    const branch = branchById(data.branchId);
    const barber = data.barberId === "none" ? null : barberById(data.barberId);
    const client = getClients().find(c => c.id === data.clientId) || null;
    const services = data.serviceIds.map(id => serviceById(id)).filter(Boolean);
    const total = servicesTotal(data.serviceIds);

    if (!branch || !client || services.length === 0) {
      toast("Dados inválidos. Revise as etapas.");
      return;
    }

    const appointment = {
      id: uid(),
      createdAt: new Date().toISOString(),
      branchId: branch.id,
      branchName: branch.name,
      barberId: barber ? barber.id : "none",
      barberName: barber ? barber.name : "Sem preferência",
      services: services.map(s => ({ id: s.id, name: s.name, price: s.price })),
      total,
      date: data.date,
      time: data.time,
      weekday: weekdayLabel(data.date),
      clientId: client.id,
      clientName: client.name,
      clientPhone: client.phone,
      clientEmail: client.email || ""
    };

    const apps = getAppointments();
    apps.push(appointment);
    setAppointments(apps);

    renderWizardSummary(appointment);

    const res = $("#wizResult");
    if (res) res.hidden = false;

    toast("Agendamento salvo!");
  }

  function renderWizardSummary(app) {
    const wrap = $("#wizSummary");
    if (!wrap) return;

    const servicesNames = app.services.map(s => `${s.name} (${moneyBR(s.price)})`).join(", ");

    wrap.innerHTML = `
      <div class="kv"><div class="kv__k">Filial</div><div class="kv__v">${escapeHTML(app.branchName)}</div></div>
      <div class="kv"><div class="kv__k">Barbeiro</div><div class="kv__v">${escapeHTML(app.barberName)}</div></div>
      <div class="kv"><div class="kv__k">Cliente</div><div class="kv__v">${escapeHTML(app.clientName)} • ${escapeHTML(app.clientPhone)}</div></div>
      <div class="kv"><div class="kv__k">Data / Horário</div><div class="kv__v">${escapeHTML(app.weekday)} • ${escapeHTML(app.date)} • ${escapeHTML(app.time)}</div></div>
      <div class="kv"><div class="kv__k">Serviços</div><div class="kv__v">${escapeHTML(servicesNames)}</div></div>
      <div class="kv"><div class="kv__k">Total</div><div class="kv__v">${moneyBR(app.total)}</div></div>
    `;
  }

  // =========================
  // Clients (CRUD)
  // =========================
  function clearClientForm() {
    $("#clientName").value = "";
    $("#clientPhone").value = "";
    $("#clientEmail").value = "";
    $("#clientBranch").value = "";
  }

  function saveClientFromForm(e) {
    e.preventDefault();

    const name = $("#clientName").value.trim();
    const phone = normalizePhone($("#clientPhone").value);
    const email = $("#clientEmail").value.trim();
    const branchId = $("#clientBranch").value;

    if (!name) return toast("Nome é obrigatório.");
    if (!phone) return toast("Telefone é obrigatório.");
    if (!branchId) return toast("Selecione uma filial.");
    if (!isValidEmail(email)) return toast("Email inválido.");

    const client = {
      id: uid(),
      name,
      phone,
      email,
      branchId,
      createdAt: new Date().toISOString()
    };

    const clients = getClients();
    clients.push(client);
    setClients(clients);

    toast("Cliente cadastrado!");
    clearClientForm();

    if (state.wizard.resumeAfterRegister) {
      state.wizard.resumeAfterRegister = false;
      state.wizard.data.clientId = client.id;
      location.hash = "#agendar";
      setRoute("agendar");
      wizardGo(5);
      renderClientsForBranch();
      const sel = $("#wizClient");
      if (sel) sel.value = client.id;
    }
  }

  function renderClientsList() {
    const branchId = $("#clientsBranch")?.value || "";
    const tbody = $("#clientsTbody");
    const tableWrap = $("#clientsTableWrap");
    const empty = $("#clientsEmpty");

    const all = getClients();
    const filtered = branchId ? all.filter(c => c.branchId === branchId) : [];

    if (!branchId) {
      if (tableWrap) tableWrap.hidden = true;
      if (empty) {
        empty.querySelector(".emptyState__title").textContent = "Selecione uma filial";
        empty.querySelector(".emptyState__text").textContent = "Escolha uma filial para listar os clientes cadastrados.";
        empty.hidden = false;
      }
      return;
    }

    if (!filtered.length) {
      if (tableWrap) tableWrap.hidden = true;
      if (empty) {
        empty.querySelector(".emptyState__title").textContent = "Nenhum cliente encontrado";
        empty.querySelector(".emptyState__text").textContent = "Cadastre um cliente para aparecer aqui.";
        empty.hidden = false;
      }
      return;
    }

    if (empty) empty.hidden = true;
    if (tableWrap) tableWrap.hidden = false;

    tbody.innerHTML = "";
    filtered
      .sort((a,b) => a.name.localeCompare(b.name))
      .forEach(c => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${escapeHTML(c.name)}</td>
          <td>${escapeHTML(c.phone)}</td>
          <td>${escapeHTML(c.email || "-")}</td>
          <td>
            <div class="rowActions">
              <button class="iconBtn" type="button" data-action="editClient" data-id="${c.id}">Editar</button>
              <button class="iconBtn iconBtn--danger" type="button" data-action="deleteClient" data-id="${c.id}">Excluir</button>
            </div>
          </td>
        `;
        tbody.appendChild(tr);
      });
  }

  function deleteClient(clientId) {
    const clients = getClients();
    const idx = clients.findIndex(c => c.id === clientId);
    if (idx < 0) return;

    const apps = getAppointments();
    const has = apps.some(a => a.clientId === clientId);
    if (has) return toast("Não é possível excluir: cliente possui agendamento.");

    clients.splice(idx, 1);
    setClients(clients);
    toast("Cliente removido.");
    renderClientsList();
    if (state.route === "agendar") renderClientsForBranch();
  }

  // =========================
  // Modal (editar cliente)
  // =========================
  function openModal() {
    $("#modal").hidden = false;
  }
  function closeModal() {
    $("#modal").hidden = true;
  }

  function openEditClient(clientId) {
    const c = getClients().find(x => x.id === clientId);
    if (!c) return;

    $("#editClientId").value = c.id;
    $("#editName").value = c.name;
    $("#editPhone").value = c.phone;
    $("#editEmail").value = c.email || "";

    fillBranchesSelect($("#editBranch"));
    $("#editBranch").value = c.branchId;

    openModal();
  }

  function saveEditClient(e) {
    e.preventDefault();

    const id = $("#editClientId").value;
    const name = $("#editName").value.trim();
    const phone = normalizePhone($("#editPhone").value);
    const email = $("#editEmail").value.trim();
    const branchId = $("#editBranch").value;

    if (!name) return toast("Nome é obrigatório.");
    if (!phone) return toast("Telefone é obrigatório.");
    if (!branchId) return toast("Selecione uma filial.");
    if (!isValidEmail(email)) return toast("Email inválido.");

    const clients = getClients();
    const idx = clients.findIndex(c => c.id === id);
    if (idx < 0) return;

    clients[idx] = { ...clients[idx], name, phone, email, branchId };
    setClients(clients);

    // Atualiza dados do cliente nos agendamentos existentes
    const apps = getAppointments();
    let changed = false;
    apps.forEach(a => {
      if (a.clientId === id) {
        a.clientName = name;
        a.clientPhone = phone;
        a.clientEmail = email;
        changed = true;
      }
    });
    if (changed) setAppointments(apps);

    toast("Cliente atualizado.");
    closeModal();
    renderClientsList();
  }

  // =========================
  // Appointments
  // =========================
  function renderAppointmentsList() {
    const branchId = $("#appsBranch")?.value || "";
    const list = $("#appsList");
    const empty = $("#appsEmpty");

    const apps = getAppointments();
    const filtered = branchId ? apps.filter(a => a.branchId === branchId) : apps.slice();

    filtered.sort((a,b) => (`${a.date}T${a.time}:00`).localeCompare(`${b.date}T${b.time}:00`));

    list.innerHTML = "";

    if (!filtered.length) {
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    filtered.forEach(a => {
      const servicesText = a.services.map(s => s.name).join(", ");
      const card = document.createElement("div");
      card.className = "appCard";
      card.innerHTML = `
        <div class="appCard__top">
          <span class="badge">${escapeHTML(a.branchName)}</span>
          <div class="rowActions">
            <button class="iconBtn iconBtn--danger" type="button" data-action="deleteAppointment" data-id="${a.id}">
              Excluir
            </button>
          </div>
        </div>

        <div class="appCard__title">${escapeHTML(a.clientName)}</div>
        <p class="appCard__sub">${escapeHTML(a.weekday)} • ${escapeHTML(a.date)} • ${escapeHTML(a.time)}</p>

        <div class="appCard__meta">
          <div class="metaRow"><span>Barbeiro:</span> <strong>${escapeHTML(a.barberName)}</strong></div>
          <div class="metaRow"><span>Serviços:</span> <strong>${escapeHTML(servicesText)}</strong></div>
          <div class="metaRow"><span>Total:</span> <strong>${moneyBR(a.total)}</strong></div>
          <div class="metaRow"><span>Contato:</span> <strong>${escapeHTML(a.clientPhone)}</strong></div>
        </div>
      `;
      list.appendChild(card);
    });
  }

  function deleteAppointment(appId) {
    const apps = getAppointments();
    const idx = apps.findIndex(a => a.id === appId);
    if (idx < 0) return;

    apps.splice(idx, 1);
    setAppointments(apps);
    toast("Agendamento removido.");
    renderAppointmentsList();
  }

  // =========================
  // Export
  // =========================
  function exportJSON(data, filename) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // =========================
  // Events / Delegation
  // =========================
  function toggleNav() {
    const menu = $("#navMenu");
    const toggle = $("[data-action='toggleNav']");
    if (!menu || !toggle) return;

    const isOpen = menu.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  }

  function onClick(e) {
    const go = e.target.closest("[data-go]")?.getAttribute("data-go");
    if (go) {
      location.hash = go;
      return;
    }

    const actionEl = e.target.closest("[data-action]");
    if (!actionEl) return;

    const action = actionEl.getAttribute("data-action");

    switch (action) {
      case "toggleNav": toggleNav(); break;

      case "wizardNext": wizardNext(); break;
      case "wizardPrev": wizardPrev(); break;
      case "wizardFinish": wizardFinish(); break;

      case "wizardNew":
        wizardReset(true);
        wizardRender();
        toast("Pronto! Crie um novo agendamento.");
        break;

      case "goRegisterFromWizard":
        state.wizard.resumeAfterRegister = true;
        location.hash = "#cadastrar";
        break;

      case "clearClientForm":
        clearClientForm();
        toast("Formulário limpo.");
        break;

      case "deleteClient":
        deleteClient(actionEl.dataset.id);
        break;

      case "editClient":
        openEditClient(actionEl.dataset.id);
        break;

      case "closeModal":
        closeModal();
        break;

      case "deleteAppointment":
        deleteAppointment(actionEl.dataset.id);
        break;

      case "exportClients":
        exportJSON(getClients(), "clients.json");
        toast("Exportado: clients.json");
        break;

      case "exportAppointments":
        exportJSON(getAppointments(), "appointments.json");
        toast("Exportado: appointments.json");
        break;

      case "resetAll":
        if (!confirm("Isso vai apagar clientes e agendamentos do LocalStorage. Continuar?")) return;
        storage.del(LS_KEYS.clients);
        storage.del(LS_KEYS.appointments);
        storage.del(LS_KEYS.seeded);
        ensureSeededStorage();
        wizardReset(false);
        setRoute("home");
        toast("Dados resetados.");
        break;

      case "seedNow":
        storage.del(LS_KEYS.seeded);
        ensureSeededStorage();
        updateStats();
        toast("Seed preparado ✅");
        break;

      default: break;
    }
  }

  function onChange(e) {
    // Wizard
    if (e.target.id === "wizBranch") {
      state.wizard.data.branchId = e.target.value;
      state.wizard.data.barberId = "none";
      state.wizard.data.serviceIds = [];
      state.wizard.data.date = "";
      state.wizard.data.time = "";
      state.wizard.data.clientId = "";

      renderBarbersForBranch();
      renderServicesList();
      renderClientsForBranch();
      updateServicesTotalUI();
      updateDateHint();
      return;
    }

    if (e.target.id === "wizBarber") {
      state.wizard.data.barberId = e.target.value || "none";
      renderBarbersForBranch();
      return;
    }

    if (e.target.closest("#wizServices")) {
      const box = e.target;
      if (box && box.type === "checkbox") {
        const id = box.value;
        const list = state.wizard.data.serviceIds.slice();
        if (box.checked) {
          if (!list.includes(id)) list.push(id);
        } else {
          const idx = list.indexOf(id);
          if (idx >= 0) list.splice(idx, 1);
        }
        state.wizard.data.serviceIds = list;
        updateServicesTotalUI();
      }
      return;
    }

    if (e.target.id === "wizDate") {
      state.wizard.data.date = e.target.value;
      updateDateHint();
      return;
    }

    if (e.target.id === "wizTime") {
      state.wizard.data.time = e.target.value;
      updateDateHint();
      return;
    }

    if (e.target.id === "wizClient") {
      state.wizard.data.clientId = e.target.value;
      return;
    }

    // Filters
    if (e.target.id === "clientsBranch") {
      renderClientsList();
      return;
    }

    if (e.target.id === "appsBranch") {
      renderAppointmentsList();
      return;
    }
  }

  function onHashChange() {
    setRoute(readHashRoute());
  }

  // Step buttons
  function onStepClick(e) {
    const btn = e.target.closest(".step");
    if (!btn) return;
    const targetStep = Number(btn.dataset.step);

    if (targetStep <= state.wizard.step) {
      wizardGo(targetStep);
      return;
    }

    for (let s = state.wizard.step; s < targetStep; s++) {
      if (!wizardValidateStep(s)) return;
    }
    wizardGo(targetStep);
  }

  // =========================
  // Init
  // =========================
  async function init() {
    $("#year").textContent = String(new Date().getFullYear());

    ensureSeededStorage();

    await loadSeed();

    // preencher selects globais
    fillBranchesSelect($("#clientBranch"));
    fillBranchesSelect($("#clientsBranch"), true);
    fillBranchesSelect($("#appsBranch"), true, true);
    fillBranchesSelect($("#wizBranch"));

    updateStats();

    // listeners
    document.addEventListener("click", onClick);
    document.addEventListener("change", onChange);
    $("#formClient")?.addEventListener("submit", saveClientFromForm);
    $("#formEditClient")?.addEventListener("submit", saveEditClient);
    $(".wizard__steps")?.addEventListener("click", onStepClick);

    window.addEventListener("hashchange", onHashChange);

    // initial route
    setRoute(readHashRoute());

    // reset wizard
    wizardReset(false);

    toast("Barber Prime carregada ✅");
  }

  init();
})();