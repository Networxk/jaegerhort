// Trupp-Aura der Helden (data/heroes.js → aura). Eigene kleine Datei ohne weitere Abhängigkeiten,
// damit die Jagdberechnung sie nutzen kann, ohne im Kreis zu importieren.
import { CONFIG } from '../config.js';
import { HEROES } from '../data/heroes.js';

export const heroStars = (state, id) => state.heroes?.stars?.[id] || 0;
export const auraScale = (state, id) => 1 + heroStars(state, id) * CONFIG.heroes.auraPerStar;

// Summe einer Aura-Art über alle Helden im Trupp (Liste von Jägern)
export function heroAura(state, hunters, key) {
  let sum = 0;
  for (const h of hunters) {
    const v = h?.hero && HEROES[h.hero]?.aura[key];
    if (v) sum += v * auraScale(state, h.hero);
  }
  return sum;
}
