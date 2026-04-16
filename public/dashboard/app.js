// ── State ──
let ws;
let currentLang = 'fr';
const CARD_BACK = {
  name: 'Dos de carte',
  subtitle: '',
  image_small: '/assets/card-back.png',
  image_normal: '/assets/card-back.png',
  image_large: '/assets/card-back.png',
};
const slots = {
  1: { card: null, onAir: false, spotlight: false },
  2: { card: null, onAir: false, spotlight: false },
};
const savedPositions = localStorage.getItem('card-positions');
const positions = savedPositions ? JSON.parse(savedPositions) : {
  1: { x: 3, y: 55, size: 20 },
  2: { x: 77, y: 55, size: 20 },
};

function savePositions() {
  localStorage.setItem('card-positions', JSON.stringify(positions));
}

// ── WebSocket ──
function connectWS() {
  const statusEl = document.getElementById('ws-status');
  ws = new WebSocket(`ws://${location.host}`);
  ws.onopen = () => {
    statusEl.textContent = 'Connecte';
    statusEl.className = 'status connected';
  };
  ws.onclose = () => {
    statusEl.textContent = 'Deconnecte';
    statusEl.className = 'status disconnected';
    setTimeout(connectWS, 2000);
  };
  ws.onerror = () => ws.close();
}

function wsSend(msg) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg));
}

// ── Language switch ──
document.querySelectorAll('.lang-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentLang = btn.dataset.lang;
    const query = document.getElementById('search-input').value.trim();
    if (query.length >= 2) searchCards(query);
  });
});

// ── Search ──
const searchInput = document.getElementById('search-input');
const resultsGrid = document.getElementById('results-grid');
let searchTimeout;

searchInput.addEventListener('input', () => {
  clearTimeout(searchTimeout);
  const query = searchInput.value.trim();
  if (query.length < 2) { resultsGrid.innerHTML = ''; return; }
  searchTimeout = setTimeout(() => searchCards(query), 300);
});

async function searchCards(query) {
  resultsGrid.innerHTML = '<div class="loading">Recherche...</div>';
  try {
    const res = await fetch(`/api/cards/search?q=${encodeURIComponent(query)}&lang=${currentLang}`);
    const data = await res.json();
    renderResults(data.results || []);
  } catch {
    resultsGrid.innerHTML = '<div class="loading">Erreur de recherche</div>';
  }
}

function renderResults(cards) {
  if (!cards.length) {
    resultsGrid.innerHTML = '<div class="loading">Aucun resultat</div>';
    return;
  }
  resultsGrid.innerHTML = cards.map((_, i) => `
    <div class="card-thumb" data-index="${i}">
      <img src="${cards[i].image_small || cards[i].image_normal}" alt="${cards[i].name}" loading="lazy">
      <div class="card-name">${cards[i].name}</div>
      <div class="assign-buttons">
        <button class="assign-btn j1" data-index="${i}" data-slot="1">J1</button>
        <button class="assign-btn j2" data-index="${i}" data-slot="2">J2</button>
      </div>
    </div>
  `).join('');

  // Store card data, bind image click (lightbox) and assign buttons
  const thumbs = resultsGrid.querySelectorAll('.card-thumb');
  cards.forEach((card, i) => {
    thumbs[i]._cardData = card;
    thumbs[i].querySelector('img').addEventListener('click', () => {
      openLightbox(card.image_large || card.image_normal);
    });
  });

  resultsGrid.querySelectorAll('.assign-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.index);
      const slotNum = parseInt(btn.dataset.slot);
      assignCard(slotNum, cards[idx]);
    });
  });
}

// ── Lightbox ──
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');

function openLightbox(src) {
  lightboxImg.src = src;
  lightbox.classList.add('open');
}

lightbox.addEventListener('click', () => {
  lightbox.classList.remove('open');
  lightboxImg.src = '';
});

// ── Slot management ──
function assignCard(slotNum, card) {
  const wasOnAir = slots[slotNum].onAir;
  slots[slotNum].card = card;
  updateSlotUI(slotNum);
  if (wasOnAir) sendOverlayState();
}

function updateSlotUI(slotNum) {
  const slot = slots[slotNum];
  const cardEl = document.getElementById(`slot-card-${slotNum}`);
  const infoEl = document.getElementById(`slot-info-${slotNum}`);
  const toggleBtn = document.getElementById(`toggle-${slotNum}`);
  const clearBtn = document.getElementById(`clear-${slotNum}`);
  const slotEl = document.getElementById(`slot-${slotNum}`);

  const spotlightBtn = document.getElementById(`spotlight-${slotNum}`);

  if (slot.card) {
    cardEl.innerHTML = `<img src="${slot.card.image_large || slot.card.image_normal}" alt="${slot.card.name}">`;
    infoEl.innerHTML = `
      <div class="card-title">${slot.card.name}</div>
      ${slot.card.subtitle ? `<div class="card-subtitle">${slot.card.subtitle}</div>` : ''}
    `;
    toggleBtn.disabled = false;
    clearBtn.disabled = false;
    spotlightBtn.disabled = false;
  } else {
    cardEl.innerHTML = '<p class="placeholder">Assignez une carte avec les boutons J1</p>';
    infoEl.innerHTML = '';
    toggleBtn.disabled = true;
    clearBtn.disabled = true;
    spotlightBtn.disabled = true;
    slot.onAir = false;
  }

  if (slot.onAir) {
    toggleBtn.textContent = 'Masquer';
    toggleBtn.classList.add('on-air');
    slotEl.classList.add('on-air');
  } else {
    toggleBtn.textContent = 'Afficher';
    toggleBtn.classList.remove('on-air');
    slotEl.classList.remove('on-air');
    slot.spotlight = false;
  }

  spotlightBtn.textContent = slot.spotlight ? 'Placer dans slot' : 'Mise en avant';
  spotlightBtn.classList.toggle('active', slot.spotlight);

  updateBothButton();
}

