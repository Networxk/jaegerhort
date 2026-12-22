// Jahresfeste nach dem echten Kalender: jeden Tag ein Geschenk, das zehnte bringt einen Begleiter und eine Dekoration,
// die es nur auf diesem Fest gibt. Jedes Jahr wieder – der Begleiter lässt sich dann mit dem alten verschmelzen.
// Felder: from/to [Monat, Tag] (to zählt noch mit), spot (steht im Dorf), particles (ui/panels/festival.js, CSS .fest-…),
//   bonus (Schlüssel siehe systems/bonuses.js), gifts: Belohnungen 1–10 (Ressourcen wachsen mit dem Fortschritt), later: danach täglich
const GIFTS = (companion, decor) => [
  { resources: { coins: 400 }, chests: { jagd: 1 } },
  { resources: { potions: 3, herbs: 120 } },
  { marks: 3 },
  { chests: { jagd: 3 } },
  { chests: { aeltesten: 1 }, marks: 2 },
  { resources: { coins: 900, ore: 120 } },
  { randomStat: 3 },
  { chests: { aeltesten: 2 } },
  { marks: 6, mats: { alphaklaue: 3 } },
  { companions: { [companion]: 1 }, decor, chests: { aeltesten: 2 } },
];
const LATER = { chests: { jagd: 1 }, marks: 1 };

export const FESTIVALS = {
  winterfest: {
    name: 'Winterfest', icon: '🎄', from: [12, 20], to: [1, 6], spot: '🎄', particles: 'snow',
    desc: 'Schnee liegt auf den Balken, aus der Garküche riecht es nach Zimt, und unter dem großen Baum wartet jeden Tag ein Geschenk.',
    bonus: { production: 0.1, huntCoins: 0.1 }, bonusText: '+10 % Ertrag im Dorf und +10 % Münzen auf Jagd',
    companion: 'schlitterling', decor: 'rodelschlitten', gifts: GIFTS('schlitterling', 'rodelschlitten'), later: LATER,
  },
  bluetenfest: {
    name: 'Blütenfest', icon: '🌸', from: [3, 20], to: [4, 6], spot: '🌸', particles: 'petals',
    desc: 'Die ersten warmen Tage! Kinder hängen Bänder in die Zweige, und die Jungtiere trauen sich aus dem Wald.',
    bonus: { petFind: 0.5, exploreFinds: 0.2 }, bonusText: 'Jungtiere öfter, +20 % Funde auf Erkundung',
    companion: 'bluetenhase', decor: 'bluetenbogen', gifts: GIFTS('bluetenhase', 'bluetenbogen'), later: LATER,
  },
  sonnwende: {
    name: 'Sonnwendfeuer', icon: '☀️', from: [6, 19], to: [7, 6], spot: '🔥', particles: 'fireflies',
    desc: 'Die kürzesten Nächte des Jahres. Auf dem Hügel brennt das große Feuer, und wer darüber springt, hat ein Jahr lang Jagdglück.',
    bonus: { huntCoins: 0.15, huntLoot: 0.15 }, bonusText: '+15 % Jagd-Münzen, öfter Extrabeute',
    companion: 'sonnenkaefer', decor: 'sonnenrad', gifts: GIFTS('sonnenkaefer', 'sonnenrad'), later: LATER,
  },
  ahnennacht: {
    name: 'Ahnennacht', icon: '🎃', from: [10, 24], to: [11, 10], spot: '🎃', particles: 'leaves',
    desc: 'Laternen weisen den alten Jägern den Weg nach Hause. Man sagt, in diesen Nächten jagen sie mit.',
    bonus: { vetXp: 0.25, vetChest: 0.25 }, bonusText: 'Veteranen: +25 % Erfahrung und öfter Kisten',
    companion: 'nachtflatterer', decor: 'ahnenstein', gifts: GIFTS('nachtflatterer', 'ahnenstein'), later: LATER,
  },
};

// Zeitraum eines Fests, das im Jahr y beginnt
function span(def, y) {
  const wraps = def.to[0] < def.from[0]; // über den Jahreswechsel
  return [new Date(y, def.from[0] - 1, def.from[1]).getTime(), new Date(y + (wraps ? 1 : 0), def.to[0] - 1, def.to[1] + 1).getTime()];
}
// Laufendes Fest: { id, def, startsAt, endsAt, key } oder null
export function festivalOn(ms) {
  const year = new Date(ms).getFullYear();
  for (const [id, def] of Object.entries(FESTIVALS)) for (const y of [year, year - 1]) {
    const [startsAt, endsAt] = span(def, y);
    if (ms >= startsAt && ms < endsAt) return { id, def, startsAt, endsAt, key: `${id}-${y}` };
  }
  return null;
}
export function nextFestival(ms) {
  const year = new Date(ms).getFullYear();
  return Object.entries(FESTIVALS).flatMap(([id, def]) => [year, year + 1].map((y) => ({ id, def, startsAt: span(def, y)[0] })))
    .filter((x) => x.startsAt > ms).sort((a, b) => a.startsAt - b.startsAt)[0] || null;
}
