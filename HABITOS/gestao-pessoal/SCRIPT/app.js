/* =============================================
   vida.ok — Gestão Pessoal
   app.js
   ============================================= */

// ---- STATE ----

const state = {
  tasks: [],
  habits: [
    { id: 1, emoji: '💧', name: 'Beber água',  days: [true,  false, true,  false, false, false, false] },
    { id: 2, emoji: '📚', name: 'Ler 20 min',  days: [true,  true,  false, false, false, false, false] },
    { id: 3, emoji: '🏃', name: 'Exercitar',   days: [false, true,  false, false, false, false, false] },
  ],
  transactions: [],
  goals: [],
  nextId: 100
};

const DAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

const CAT_COLORS = {
  'Pessoal':  'badge-blue',
  'Trabalho': 'badge-orange',
  'Saúde':    'badge-green',
  'Estudo':   'badge-blue',
  'Outro':    'badge-blue'
};

// ---- HELPERS ----

function fmt(n) {
  return 'R$' + Math.abs(n).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function todayStr() {
  return new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });
}

function greet() {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

function goalColor(pct) {
  if (pct >= 80) return '#2d5a27';
  if (pct >= 40) return '#BA7517';
  return '#D85A30';
}

// ---- NAVIGATION ----

const PAGE_LABELS = {
  dashboard: 'Início',
  tasks:     'Tarefas',
  habits:    'Hábitos',
  finance:   'Finanças',
  goals:     'Metas'
};

function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  document.getElementById('page-' + id).classList.add('active');

  document.querySelectorAll('.nav-item').forEach(n => {
    if (n.textContent.trim() === PAGE_LABELS[id]) n.classList.add('active');
  });

  renderAll();
}

// ---- TASKS ----

function addTask() {
  const inp = document.getElementById('task-input');
  const cat = document.getElementById('task-cat').value;
  if (!inp.value.trim()) return;

  state.tasks.push({
    id: state.nextId++,
    label: inp.value.trim(),
    cat,
    done: false
  });

  inp.value = '';
  renderTasks();
  updateDash();
}

function toggleTask(id) {
  const t = state.tasks.find(t => t.id === id);
  if (t) t.done = !t.done;
  renderTasks();
  updateDash();
}

function removeTask(id) {
  state.tasks = state.tasks.filter(t => t.id !== id);
  renderTasks();
  updateDash();
}

function taskHTML(t) {
  return `
    <div class="task-item ${t.done ? 'done' : ''}" onclick="toggleTask(${t.id})">
      <div class="checkbox">${t.done ? '✓' : ''}</div>
      <span class="task-label">${t.label}</span>
      <span class="badge ${CAT_COLORS[t.cat] || 'badge-blue'}" style="font-size:10px;">${t.cat}</span>
      <button class="delete-btn" onclick="event.stopPropagation(); removeTask(${t.id})">×</button>
    </div>`;
}

function renderTasks() {
  const pending = state.tasks.filter(t => !t.done);
  const done    = state.tasks.filter(t => t.done);

  const pl = document.getElementById('task-list-pending');
  const dl = document.getElementById('task-list-done');

  if (pl) pl.innerHTML = pending.length
    ? pending.map(taskHTML).join('')
    : '<div class="empty">Nenhuma tarefa pendente 🎉</div>';

  if (dl) dl.innerHTML = done.length
    ? done.map(taskHTML).join('')
    : '<div class="empty" style="padding:10px">—</div>';

  const badge = document.getElementById('task-count-badge');
  if (badge) badge.textContent = pending.length + ' pendentes';
}

// ---- HABITS ----

function addHabit() {
  const emoji = document.getElementById('habit-emoji-input').value.trim() || '⭐';
  const name  = document.getElementById('habit-name-input').value.trim();
  if (!name) return;

  state.habits.push({
    id: state.nextId++,
    emoji,
    name,
    days: [false, false, false, false, false, false, false]
  });

  document.getElementById('habit-emoji-input').value = '';
  document.getElementById('habit-name-input').value  = '';

  renderHabits();
  updateDash();
}