function updateBothButton() {
  const btnBoth = document.getElementById('btn-both');
  const hasAny = slots[1].card || slots[2].card;
  btnBoth.disabled = !hasAny;

  const anyOn = slots[1].onAir || slots[2].onAir;
  btnBoth.textContent = anyOn ? 'Tout masquer' : 'Tout afficher';
  btnBoth.classList.toggle('on-air', anyOn);
}

// ── Toggle buttons ──
for (const num of [1, 2]) {
  document.getElementById(`toggle-${num}`).addEventListener('click', () => {
    slots[num].onAir = !slots[num].onAir;
    updateSlotUI(num);
    sendOverlayState();
  });

  document.getElementById(`clear-${num}`).addEventListener('click', () => {
    slots[num].card = null;
    slots[num].onAir = false;
    updateSlotUI(num);
    sendOverlayState();
  });

  document.getElementById(`spotlight-${num}`).addEventListener('click', () => {
    if (!slots[num].card) return;
    if (!slots[num].spotlight) {
      // Enter spotlight: slide in from side, hold center
      const wasOnAir = slots[num].onAir;
      slots[num].spotlight = true;
      slots[num].onAir = true;
      updateSlotUI(num);
      wsSend({
        action: 'spotlight-in',
        slot: num,
        name: slots[num].card.name,
        subtitle: slots[num].card.subtitle,
        image: slots[num].card.image_large || slots[num].card.image_normal,
        x: positions[num].x,
        y: positions[num].y,
        size: positions[num].size,
        fromSlot: wasOnAir,
      });
    } else {
      // Exit spotlight: move to slot position
      slots[num].spotlight = false;
      updateSlotUI(num);
      wsSend({
        action: 'spotlight-out',
        slot: num,
        x: positions[num].x,
        y: positions[num].y,
        size: positions[num].size,
      });
    }
  });

  document.getElementById(`back-${num}`).addEventListener('click', () => {
    if (slots[num].card === CARD_BACK) {
      // Showing card back → restore previous card if any
      slots[num].card = slots[num]._prevCard || null;
      slots[num].onAir = !!slots[num].card;
    } else {
      // Save current card and show card back
      slots[num]._prevCard = slots[num].card;
      slots[num].card = CARD_BACK;
      slots[num].onAir = true;
    }
    updateSlotUI(num);
    sendOverlayState();
  });
}

// Toggle both
document.getElementById('btn-both').addEventListener('click', () => {
  const anyOn = slots[1].onAir || slots[2].onAir;
  // If any is on, turn all off. If all off, turn on those with cards.
  for (const num of [1, 2]) {
    slots[num].onAir = !anyOn && !!slots[num].card;
    updateSlotUI(num);
  }
  sendOverlayState();
});

// ── Position sliders ──
for (const num of [1, 2]) {
  // Restore saved values to sliders
  document.getElementById(`pos-x-${num}`).value = positions[num].x;
  document.getElementById(`pos-x-val-${num}`).textContent = positions[num].x + '%';
  document.getElementById(`pos-y-${num}`).value = positions[num].y;
  document.getElementById(`pos-y-val-${num}`).textContent = positions[num].y + '%';
  document.getElementById(`pos-s-${num}`).value = positions[num].size;
  document.getElementById(`pos-s-val-${num}`).textContent = positions[num].size + '%';

  for (const axis of ['x', 'y', 's']) {
    const input = document.getElementById(`pos-${axis}-${num}`);
    const valEl = document.getElementById(`pos-${axis}-val-${num}`);
    input.addEventListener('input', () => {
      const v = parseInt(input.value);
      valEl.textContent = v + '%';
      if (axis === 'x') positions[num].x = v;
      else if (axis === 'y') positions[num].y = v;
      else positions[num].size = v;
      savePositions();
      sendOverlayState();
    });
  }
}

// ── Send overlay state ──
function sendOverlayState() {
  const cards = [];
  for (const num of [1, 2]) {
    if (slots[num].onAir && slots[num].card) {
      cards.push({
        slot: num,
        name: slots[num].card.name,
        subtitle: slots[num].card.subtitle,
        image: slots[num].card.image_large || slots[num].card.image_normal,
        x: positions[num].x,
        y: positions[num].y,
        size: positions[num].size,
      });
    }
  }
  wsSend({ action: 'update', cards });
}

// ── Keyboard shortcuts ──
document.addEventListener('keydown', (e) => {
  if (e.target === searchInput) return;
  // Only handle card shortcuts when cards tab is active
  if (!document.getElementById('tab-cards').classList.contains('active')) return;
  if (e.key === '1') document.getElementById('toggle-1').click();
  if (e.key === '2') document.getElementById('toggle-2').click();
  if (e.key === 'Escape') document.getElementById('btn-both').click();
});

// ── Tab switching ──
const tabBtns = document.querySelectorAll('.tab-btn');
const tabPanels = document.querySelectorAll('.tab-panel');

function switchTab(tabName) {
  tabBtns.forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
  tabPanels.forEach(p => p.classList.toggle('active', p.id === `tab-${tabName}`));
  localStorage.setItem('active-tab', tabName);
}

tabBtns.forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

// Restore last active tab
const savedTab = localStorage.getItem('active-tab');
if (savedTab && document.getElementById(`tab-${savedTab}`)) {
  switchTab(savedTab);
}

// ── Init ──
connectWS();
