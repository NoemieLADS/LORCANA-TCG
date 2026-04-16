// ══════════════════════════════════════
//  vMix Control — Dashboard integration
// ══════════════════════════════════════

// ── Configuration ──
const VMIX_CONFIG = {
  inputs: {
    loreP1: '19b77cb7-d15f-4c59-9679-95e04e0b0f36',
    loreP2: '86fb80c0-ddb8-4f09-8c15-1e245bb4fcda',
    timer:  '760dfd66-9578-4bf3-b324-c190195da3fe',
    inks:   'c79477fe-bde5-4f72-8de4-c1468f810c1e',
    winP1:  '9172f2fe-13c2-42d8-9fc6-9d443e81e016',
    winP2:  '9b648417-e88a-4ea8-bb2a-9952da30af0b',
    names:  '70210221-3684-404d-b9e8-ddebfc1156a2',
  },
  inks: [
    { name: 'AMBRE',     path: 'C:/Users/Jérôme GARIN/Documents/RUNIK/Habillages/Encres_img/COLOR_AMBER_RGB.png' },
    { name: 'AMETHYSTE', path: 'C:/Users/Jérôme GARIN/Documents/RUNIK/Habillages/Encres_img/COLOR_AMETHYST_RGB.png' },
    { name: 'EMERAUDE',  path: 'C:/Users/Jérôme GARIN/Documents/RUNIK/Habillages/Encres_img/COLOR_EMERALD_RGB.png' },
    { name: 'RUBIS',     path: 'C:/Users/Jérôme GARIN/Documents/RUNIK/Habillages/Encres_img/COLOR_RUBY_RGB.png' },
    { name: 'SAPHIR',    path: 'C:/Users/Jérôme GARIN/Documents/RUNIK/Habillages/Encres_img/COLOR_SAPPHIRE_RGB.png' },
    { name: 'ACIER',     path: 'C:/Users/Jérôme GARIN/Documents/RUNIK/Habillages/Encres_img/COLOR_STEEL_RGB.png' },
  ],
  // vMix image field indices for each ink slot
  inkImageIndex: {
    'ink-p1-1': 3,  // Encre 1 J1
    'ink-p1-2': 2,  // Encre 2 J1
    'ink-p2-1': 1,  // Encre 1 J2
    'ink-p2-2': 0,  // Encre 2 J2
  },
};

// ── State ──
let vmixConnected = false;
let timerElapsed = 0;      // seconds on the clock
let timerRunning = false;
let timerStartedAt = null;  // Date.now() when started
let timerBaseElapsed = 0;   // elapsed before last start (for pause/resume)
let timerInterval = null;
let wins = { p1: 0, p2: 0 };
let resetPending = false;
let resetTimeout = null;

// ── Helpers ──
async function vmixCall(params) {
  const query = new URLSearchParams(params).toString();
  try {
    const res = await fetch(`/api/vmix?${query}`);
    return await res.json();
  } catch (err) {
    console.error('[vMix] Network error:', err);
    return { ok: false, error: err.message };
  }
}