function toggleHabitDay(habitId, dayIdx) {
  const h = state.habits.find(h => h.id === habitId);
  if (h) h.days[dayIdx] = !h.days[dayIdx];
  renderHabits();
  updateDash();
}

function removeHabit(id) {
  state.habits = state.habits.filter(h => h.id !== id);
  renderHabits();
  updateDash();
}

function renderHabits() {
  const list  = document.getElementById('habit-list');
  const empty = document.getElementById('habit-empty');
  if (!list) return;

  if (!state.habits.length) {
    list.innerHTML = '';
    empty.style.display = '';
    return;
  }

  empty.style.display = 'none';
  const todayIdx = new Date().getDay();

  list.innerHTML = state.habits.map(h => {
    const streak = h.days.filter(Boolean).length;
    const dots   = DAYS.map((d, i) =>
      `<div class="day-dot ${h.days[i] ? 'done' : ''}"
            onclick="toggleHabitDay(${h.id}, ${i})"
            title="${d}"
            style="${i === todayIdx ? 'border-width:2px' : ''}">${d}</div>`
    ).join('');

    return `
      <div class="habit-item">
        <span class="habit-emoji">${h.emoji}</span>
        <div style="flex:1">
          <div class="habit-name">${h.name}</div>
          <div class="habit-streak">${streak}/7 dias esta semana</div>
        </div>
        <div class="habit-days">${dots}</div>
        <button class="delete-btn" onclick="removeHabit(${h.id})">×</button>
      </div>`;
  }).join('');
}

// ---- FINANCE ----

function addTransaction() {
  const desc = document.getElementById('fin-desc').value.trim();
  const val  = parseFloat(document.getElementById('fin-value').value);
  const type = document.getElementById('fin-type').value;
  const cat  = document.getElementById('fin-cat').value;

  if (!desc || isNaN(val) || val <= 0) return;

  state.transactions.push({ id: state.nextId++, desc, val, type, cat });

  document.getElementById('fin-desc').value  = '';
  document.getElementById('fin-value').value = '';

  renderFinance();
  updateDash();
}

function removeTransaction(id) {
  state.transactions = state.transactions.filter(t => t.id !== id);
  renderFinance();
  updateDash();
}

function renderFinance() {
  const income  = state.transactions.filter(t => t.type === 'income').reduce((a, t) => a + t.val, 0);
  const expense = state.transactions.filter(t => t.type === 'expense').reduce((a, t) => a + t.val, 0);
  const balance = income - expense;

  const ii = document.getElementById('fin-income');
  const ie = document.getElementById('fin-expense');
  const ib = document.getElementById('fin-balance');

  if (ii) ii.textContent = fmt(income);
  if (ie) ie.textContent = fmt(expense);
  if (ib) {
    ib.textContent = fmt(balance);
    ib.className   = 'metric-big ' + (balance >= 0 ? 'amount-pos' : 'amount-neg');
  }

  const list  = document.getElementById('fin-list');
  const empty = document.getElementById('fin-empty');
  if (!list) return;

  if (!state.transactions.length) {
    list.innerHTML      = '';
    empty.style.display = '';
    return;
  }

  empty.style.display = 'none';

  list.innerHTML = [...state.transactions].reverse().map(t => `
    <div class="finance-item">
      <div class="finance-desc">
        <div>${t.desc}</div>
        <div class="finance-cat">${t.cat}</div>
      </div>
      <span class="${t.type === 'income' ? 'amount-pos' : 'amount-neg'}">
        ${t.type === 'income' ? '+' : '-'}${fmt(t.val)}
      </span>
      <button class="delete-btn" onclick="removeTransaction(${t.id})">×</button>
    </div>`).join('');
}

// ---- GOALS ----

