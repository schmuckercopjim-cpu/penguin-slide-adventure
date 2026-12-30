// Zentrale Konfiguration. Bei jeder Änderung am Spiel VERSION erhöhen (gleich wie in sw.js).
export const VERSION = '0.4.0';

export const PHYS = {
  step: 1 / 120,        // fester Rechenschritt: bei 36 m/s nur 0,3 m Weg – nichts wird übersprungen
  gravity: 26,
  jump: 9.4,            // Hüpfer ohne Rampe, ca. 1,7 m hoch
  rampBoost: 1.35,
  minSpeed: 15, maxSpeed: 36,
  lateralMax: 17,       // m/s seitlich
  steerRate: 13,        // wie schnell der Pinguin dem Finger folgt
  radius: 0.55, height: 1.45, duckHeight: 0.8, duckTime: 0.75,
};

export const SCORE = { coin: 10, star: 250, diamond: 150, chest: 500, near: 50, perfect: 200, streak: 150, allCoins: 1000, clean: 1000, meter: 1 };

// Schwierigkeit: Leben, Tempo, Punkte. checkpoint = nach dem Game Over ab Checkpoint weiter
export const DIFFS = [
  { id: 'easy', name: 'Leicht', lives: 3, speed: 0.9, mult: 1, checkpoint: true, text: 'Etwas langsamer. Nach dem Game Over geht es ab dem Checkpoint weiter.' },
  { id: 'mid', name: 'Mittel', lives: 2, speed: 1, mult: 1.5, checkpoint: false, text: 'Normales Tempo. Punkte zählen 1,5-fach.' },
  { id: 'hard', name: 'Schwer', lives: 1, speed: 1.12, mult: 2, checkpoint: false, text: 'Schneller und ohne zweite Chance. Punkte zählen doppelt.' },
];

// ready:false = noch nicht gebaut, wird im Menü ehrlich als „in Arbeit“ angezeigt.
export const WORLDS = [
  { id: 'safari', name: 'SAFARI ADVENTURE', sub: 'Savanne im Abendlicht', icon: '🦒', css: 'linear-gradient(#ffb45c,#e8743a 55%,#a5702f)',
    levels: [{ id: 'safari-1', name: 'Abfahrt zum Wasserloch', diff: 1, ready: true }, { id: 'safari-2', name: 'Große Wanderung', diff: 2, ready: true }, { id: 'safari-3', name: 'Schlucht der Löwen', diff: 2, ready: true }] },
  { id: 'ice', name: 'ICE MOUNTAIN', sub: 'Gletscher und Eistunnel', icon: '🏔️', css: 'linear-gradient(#8ec9ff,#cfeaff 60%,#fff)',
    levels: [{ id: 'ice-1', name: 'Gletscherstart', diff: 2, ready: true }, { id: 'ice-2', name: 'Blauer Eistunnel', diff: 3, ready: true }, { id: 'ice-3', name: 'Lawine!', diff: 3, ready: true }] },
  { id: 'city', name: 'WINTER CITY ADVENTURE', sub: 'Dächer, Loft, Kanal', icon: '🏙️', css: 'linear-gradient(#28406e,#5b78ab 60%,#e6eefb)',
    levels: [{ id: 'city-1', name: 'Über den Dächern', diff: 3, ready: true }, { id: 'city-2', name: 'Durchs Wohnzimmer', diff: 3, ready: true }, { id: 'city-3', name: 'Kanalflucht', diff: 4, ready: true }] },
  { id: 'volcano', name: 'VOLCANO ADVENTURE', sub: 'Lava und Tempel', icon: '🌋', css: 'linear-gradient(#3a1f2b,#8f2f1e 60%,#ff8a2b)',
    levels: [{ id: 'volcano-1', name: 'Aschefeld', diff: 4, ready: true }, { id: 'volcano-2', name: 'Tempel der Glut', diff: 4, ready: true }, { id: 'volcano-3', name: 'Ausbruch', diff: 5, ready: true }] },
  { id: 'under', name: 'UNDERGROUND ADVENTURE', sub: 'Höhlen und Rohre', icon: '💎', css: 'linear-gradient(#10243a,#1d5a6e 60%,#46c3b0)',
    levels: [{ id: 'under-1', name: 'Tropfsteinhöhle', diff: 4, ready: true }, { id: 'under-2', name: 'Rohrlabyrinth', diff: 5, ready: true }, { id: 'under-3', name: 'Schatzkammer', diff: 5, ready: true }] },
];
export const ALL_LEVELS = WORLDS.flatMap((w) => w.levels.map((l, i) => ({ ...l, world: w, num: i + 1 })));

export const ACHIEVEMENTS = [
  { id: 'first', name: 'Erste Abfahrt', text: 'Ein Level geschafft' },
  { id: 'clean', name: 'Ohne Kratzer', text: 'Level ohne Zusammenstoß' },
  { id: 'allcoins', name: 'Goldrausch', text: '80 % der Münzen eines Levels' },
  { id: 'stars', name: 'Sternenfänger', text: 'Alle 3 Sterne in einem Level' },
  { id: 'chest', name: 'Schatzsucher', text: 'Versteckten Schatz gefunden' },
  { id: 'elephant', name: 'Elefanten-Rutscher', text: 'Unter einem Elefanten durch' },
];