function formatTime(totalSeconds) {
  const s = Math.max(0, totalSeconds);
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

// ── localStorage persistence ──
function loadVmixState() {
  try {
    return JSON.parse(localStorage.getItem('vmix-state')) || {};
  } catch { return {}; }
}

function saveVmixState() {
  const state = {
    nameP1: document.getElementById('name-p1').value,
    nameP2: document.getElementById('name-p2').value,
    loreP1: loreValues.p1,
    loreP2: loreValues.p2,
    category: document.getElementById('match-category').value,
    customCategories: Array.from(document.getElementById('match-category').options).map(o => o.value).filter(v => v && !['TOP 4', 'TOP 8', 'FINALE'].includes(v)),
    winsP1: wins.p1,
    winsP2: wins.p2,
    inkP1_1: document.getElementById('ink-p1-1').value,
    inkP1_2: document.getElementById('ink-p1-2').value,
    inkP2_1: document.getElementById('ink-p2-1').value,
    inkP2_2: document.getElementById('ink-p2-2').value,
  };
  localStorage.setItem('vmix-state', JSON.stringify(state));
}

// ── vMix connection status ──
async function checkVmixStatus() {
  try {
    const res = await fetch('/api/vmix/status');
    const data = await res.json();
    vmixConnected = data.connected;
  } catch {
    vmixConnected = false;
  }
  const el = document.getElementById('vmix-status');
  if (vmixConnected) {
    el.textContent = 'vMix connecte';
    el.className = 'status connected';
  } else {
    el.textContent = 'vMix deconnecte';
    el.className = 'status disconnected';
  }
}

// ── Lore values (used by picker) ──
const loreValues = { p1: 0, p2: 0 };

// ── Populate selects ──
function initSelects() {
  // Lore pickers (grille 0-20)
  for (const player of ['p1', 'p2']) {
    const dropdown = document.getElementById(`lore-${player}-dropdown`);
    const valueBtn = document.getElementById(`lore-${player}-value`);
    dropdown.innerHTML = '';
    for (let i = 0; i <= 20; i++) {
      const btn = document.createElement('button');
      btn.textContent = i;
      btn.dataset.val = i;
      if (i === 0) btn.classList.add('active');
      btn.addEventListener('click', () => {
        loreValues[player] = i;
        valueBtn.textContent = i;
        dropdown.querySelectorAll('button').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        dropdown.classList.remove('open');
        saveVmixState();
      });
      dropdown.appendChild(btn);
    }

    // Toggle dropdown on click
    valueBtn.addEventListener('click', () => {
      // Close the other picker
      const other = player === 'p1' ? 'p2' : 'p1';
      document.getElementById(`lore-${other}-dropdown`).classList.remove('open');
      dropdown.classList.toggle('open');
    });
  }

  // Lore increment buttons (+1 to +7)
  for (const player of ['p1', 'p2']) {
    const container = document.getElementById(`lore-${player}-increments`);
    for (let i = 1; i <= 7; i++) {
      const btn = document.createElement('button');
      btn.textContent = `+${i}`;
      btn.addEventListener('click', () => {
        const newVal = Math.min(20, loreValues[player] + i);
        setLoreUI(player, newVal);
        saveVmixState();
      });
      container.appendChild(btn);
    }
  }

  // Close dropdowns when clicking outside
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.lore-picker')) {
      document.querySelectorAll('.lore-dropdown').forEach(d => d.classList.remove('open'));
    }
  });

  // Ink selects (6 colors)
  for (const id of ['ink-p1-1', 'ink-p1-2', 'ink-p2-1', 'ink-p2-2']) {
    const sel = document.getElementById(id);
    sel.innerHTML = '<option value="">Choisir...</option>';
    for (const ink of VMIX_CONFIG.inks) {
      const opt = document.createElement('option');
      opt.value = ink.name;
      opt.textContent = ink.name;
      sel.appendChild(opt);
    }
  }
}

// ── Name controls ──
function initNameControls() {
  const fields = [
    { id: 'name-p1', index: 0 },
    { id: 'name-p2', index: 1 },
  ];

  for (const { id, index } of fields) {
    const input = document.getElementById(id);

    function sendName() {
      vmixCall({ Function: 'SetText', Input: VMIX_CONFIG.inputs.names, Value: input.value, SelectedIndex: index });
      saveVmixState();
    }

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); sendName(); }
    });
    input.addEventListener('blur', sendName);
  }
}

// ── Lore controls (auto-win at 20) ──
function setLoreUI(player, val) {
  loreValues[player] = val;
  document.getElementById(`lore-${player}-value`).textContent = val;
  const dropdown = document.getElementById(`lore-${player}-dropdown`);
  dropdown.querySelectorAll('button').forEach(b => {
    b.classList.toggle('active', parseInt(b.dataset.val) === val);
  });
}

function initLoreControls() {
  for (const player of ['p1', 'p2']) {
    const isP1 = player === 'p1';
    const loreInput = isP1 ? VMIX_CONFIG.inputs.loreP1 : VMIX_CONFIG.inputs.loreP2;
    const winInput = isP1 ? VMIX_CONFIG.inputs.winP1 : VMIX_CONFIG.inputs.winP2;
    const scriptName = isP1 ? 'Lore_J1' : 'Lore_J2';

    // Valider runs the script + checks for auto-win at 20
    document.getElementById(`lore-${player}-validate`).addEventListener('click', async () => {
      const val = loreValues[player];
      await vmixCall({ Function: 'SetText', Input: loreInput, Value: String(val), SelectedIndex: 0 });
      await vmixCall({ Function: 'ScriptStart', Value: scriptName });

      if (val === 20) {
        if (wins[player] === 0) {
          wins[player] = 1;
          await vmixCall({ Function: 'TitleBeginAnimation', Input: winInput, Value: 'Page2' });
          // Reset lore to 0 for the next round
          await new Promise(r => setTimeout(r, 1000));
          setLoreUI(player, 0);
          await vmixCall({ Function: 'SetText', Input: loreInput, Value: '0', SelectedIndex: 0 });
          await vmixCall({ Function: 'ScriptStart', Value: scriptName });
        } else if (wins[player] === 1) {
          wins[player] = 2;
          await vmixCall({ Function: 'TitleBeginAnimation', Input: winInput, Value: 'Page3' });
        }
      }

      saveVmixState();
    });
  }
}

