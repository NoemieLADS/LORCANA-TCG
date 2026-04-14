const LORCAST_BASE = 'https://api.lorcast.com/v0';
const LORCANAJSON_FR = 'https://lorcanajson.org/files/current/fr/allCards.json';

// In-memory caches
const searchCache = new Map();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

// French card database (loaded once)
let frCards = null;
let frCardsLoading = null;

async function loadFrenchCards() {
  if (frCards) return frCards;
  if (frCardsLoading) return frCardsLoading;

  frCardsLoading = (async () => {
    console.log('[Lorcana] Chargement de la base FR...');
    const res = await fetch(LORCANAJSON_FR);
    if (!res.ok) throw new Error(`LorcanaJSON error: ${res.status}`);
    const data = await res.json();
    frCards = data.cards.map(card => ({
      id: `fr-${card.setCode}-${card.id}`,
      name: card.name,
      subtitle: card.subtitle || card.version || '',
      fullName: card.fullName || card.name,
      type: card.type || '',
      cost: card.cost,
      inkwell: card.inkwell,
      color: card.color || '',
      set: card.setName || '',
      rarity: card.rarity || '',
      image_small: card.images?.thumbnail || '',
      image_normal: card.images?.full || '',
      image_large: card.images?.full || '',
    }));
    console.log(`[Lorcana] Base FR chargee: ${frCards.length} cartes`);
    return frCards;
  })();

  return frCardsLoading;
}

async function searchFR(query) {
  const cards = await loadFrenchCards();
  const q = query.toLowerCase().trim();
  return cards.filter(card =>
    card.name.toLowerCase().includes(q) ||
    card.subtitle.toLowerCase().includes(q) ||
    card.fullName.toLowerCase().includes(q)
  ).slice(0, 40);
}

async function searchEN(query) {
  const url = `${LORCAST_BASE}/cards/search?q=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Lorcast API error: ${res.status}`);

  const data = await res.json();
  const digital = (c) => c.image_uris?.digital || {};
  return (data.results || []).map(card => ({
    id: card.id,
    name: card.name,
    subtitle: card.version || '',
    fullName: `${card.name}${card.version ? ' - ' + card.version : ''}`,
    type: card.type || '',
    cost: card.cost,
    inkwell: card.inkwell,
    color: card.ink || '',
    set: card.set?.name || '',
    rarity: card.rarity || '',
    image_small: digital(card).small || '',
    image_normal: digital(card).normal || '',
    image_large: digital(card).large || '',
  }));
}

async function search(query, lang = 'en') {
  const key = `${lang}:${query.toLowerCase().trim()}`;

  const cached = searchCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.results;
  }

  const results = lang === 'fr' ? await searchFR(query) : await searchEN(query);
  searchCache.set(key, { results, timestamp: Date.now() });
  return results;
}

// Pre-load French cards on startup
loadFrenchCards().catch(err => console.error('[Lorcana] Erreur chargement FR:', err.message));

module.exports = { search };
