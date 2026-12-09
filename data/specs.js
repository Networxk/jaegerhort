// Spezialisierungen: ab Jäger-Stufe CONFIG.specs.unlockLevel wählbar (eine pro Jäger, gegen Münzen wechselbar).
// Felder: name, icon, desc, bonus (Schlüssel siehe systems/specs.js)

export const SPECS = {
  klinge:    { name: 'Klingenmeister', icon: '⚔️', desc: '+20 % Angriff.', bonus: { atk: 0.2 } },
  waechter:  { name: 'Wächter', icon: '🛡️', desc: '+30 % Schutz und +20 % Lebenspunkte.', bonus: { def: 0.3, hp: 0.2 } },
  anfuehrer: { name: 'Anführer', icon: '📯', desc: 'Der ganze Jagdtrupp kämpft mit +10 % Angriff.', bonus: { partyAtk: 0.1 } },
  fallen:    { name: 'Fallensteller', icon: '🪤', desc: 'Jede erfolgreiche Jagd mit ihm bringt 1 Beutestück mehr.', bonus: { huntLootRolls: 1 } },
  heiler:    { name: 'Kräuterkundiger', icon: '🌿', desc: 'Heiltränke wirken im Trupp 50 % stärker; im Dorf heilt er doppelt so schnell.', bonus: { heal: 0.5 } },
  faehrte:   { name: 'Fährtensucher', icon: '🧭', desc: 'Erkundungen: +25 % Funde, halber Schaden durch Fallen.', bonus: { exploreFinds: 0.25, trapReduce: 0.5 } },
  handwerk:  { name: 'Meisterhandwerker', icon: '🔨', desc: 'Arbeitet in Räumen und Schmiede 40 % schneller.', bonus: { work: 0.4 } },
};