// ── Ink controls ──
function initInkControls() {
  for (const id of ['ink-p1-1', 'ink-p1-2', 'ink-p2-1', 'ink-p2-2']) {
    document.getElementById(id).addEventListener('change', (e) => {
      const inkName = e.target.value;
      if (!inkName) return;
      const ink = VMIX_CONFIG.inks.find(i => i.name === inkName);
      if (!ink) return;
      const idx = VMIX_CONFIG.inkImageIndex[id];
      vmixCall({ Function: 'SetImage', Input: VMIX_CONFIG.inputs.inks, Value: ink.path, SelectedIndex: idx });
      saveVmixState();
    });
  }
}

// ── Win buttons ──
function initWinControls() {
  document.getElementById('win-p1-1').addEventListener('click', () => {
    vmixCall({ Function: 'TitleBeginAnimation', Input: VMIX_CONFIG.inputs.winP1, Value: 'Page2' });
  });
  document.getElementById('win-p1-2').addEventListener('click', () => {
    vmixCall({ Function: 'TitleBeginAnimation', Input: VMIX_CONFIG.inputs.winP1, Value: 'Page3' });
  });
  document.getElementById('win-p2-1').addEventListener('click', () => {
    vmixCall({ Function: 'TitleBeginAnimation', Input: VMIX_CONFIG.inputs.winP2, Value: 'Page2' });
  });
  document.getElementById('win-p2-2').addEventListener('click', () => {
    vmixCall({ Function: 'TitleBeginAnimation', Input: VMIX_CONFIG.inputs.winP2, Value: 'Page3' });
  });
}

// ── Timer (chronometre ascendant) ──
function updateTimerDisplay() {
  const el = document.getElementById('timer-display');
  el.textContent = formatTime(timerElapsed);
  el.classList.toggle('running', timerRunning);
  el.classList.toggle('paused', !timerRunning && timerElapsed > 0);
}

function timerTick() {
  if (!timerRunning) return;
  timerElapsed = timerBaseElapsed + Math.floor((Date.now() - timerStartedAt) / 1000);
  updateTimerDisplay();

  // Send to vMix every tick
  vmixCall({ Function: 'SetText', Input: VMIX_CONFIG.inputs.timer, Value: formatTime(timerElapsed), SelectedName: 'TIMER_f1.Text' });
}

function startTimer() {
  if (timerRunning) return;
  timerRunning = true;
  timerStartedAt = Date.now();
  timerBaseElapsed = timerElapsed;
  timerInterval = setInterval(timerTick, 1000);
  updateTimerDisplay();
}

function pauseTimer() {
  if (!timerRunning) return;
  timerElapsed = timerBaseElapsed + Math.floor((Date.now() - timerStartedAt) / 1000);
  timerRunning = false;
  clearInterval(timerInterval);
  timerInterval = null;
  updateTimerDisplay();
}

function stopTimer() {
  timerRunning = false;
  clearInterval(timerInterval);
  timerInterval = null;
  timerElapsed = 0;
  timerBaseElapsed = 0;
  updateTimerDisplay();
  vmixCall({ Function: 'SetText', Input: VMIX_CONFIG.inputs.timer, Value: '00:00', SelectedName: 'TIMER_f1.Text' });
}

function initTimerControls() {
  document.getElementById('timer-start').addEventListener('click', startTimer);
  document.getElementById('timer-pause').addEventListener('click', pauseTimer);
  document.getElementById('timer-stop').addEventListener('click', stopTimer);
}

