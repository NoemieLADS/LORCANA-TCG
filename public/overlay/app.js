const card1 = document.getElementById('card-1');
const card2 = document.getElementById('card-2');
const els = { 1: card1, 2: card2 };

let ws;
let hideTimers = {};

function connectWS() {
  ws = new WebSocket(`ws://${location.host}`);
  ws.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg.action === 'update') handleUpdate(msg.cards);
      if (msg.action === 'spotlight-in') handleSpotlightIn(msg);
      if (msg.action === 'spotlight-out') handleSpotlightOut(msg);
    } catch (e) {
      console.error('Invalid message', e);
    }
  };
  ws.onclose = () => setTimeout(connectWS, 2000);
  ws.onerror = () => ws.close();
}

function handleUpdate(cards) {
  for (const num of [1, 2]) {
    const cardData = cards.find(c => c.slot === num);
    if (cardData) {
      showCard(num, cardData);
    } else {
      hideCard(num);
    }
  }
}

function showCard(slotNum, card) {
  clearTimeout(hideTimers[slotNum]);
  const el = els[slotNum];

  el.classList.remove('spotlight');
  el.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
  el.style.left = card.x + '%';
  el.style.top = card.y + '%';
  el.style.width = card.size + '%';

  const img = el.querySelector('.card-image');

  const preload = new Image();
  preload.onload = () => {
    img.src = card.image;
    el.classList.remove('hiding');
    void el.offsetWidth;
    el.classList.add('visible');
  };
  preload.src = card.image;
}

function hideCard(slotNum) {
  const el = els[slotNum];
  if (!el.classList.contains('visible')) return;
  el.classList.remove('visible', 'spotlight');
  el.classList.add('hiding');
  el.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
  hideTimers[slotNum] = setTimeout(() => {
    el.classList.remove('hiding');
  }, 500);
}

function handleSpotlightIn(msg) {
  const slotNum = msg.slot;
  const el = els[slotNum];

  clearTimeout(hideTimers[slotNum]);

  const img = el.querySelector('.card-image');
  const alreadyVisible = msg.fromSlot && el.classList.contains('visible');

  const preload = new Image();
  preload.onload = () => {
    img.src = msg.image;

    if (alreadyVisible) {
      // Card already on screen: animate from its current slot position
      el.classList.remove('hiding');
      void el.offsetWidth;
      el.style.transition = 'all 0.6s cubic-bezier(0.25, 0.1, 0.25, 1)';
      el.style.left = '50%';
      el.style.top = '50%';
      el.style.width = '30%';
      el.classList.add('spotlight');
    } else {
      // Card not on screen: slide in from off-screen
      const fromLeft = msg.x < 50;
      el.style.transition = 'none';
      el.style.left = fromLeft ? '-35%' : '135%';
      el.style.top = '50%';
      el.style.width = '30%';
      el.classList.remove('hiding', 'visible', 'spotlight');

      void el.offsetWidth;

      el.style.transition = 'all 0.6s cubic-bezier(0.25, 0.1, 0.25, 1)';
      el.style.left = '50%';
      el.classList.add('visible', 'spotlight');
    }
  };
  preload.src = msg.image;
}

function handleSpotlightOut(msg) {
  const slotNum = msg.slot;
  const el = els[slotNum];

  // Animate from center to slot position
  el.style.transition = 'all 0.8s cubic-bezier(0.25, 0.1, 0.25, 1)';
  el.classList.remove('spotlight');
  el.style.left = msg.x + '%';
  el.style.top = msg.y + '%';
  el.style.width = msg.size + '%';
}

connectWS();
