// Safari Level 1 – „Abfahrt zum Wasserloch“. Reine Daten: s = Meter ab Start, x = Meter nach rechts.
export default {
  id: 'safari-1', theme: 'safari', length: 1760, finish: 1680, speed: [18, 27],
  hills: { a: 5, b: 17 },
  //    s   Kurve   Gefälle
  keys: [[0, 0, .08], [100, 0, .10], [170, .0062, .12], [270, .0062, .12], [330, 0, .10], [380, -.007, .12], [500, -.007, .14],
    [560, 0, .10], [630, 0, .11], [660, 0, .28], [740, 0, .28], [780, 0, .08], [860, .0066, .12], [930, .0066, .12], [960, -.004, .13], [1050, -.0075, .13], [1110, 0, .10],
    [1180, -.0052, .13], [1300, -.0052, .13], [1350, 0, .10], [1400, 0, .10], [1430, .003, .27], [1520, .003, .27], [1570, 0, .07], [1680, 0, .05], [1760, 0, 0]],
  gaps: [{ from: 611, to: 622 }, { from: 1376, to: 1392 }],
  tunnels: [{ from: 950, to: 1075, r: 7 }],
  ramps: [
    { s: 316, len: 7, w: 4.4, h: 1.7, x: 0 },
    { s: 602, len: 9, w: 11, h: 2.2, x: 0, gap: true },
    { s: 694, len: 7, w: 4.2, h: 1.9, x: -2.6 },
    { s: 1257, len: 7, w: 4, h: 1.9, x: 3.2 },
    { s: 1366, len: 10, w: 11, h: 2.6, x: 0, gap: true },
    { s: 1476, len: 8, w: 4.6, h: 2, x: 0 },
  ],
  checkpoints: [545, 1105],
  hints: [[14, 'steer'], [146, 'jump'], [424, 'duck'], [806, 'elephants'], [930, 'tunnel']],
  obstacles: [
    // 1 – Einrollen
    { t: 'rock', s: 92, x: -3 }, { t: 'rock', s: 118, x: 3.2 }, { t: 'mound', s: 142, x: -.4 },
    { t: 'log', s: 172, x: 0, w: 10.6 },
    // 2 – Rechtskurve mit Dornenbüschen
    { t: 'rock', s: 204, x: 2.8, r: 1.3 }, { t: 'mound', s: 228, x: -2.6 }, { t: 'mound', s: 231, x: 2.4 },
    { t: 'weed', s: 258, x: -9, v: 5.2 }, { t: 'rock', s: 286, x: .2 }, { t: 'weed', s: 300, x: 9, v: -5.5 },
    { t: 'rock', s: 319, x: -4.6 }, { t: 'rock', s: 320, x: 4.7 },
    // 3 – Zebras, dann Giraffen
    { t: 'zebra', s: 352, x: -8, v: 3.4 }, { t: 'zebra', s: 366, x: -10, v: 3.6 }, { t: 'zebra', s: 384, x: 9, v: -3.3 },
    { t: 'log', s: 408, x: -2.6, w: 5 },
    { t: 'giraffe', s: 446, x: -7.6, dir: 1 }, { t: 'mound', s: 474, x: 2.9 }, { t: 'giraffe', s: 498, x: 7.6, dir: -1 },
    { t: 'rock', s: 524, x: -2.4 }, { t: 'rock', s: 527, x: 3.4, r: 1.2 },
    // 4 – nach der ersten Schlucht: Steilhang
    { t: 'rock', s: 652, x: 2.6 }, { t: 'mound', s: 670, x: -2.8 }, { t: 'rock', s: 690, x: 2.4, r: 1.3 }, { t: 'weed', s: 722, x: 9, v: -6 },
    { t: 'log', s: 752, x: 0, w: 10.6 }, { t: 'rock', s: 780, x: -3.6 }, { t: 'rock', s: 781, x: 3.8 },
    // 5 – Elefantenherde
    { t: 'elephant', s: 822, x: -3.4, v: .9 }, { t: 'elephant', s: 846, x: 3.6, v: -.8 }, { t: 'elephant', s: 872, x: -3.4, v: .7 }, { t: 'calf', s: 878, x: -6.4, v: .5 },
    { t: 'elephant', s: 900, x: 3.4, v: -.9 },
    // 6 – Tunnel mit Wandfahrt
    { t: 'spire', s: 982, x: 0 }, { t: 'spire', s: 1004, x: -4 }, { t: 'spire', s: 1006, x: 3 }, { t: 'spire', s: 1030, x: 0 }, { t: 'spire', s: 1031.5, x: 2.4 }, { t: 'spire', s: 1056, x: -2.6 },
    // 7 – zurück in der Savanne
    { t: 'log', s: 1142, x: 2.6, w: 5.4 }, { t: 'zebra', s: 1166, x: -9, v: 4.2 }, { t: 'zebra', s: 1176, x: 9, v: -4.2 }, { t: 'mound', s: 1201, x: 0 },
    { t: 'weed', s: 1218, x: 9, v: -6.5 }, { t: 'weed', s: 1232, x: -9, v: 6.5 }, { t: 'rock', s: 1264, x: -2.4, r: 1.3 }, { t: 'rock', s: 1286, x: -3 },
    { t: 'giraffe', s: 1312, x: 7.6, dir: -1 }, { t: 'log', s: 1338, x: 0, w: 10.6 },
    // 8 – große Schlucht, Schlussabfahrt
    { t: 'rock', s: 1426, x: -3.2 }, { t: 'mound', s: 1446, x: 2.8 }, { t: 'weed', s: 1466, x: -9, v: 7 }, { t: 'rock', s: 1478, x: 4.6 }, { t: 'rock', s: 1479, x: -4.6 },
    { t: 'zebra', s: 1530, x: -9, v: 4.4, aim: -2.6 }, { t: 'mound', s: 1552, x: -3 }, { t: 'rock', s: 1572, x: 1.6, r: 1.3 }, { t: 'giraffe', s: 1602, x: -7.6, dir: 1 }, { t: 'log', s: 1634, x: 0, w: 10.6 },
  ],
  // Münzreihen: from, to, x → x2; arc = Bogen in der Luft
  coins: [
    { s: 32, n: 8, x: 0 }, { s: 70, n: 8, x: 2.6 }, { s: 104, n: 6, x: -2.4 }, { s: 164, n: 6, x: 0, arc: 1.7 },
    { s: 196, n: 9, x: -2.5, x2: 0 }, { s: 264, n: 7, x: -2.8, x2: 2.8 }, { s: 322, n: 7, x: 0, arc: 3.1, base: 1.4 },
    { s: 396, n: 8, x: 2.6 }, { s: 440, n: 5, x: 2.4 }, { s: 480, n: 8, x: -2.4 }, { s: 575, n: 8, x: 0 }, { s: 611, n: 7, x: 0, arc: 3.2, base: 2.2 },
    { s: 656, n: 8, x: -2.6, x2: 2.8 }, { s: 701, n: 7, x: -2.6, arc: 3, base: 1.7 }, { s: 744, n: 6, x: 0, arc: 1.7 }, { s: 790, n: 7, x: 0 },
    { s: 834, n: 5, x: -1.5 }, { s: 884, n: 6, x: 0 }, { s: 914, n: 7, x: 0 }, { s: 958, n: 9, x: 0, x2: 6 }, { s: 984, n: 9, x: 6, x2: -.4 }, { s: 1012, n: 9, x: -2, x2: -6 }, { s: 1036, n: 9, x: -6, x2: 1 },
    { s: 1084, n: 8, x: 0 }, { s: 1122, n: 7, x: -2.6 }, { s: 1204, n: 6, x: 3 }, { s: 1264, n: 7, x: 3.2, arc: 3, base: 1.7 }, { s: 1296, n: 8, x: 1, x2: -2 },
    { s: 1346, n: 8, x: 0 }, { s: 1376, n: 9, x: 0, arc: 4, base: 2.6 }, { s: 1408, n: 7, x: 2.4 }, { s: 1452, n: 7, x: -2.6, x2: 0 }, { s: 1484, n: 9, x: 0, arc: 3.6, base: 1.8 },
    { s: 1536, n: 7, x: 2.6 }, { s: 1578, n: 7, x: -2.4 }, { s: 1626, n: 6, x: 0, arc: 1.7 }, { s: 1650, n: 9, x: 0 },
  ],
  items: [
    { t: 'star', s: 328, x: 0, h: 4 }, { t: 'star', s: 1018, x: -5.2, h: 1 }, { t: 'star', s: 1486, x: 0, h: 4.8 },
    { t: 'diamond', s: 231, x: 0, h: 1 }, { t: 'diamond', s: 822, x: -3.4, h: .9, elephant: 0 }, { t: 'diamond', s: 1175, x: 4.5, h: 1 }, { t: 'diamond', s: 1603, x: 3.6, h: .7 },
    { t: 'magnet', s: 640, x: 0, h: 1 }, { t: 'shield', s: 800, x: 3.4, h: 1 }, { t: 'double', s: 1112, x: 0, h: 1 },
    { t: 'chest', s: 1290, x: 6.6, h: 0 },
  ],
};