// ── Match category controls ──
function initCategoryControls() {
  const sel = document.getElementById('match-category');
  const customInput = document.getElementById('match-category-custom');
  const addBtn = document.getElementById('match-category-add');
  const sendBtn = document.getElementById('match-category-send');

  // Add custom category to the dropdown
  addBtn.addEventListener('click', () => {
    const val = customInput.value.trim();
    if (!val) return;
    // Check if already exists
    const exists = Array.from(sel.options).some(o => o.value === val);
    if (!exists) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = val;
      sel.appendChild(opt);
    }
    sel.value = val;
    customInput.value = '';
    saveVmixState();
  });

  // Also add on Enter key
  customInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addBtn.click(); }
  });

  // Send to vMix
  sendBtn.addEventListener('click', () => {
    const val = sel.value;
    if (!val) return;
    vmixCall({ Function: 'SetText', Input: VMIX_CONFIG.inputs.timer, Value: val, SelectedIndex: 1 });
    saveVmixState();
  });
}

// ── Reset ──
function initResetControl() {
  const btn = document.getElementById('vmix-reset');

  btn.addEventListener('click', () => {
    if (!resetPending) {
      // First click: ask for confirmation
      resetPending = true;
      btn.textContent = 'Confirmer ?';
      btn.classList.add('confirm');
      resetTimeout = setTimeout(() => {
        resetPending = false;
        btn.textContent = 'Reinitialiser';
        btn.classList.remove('confirm');
      }, 3000);
      return;
    }

    // Second click: execute reset
    clearTimeout(resetTimeout);
    resetPending = false;
    btn.textContent = 'Reinitialiser';
    btn.classList.remove('confirm');

    // Send all vMix reset commands
    Promise.all([
      vmixCall({ Function: 'TitleBeginAnimation', Input: VMIX_CONFIG.inputs.winP1, Value: 'Page1' }),
      vmixCall({ Function: 'TitleBeginAnimation', Input: VMIX_CONFIG.inputs.winP2, Value: 'Page1' }),
      vmixCall({ Function: 'SetText', Input: VMIX_CONFIG.inputs.loreP1, Value: '0', SelectedIndex: 0 }),
      vmixCall({ Function: 'SetText', Input: VMIX_CONFIG.inputs.loreP2, Value: '0', SelectedIndex: 0 }),
      vmixCall({ Function: 'ScriptStart', Value: 'Lore_J1' }),
      vmixCall({ Function: 'ScriptStart', Value: 'Lore_J2' }),
    ]);

    // Reset local UI
    setLoreUI('p1', 0);
    setLoreUI('p2', 0);
    document.getElementById('ink-p1-1').value = '';
    document.getElementById('ink-p1-2').value = '';
    document.getElementById('ink-p2-1').value = '';
    document.getElementById('ink-p2-2').value = '';
    wins.p1 = 0;
    wins.p2 = 0;
    document.getElementById('match-category').value = '';

    stopTimer();
    saveVmixState();
  });
}

// ── Restore state ──
function restoreState() {
  const state = loadVmixState();
  if (state.nameP1) document.getElementById('name-p1').value = state.nameP1;
  if (state.nameP2) document.getElementById('name-p2').value = state.nameP2;
  if (state.loreP1 !== undefined) setLoreUI('p1', parseInt(state.loreP1));
  if (state.loreP2 !== undefined) setLoreUI('p2', parseInt(state.loreP2));
  if (state.customCategories) {
    const sel = document.getElementById('match-category');
    for (const cat of state.customCategories) {
      const exists = Array.from(sel.options).some(o => o.value === cat);
      if (!exists) {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        sel.appendChild(opt);
      }
    }
  }
  if (state.category) document.getElementById('match-category').value = state.category;
  if (state.winsP1 !== undefined) wins.p1 = state.winsP1;
  if (state.winsP2 !== undefined) wins.p2 = state.winsP2;
  if (state.inkP1_1) document.getElementById('ink-p1-1').value = state.inkP1_1;
  if (state.inkP1_2) document.getElementById('ink-p1-2').value = state.inkP1_2;
  if (state.inkP2_1) document.getElementById('ink-p2-1').value = state.inkP2_1;
  if (state.inkP2_2) document.getElementById('ink-p2-2').value = state.inkP2_2;
}

// ── Init ──
(function initVmix() {
  initSelects();
  restoreState();
  initNameControls();
  initLoreControls();
  initInkControls();
  initWinControls();
  initTimerControls();
  initCategoryControls();
  initResetControl();
  updateTimerDisplay();

  // Poll vMix status every 5 seconds
  checkVmixStatus();
  setInterval(checkVmixStatus, 5000);
})();