function addGoal() {
  const name   = document.getElementById('goal-name').value.trim();
  const cur    = parseFloat(document.getElementById('goal-current').value) || 0;
  const target = parseFloat(document.getElementById('goal-target').value);
  const unit   = document.getElementById('goal-unit').value;

  if (!name || isNaN(target) || target <= 0) return;

  state.goals.push({ id: state.nextId++, name, cur, target, unit });

  document.getElementById('goal-name').value    = '';
  document.getElementById('goal-current').value = '';
  document.getElementById('goal-target').value  = '';

  renderGoals();
  updateDash();
}

function removeGoal(id) {
  state.goals = state.goals.filter(g => g.id !== id);
  renderGoals();
  updateDash();
}

function goalItemHTML(g, compact = false) {
  const pct   = Math.min(100, Math.round((g.cur / g.target) * 100));
  const color = goalColor(pct);

  if (compact) {
    return `
      <div class="goal-item">
        <div class="goal-header">
          <span class="goal-name">${g.name}</span>
          <span class="goal-pct" style="color:${color}">${pct}%</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width:${pct}%; background:${color}"></div>
        </div>
      </div>`;
  }

  return `
    <div class="goal-item">
      <div class="goal-header">
        <span class="goal-name">${g.name}</span>
        <div style="display:flex; align-items:center; gap:10px;">
          <span class="goal-pct">${g.cur} / ${g.target} ${g.unit}</span>
          <span class="badge" style="background:${color}20; color:${color}">${pct}%</span>
          <button class="delete-btn" onclick="removeGoal(${g.id})">×</button>
        </div>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" style="width:${pct}%; background:${color}"></div>
      </div>
    </div>`;
}

function renderGoals() {
  const list  = document.getElementById('goals-list');
  const empty = document.getElementById('goals-empty');
  if (!list) return;

  if (!state.goals.length) {
    list.innerHTML      = '';
    empty.style.display = '';
    return;
  }

  empty.style.display = 'none';
  list.innerHTML = state.goals.map(g => goalItemHTML(g)).join('');
}

// ---- DASHBOARD ----

function updateDash() {
  // Tarefas pendentes
  const pending = state.tasks.filter(t => !t.done).length;
  const dt = document.getElementById('dash-tasks');
  if (dt) dt.textContent = pending;

  // Saldo
  const income  = state.transactions.filter(t => t.type === 'income').reduce((a, t) => a + t.val, 0);
  const expense = state.transactions.filter(t => t.type === 'expense').reduce((a, t) => a + t.val, 0);
  const db = document.getElementById('dash-balance');
  if (db) {
    db.textContent = fmt(income - expense);
    db.className   = 'metric-big ' + ((income - expense) >= 0 ? 'amount-pos' : 'amount-neg');
  }

  // Hábitos hoje
  const todayIdx   = new Date().getDay();
  const doneHabits = state.habits.filter(h => h.days[todayIdx]).length;
  const dh = document.getElementById('dash-habits');
  if (dh) dh.textContent = doneHabits + '/' + state.habits.length;

  // Lista de tarefas no dash
  const dtl = document.getElementById('dash-task-list');
  if (dtl) {
    const items = state.tasks.filter(t => !t.done).slice(0, 4);
    dtl.innerHTML = items.length
      ? items.map(t => `
          <div class="task-item">
            <div class="checkbox"></div>
            <span class="task-label">${t.label}</span>
            <span class="task-cat">${t.cat}</span>
          </div>`).join('')
      : '<div class="empty">Tudo em dia! 🎉</div>';
  }

  // Metas no dash
  const dgl = document.getElementById('dash-goals-list');
  if (dgl) {
    const items = state.goals.slice(0, 3);
    dgl.innerHTML = items.length
      ? items.map(g => goalItemHTML(g, true)).join('')
      : '<div class="empty">Nenhuma meta criada.</div>';
  }
}

// ---- RENDER ALL ----

function renderAll() {
  renderTasks();
  renderHabits();
  renderFinance();
  renderGoals();
  updateDash();
}

// ---- INIT ----

document.getElementById('greeting').textContent  = greet();
document.getElementById('today-date').textContent = todayStr();

document.getElementById('task-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') addTask();
});

document.getElementById('habit-name-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') addHabit();
});

renderAll();
