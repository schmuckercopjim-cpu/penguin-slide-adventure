// Die 14 weiteren Strecken. Jede hat eigene Bausteine, eigenen Rhythmus und eigene Überraschungen.
import { compose } from './compose.js';

// ------------------------------------------------------------------ SAFARI
export const safari2 = compose({ id: 'safari-2', theme: 'safari', look: 'noon', seed: 12, space: 23, speed: [18, 26], hills: { a: 3, b: 12 }, path: [[180, 48, .12], [160, -56, .13], [120, 0, .22], [200, -44, .12], [180, 58, .12]] }, (b) => b
  .go(34).cross('gnu', 5, 4.2).go(22, 2.4).low('log').giraffe().kick(0, 'star').cross('zebra', 6, 4.4, 15).go(24)
  .hint('elephants').herd(3).item('diamond', 0, 1, 12).go(20).jump(13).item('magnet', 0).go(26).cross('gnu', 7, 4.6, 14).cp()
  .slalom(4, ['mound', 'rock']).giraffe().giraffe().low('log', 5, -2.6).cross('weed', 5, 6, 15).chest(-6.6).herd(3).item('shield', 0).go(20)
  .kick(-2.6, 'star').cross('zebra', 8, 5, 13).cp().jump(15, 2.5).go(20).slalom(3, ['rock', 'mound']).item('double', 0).herd(2).item('star', 2.6, 1, 8).giraffe().cross('gnu', 6, 5.2, 13).low('log').low('log').jump(16, 2.6).go(30));

export const safari3 = compose({ id: 'safari-3', theme: 'safari', look: 'canyon', seed: 5, space: 21, speed: [19, 28], hills: { a: 26, b: 18 }, path: [[150, 60, .14], [150, -64, .15], [140, 52, .2], [110, 0, .3], [160, -50, .14]] }, (b) => b
  .go(30).slalom(4, ['rock', 'mound']).hint('lion').low('lion', 3.4, -2.4).low('lion', 3.4, 2.4).jump(13).roll('boulder', 4, 9).go(20).gate(['rock'], 2.2).gate(['rock'], -2.2)
  .hint('bridge').bridge([[34, 0, 5]], 'rock').item('diamond', 0, 1, 34).low('lion', 10).drop('dropRock', 4).kick(2.4, 'star').cp()
  .tube(120, 7, 'rock', (q) => q.ob('spire', 0, {}, 20).spiral(2).ob('spire', -4, {}, 0).ob('spire', 4, {}, 22).item('star', 6.4, 1))
  .go(18).jump(16, 2.6).slalom(4, ['rock', 'mound'], 1.8).roll('boulder', 5, 10).item('shield', 0).low('log').low('lion', 10).bridge([[18, -2, 4.4], [16, 1.4, 4.4], [18, -1, 4.2]], 'rock').cp()
  .item('magnet', 0).go(24).drop('dropRock', 5).chest(6.6).gates([0, 2.2, -2.2], ['rock']).jump(17, 2.7).cross('weed', 5, 7, 14).item('star', 0, 1.2).low('lion', 10).roll('boulder', 4, 11).jump(15).go(28));

// ------------------------------------------------------------------ ICE MOUNTAIN
export const ice1 = compose({ id: 'ice-1', theme: 'ice', seed: 3, space: 24, speed: [19, 27], hills: { a: 16, b: 30 }, path: [[200, 46, .13], [140, 0, .24], [200, -56, .13], [170, 40, .14]] }, (b) => b
  .go(34).slalom(3, ['rock', 'snowman']).low('drift').go(20, -2.4).slalom(3, ['shard', 'rock']).kick(0, 'star').hint('duck').duck('icicles').low('drift', 5, 2.6)
  .roll('snowball', 4, 9).jump(14, 2.4).item('magnet', 0).go(30).slalom(4, ['snowman', 'shard']).cp()
  .tube(130, 7, 'ice', (q) => q.spiral(4).item('star', -6.4, 1, 20)).duck('icicles').low('drift').gate(['shard'], 0).cross('snowball', 4, 6).item('diamond', 2.6)
  .go(20).jump(20, 2.9).slalom(3, ['rock', 'shard']).chest(6.6).kick(2.4, 'star').cp().roll('snowball', 5, 10).item('shield', 0).duck('icicles').duck('icicles').low('drift').gates([2.2, -2.2], ['shard', 'rock']).jump(16, 2.6).go(30));

export const ice2 = compose({ id: 'ice-2', theme: 'ice', look: 'dusk', seed: 9, space: 22, speed: [20, 28], hills: { a: 24, b: 34 }, path: [[190, -56, .14], [190, 60, .14], [130, 0, .24], [190, -48, .15]] }, (b) => b
  .go(30).slalom(2, ['shard']).tube(170, 7, 'ice', (q) => q.ob('shard', 0, {}, 20).spiral(2).ob('shard', -3, {}, 0).ob('shard', 3, {}, 22).item('star', 6.4, 1).spiral(2, -1).ob('shard', 0, {}, 12))
  .duck('icicles').low('drift').hint('bridge').bridge([[30, 0, 4.6]], 'ice').drop('icicleDrop', 4).kick(-2.4, 'star').cp()
  .tube(210, 6.5, 'ice', (q) => q.hint('ring').ring(3, 4, .8).item('diamond', 0, 1).spiral(2).ring(2, 5, 1)).go(20).jump(18, 2.8).item('shield', 0).slalom(4, ['shard', 'rock'], 1.8)
  .bridge([[18, -2.2, 4.2], [18, 1.6, 4.2], [18, -1.6, 4.2], [14, 1, 4.2]], 'ice').chest(-6.6).duck('icicles').low('drift').duck('icicles').cp()
  .tube(150, 6.5, 'ice', (q) => q.ob('shard', 0, {}, 18).ob('shard', 4.5, {}, 0).ob('shard', -4.5, {}, 20).item('star', -6.4, 1).ob('shard', 0, {}, 20).ring(2, 4, 1.1)).item('double', 0).drop('icicleDrop', 5).gates([0, 2.2], ['shard']).jump(20, 3).go(30));

export const ice3 = compose({ id: 'ice-3', theme: 'ice', look: 'storm', seed: 21, space: 20, speed: [21, 30], hills: { a: 30, b: 40 }, path: [[170, 50, .18], [150, -54, .2], [160, 0, .32], [170, 46, .2], [150, -40, .22]] }, (b) => b
  .go(26).slalom(3, ['rock', 'shard']).hint('avalanche').zone('chase', (q) => q.roll('snowball', 8, 10, 15).low('drift').roll('snowball', 5, 11, 14)).jump(18, 2.8).item('star', 0, 1).go(20)
  .bridge([[16, -1.5, 4], [16, 1.5, 4], [16, -1.5, 4]], 'ice').duck('icicles').gates([2.2, -2.2, 0], ['shard', 'rock']).item('shield', 0).kick(0, 'diamond').cp()
  .zone('chase', (q) => q.cross('snowball', 8, 7, 14).low('drift').low('drift').roll('snowball', 6, 11, 14)).item('magnet', 0).jump(22, 3.1).tube(130, 6.5, 'ice', (q) => q.ring(3, 5, 1.1).item('star', 6, 1))
  .drop('icicleDrop', 5).chest(6.6).low('drift').duck('icicles').cp().zone('chase', (q) => q.roll('snowball', 7, 12, 13).gate(['shard'], 0).cross('snowball', 6, 7.5, 13)).item('double', 0).bridge([[20, 0, 3.8], [18, 0, 5, 1.3, .6]], 'ice').kick(2.2, 'star').jump(24, 3.2).go(26));

// ------------------------------------------------------------------ WINTER CITY (alles zusammenhängend gebaut)
const roof = (b, fn) => b.zone('roof', fn), room = (b, k, fn, h) => b.zone(k, fn, h);
export const city1 = compose({ id: 'city-1', theme: 'city', flat: true, seed: 4, space: 22, speed: [18, 26], path: [[190, 40, .12], [190, -46, .13], [120, 0, .18], [180, -34, .12], [180, 44, .13]] }, (b) => {
  roof(b, (q) => q.go(30).slalom(4, ['chimney', 'tank']).low('barrier', 5, -2.4).kick(0, 'star').slalom(2, ['chimney']).jump(12));
  roof(b, (q) => q.gate(['chimney'], 2.2).low('pipelow').duck('pipebar').gate(['chimney'], -2.2).item('magnet', 0).go(20).jump(14, 2.4));
  roof(b, (q) => q.slalom(3, ['tank', 'chimney']).hint('bridge').bridge([[24, 0, 4.6]], 'plank').item('diamond', 0, 1, 34).low('barrier').cp());
  roof(b, (q) => q.kick(2.4, 'star').slalom(3, ['chimney', 'snowman']).duck('pipebar').low('pipelow'));
  room(b, 'loft', (q) => q.hint('indoor').low('sofa', 4.4, -2.6).gate(['plant', 'cabinet'], 0).low('sofa', 10).duck('table', 7).item('shield', 0).slalom(2, ['cabinet', 'plant']));
  roof(b, (q) => q.go(24).jump(15, 2.5).gates([0, -2.2], ['chimney']).chest(6.2).cp().swing('tank', 2, 3, 1).bridge([[16, -2, 4.4], [16, 1.6, 4.4]], 'plank').item('star', 0, 1).low('pipelow').jump(16, 2.6));
  b.zone('street', (q) => q.go(24).cross('car', 3, 5, 24).slalom(3, ['snowman', 'barrel']).low('barrier').go(26));
});
export const city2 = compose({ id: 'city-2', theme: 'city', look: 'evening', flat: true, seed: 8, space: 20, speed: [18, 26], path: [[150, 30, .12], [150, -34, .12], [150, 36, .13], [150, -30, .12]] }, (b) => {
  roof(b, (q) => q.go(28).slalom(3, ['chimney']).low('pipelow').go(16));
  room(b, 'living', (q) => q.hint('indoor').low('sofa', 4.6, 2.4).slalom(3, ['plant', 'cabinet']).low('sofa', 10).duck('table', 8).item('star', 0, .6, 20).gate(['cabinet'], -2.2));
  room(b, 'kitchen', (q) => q.duck('table', 9).slalom(3, ['cabinet', 'barrel']).low('crates').gate(['cabinet'], 2.2).item('magnet', 0));
  room(b, 'stairs', (q) => q.go(26).slalom(2, ['plant']).go(12)); b.cp();
  room(b, 'loft', (q) => q.kick(0, 'star').low('sofa', 10).slalom(4, ['plant', 'cabinet'], 1.8).duck('table', 7).low('sofa', 4.6, -2.4).low('sofa', 4.6, 2.4).chest(6.2));
  room(b, 'vent', (q) => q.hint('vent').go(20).low('pipelow', 7).duck('pipebar', 8).low('pipelow', 7).item('diamond', 0).duck('pipebar', 8).go(12), 3);
  room(b, 'living', (q) => q.gates([0, 2.2, -2.2], ['cabinet', 'plant']).low('sofa', 10).duck('table', 8).item('shield', 0));
  room(b, 'stairs', (q) => q.go(30)); b.cp();
  room(b, 'kitchen', (q) => q.low('crates').duck('table', 9).gates([2.2, -2.2], ['cabinet']).item('star', -2.2, 1, 12));
  roof(b, (q) => q.go(20).jump(15, 2.5).slalom(3, ['chimney', 'tank']).item('double', 0).jump(16, 2.6));
  b.zone('street', (q) => q.cross('car', 3, 5.5, 22).slalom(2, ['snowman']).low('barrier').go(26));
});
export const city3 = compose({ id: 'city-3', theme: 'city', look: 'night', flat: true, seed: 15, space: 19, speed: [19, 28], path: [[150, -40, .14], [150, 46, .15], [120, 0, .22], [150, -46, .14]] }, (b) => {
  roof(b, (q) => q.go(24).slalom(3, ['chimney', 'tank'], 1.8).jump(15, 2.5).gates([0, 2.2], ['chimney']).low('pipelow'));
  room(b, 'living', (q) => q.low('sofa', 10).duck('table', 8).gates([-2.2, 2.2], ['cabinet', 'plant']).item('magnet', 0));
  room(b, 'vent', (q) => q.go(16).duck('pipebar', 8).low('pipelow', 7).duck('pipebar', 8).low('pipelow', 7).go(8), 3);
  b.zone('sewer', (q) => { q.cp(); q.tube(190, 6.5, 'sewer', (z) => z.hint('ring').ob('barrel', 0, {}, 18).spiral(2).ring(2, 4, .9).item('star', 6, 1).ob('barrel', -3, {}, 0).ob('barrel', 3, {}, 20)); q.low('crates').bridge([[18, 0, 4.2], [16, 0, 4.4, 2, .8], [16, 1, 4.2]], 'metal').duck('pipebar').item('diamond', 0);
    q.tube(170, 6, 'sewer', (z) => z.ring(3, 4.5, 1.1).item('star', -5.8, 1).ob('barrel', 0, {}, 18).ob('barrel', 4, {}, 0).ob('barrel', -4, {}, 14)); q.cp(); q.low('crates').duck('pipebar').chest(-6.2).slalom(3, ['valve', 'barrel']).go(10); });
  b.zone('street', (q) => q.hint('street').cross('car', 5, 6, 20).item('shield', 0).slalom(3, ['snowman', 'barrel'], 1.8).low('barrier').kick(0, 'star').low('barrier').cross('car', 4, 6.5, 19).gates([2.2, -2.2, 0], ['snowman', 'barrel']).low('barrier').go(24));
});

// ------------------------------------------------------------------ VOLCANO
const V = { theme: 'volcano', channel: 'lava', depth: 7, hills: { a: 12, b: 26 } };
export const volcano1 = compose({ ...V, id: 'volcano-1', seed: 6, space: 21, speed: [19, 27], path: [[180, 50, .13], [170, -54, .14], [130, 0, .24], [180, 44, .13]] }, (b) => b
  .go(30).slalom(3, ['rock', 'pillar']).hint('lava').low('crack').slalom(3, ['geyser', 'rock']).jump(14, 2.4).item('star', 0, 1).low('crack').kick(0, 'diamond').roll('boulder', 4, 9)
  .bridge([[28, 0, 4.6]], 'rock').item('magnet', 0).gates([2.2, -2.2], ['rock', 'geyser']).cp().low('crack').low('crack').slalom(4, ['geyser']).duck('beam').jump(17, 2.7).chest(6.6)
  .bridge([[16, -2, 4.2], [16, 2, 4.2], [16, -1, 4.2]], 'rock').kick(-2.4, 'star').cross('boulder', 4, 6, 17).item('shield', 0).cp().gates([0, -2.2, 2.2], ['geyser', 'rock']).low('crack').jump(18, 2.8).kick(2.4, 'star').slalom(3, ['geyser', 'pillar'], 1.8).jump(16, 2.6).go(28));

export const volcano2 = compose({ ...V, id: 'volcano-2', look: 'jungle', seed: 11, space: 20, speed: [19, 28], path: [[170, -46, .13], [170, 52, .14], [120, 0, .2], [160, -50, .14]] }, (b) => b
  .go(28).slalom(2, ['idol']).zone('temple', (q) => q.duck('beam').gates([0, 2.2], ['pillar']).hint('swing').swing('pillar', 3, 3.2, 1.2).low('rubble').duck('beam').item('star', 0, 1)).jump(15, 2.5).low('crack')
  .hint('platform').bridge([[14, 0, 5], [16, 0, 4.8, 2.4, .7], [14, 0, 5]], 'temple').item('diamond', 0, 1, 34).slalom(3, ['geyser', 'idol']).cp()
  .zone('temple', (q) => q.swing('pillar', 4, 3.4, 1.4).low('rubble').duck('beam').low('rubble').gate(['idol'], -2.2).item('magnet', 0)).tube(110, 7, 'temple', (q) => q.ob('spire', 0, {}, 18).spiral(2).item('star', 6.4, 1).ob('spire', 0, {}, 14))
  .jump(17, 2.7).chest(-6.6).bridge([[15, -1.5, 4.4, 1.6, .8], [15, 1.5, 4.4, 1.6, .8], [15, 0, 4.4, 2, .9]], 'temple').cp().item('shield', 0).zone('temple', (q) => q.gates([2.2, 0, -2.2], ['pillar', 'idol']).swing('pillar', 4, 3.6, 1.5).duck('beam').duck('beam').low('rubble')).low('crack').kick(0, 'star').jump(18, 2.8).go(26));

export const volcano3 = compose({ ...V, id: 'volcano-3', look: 'eruption', seed: 17, space: 18.5, speed: [21, 30], path: [[150, 50, .18], [150, -54, .2], [150, 0, .32], [150, 48, .2], [140, -44, .2]] }, (b) => b
  .go(24).slalom(3, ['geyser', 'rock'], 1.8).hint('eruption').zone('chase', (q) => q.drop('bomb', 7, 15).low('crack').drop('bomb', 5, 14)).jump(18, 2.8).item('star', 0, 1).bridge([[16, -1.6, 4], [16, 1.6, 4], [14, 0, 4]], 'rock').roll('boulder', 5, 11, 14).item('shield', 0).cp()
  .zone('temple', (q) => q.swing('pillar', 4, 3.6, 1.6).duck('beam').low('rubble').gate(['pillar'], 2.2)).low('crack').low('crack').zone('chase', (q) => q.drop('bomb', 6, 14).cross('boulder', 5, 7, 14).drop('bomb', 5, 14)).item('magnet', 0).jump(22, 3).bridge([[16, 0, 4.4, 2.2, .9], [16, 0, 4.4, 2.2, .9]], 'rock').kick(0, 'star').chest(6.6).cp()
  .gates([0, 2.2, -2.2, 0], ['geyser']).item('double', 0).zone('chase', (q) => q.roll('boulder', 6, 12, 13).drop('bomb', 6, 14)).low('crack').jump(22, 3.1).item('star', 0, 1).slalom(4, ['geyser', 'rock'], 1.8).jump(24, 3.2).go(24));

// ------------------------------------------------------------------ UNDERGROUND
const U = { theme: 'under', channel: 'water', depth: 9, hills: { a: 2, b: 5 } };
export const under1 = compose({ ...U, id: 'under-1', seed: 2, space: 21, speed: [19, 27], path: [[180, 50, .13], [180, -52, .13], [120, 0, .22], [170, 42, .13]] }, (b) => b
  .go(30).slalom(4, ['spire', 'mushroom']).low('log').drop('dropRock', 3).kick(0, 'star').tube(120, 7, 'pipe', (q) => q.spiral(3).ob('valve', 0, {}, 14)).slalom(3, ['mushroom', 'spire']).hint('fall').jump(15, 2.5).item('diamond', 0)
  .hint('whirl').low('whirl', 2.4, -2.4).low('whirl', 2.4, 2.4).gate(['spire'], 0).cp().bridge([[26, 0, 4.6]], 'rock').drop('dropRock', 4).item('magnet', 0).duck('pipebar').low('pipelow').jump(18, 2.8).chest(6.6)
  .tube(150, 6.5, 'pipe', (q) => q.hint('ring').ring(3, 4, .8).item('star', -6, 1).spiral(2)).low('whirl', 2.4, 0).slalom(3, ['spire', 'mushroom']).item('shield', 0).cp().gates([2.2, -2.2], ['spire']).kick(2.4, 'star').bridge([[16, -1.6, 4.4], [16, 1.6, 4.4]], 'rock').duck('pipebar').jump(18, 2.8).go(28));

export const under2 = compose({ ...U, id: 'under-2', look: 'pipes', seed: 14, space: 19, speed: [20, 29], path: [[150, -56, .15], [150, 60, .16], [120, 0, .26], [150, 50, .15], [150, -52, .16]] }, (b) => b
  .go(24).duck('pipebar').low('pipelow').tube(200, 6, 'pipe', (q) => q.ring(3, 4.5, 1).spiral(2).item('star', 3.4, 1).ring(2, 5, 1.2)).slalom(3, ['valve', 'barrel']).jump(17, 2.7).item('magnet', 0)
  .tube(220, 6.5, 'pipe', (q) => q.ob('valve', 0, {}, 18).ob('valve', 4, {}, 0).ob('valve', -4, {}, 18).ring(3, 5, 1.2).spiral(2).item('diamond', -5.8, 1)).cp().hint('platform').bridge([[14, 0, 4.6], [15, 0, 4.6, 2.4, .9], [15, 0, 4.6, 2.4, .9], [12, 0, 4.6]], 'metal')
  .low('pipelow').duck('pipebar').low('pipelow').item('shield', 0).swing('valve', 3, 3.4, 1.4).tube(180, 6, 'pipe', (q) => q.ring(4, 5, 1.3).item('star', 3.4, 1).spiral(1)).chest(-6.6).jump(20, 3).cp()
  .gates([0, 2.2, -2.2], ['valve', 'barrel']).item('double', 0).tube(180, 6, 'pipe', (q) => q.ob('valve', 0, {}, 16).ring(3, 5.4, 1.5).spiral(1)).kick(0, 'star').duck('pipebar').duck('pipebar').jump(20, 3).go(24));

export const under3 = compose({ ...U, id: 'under-3', look: 'treasure', seed: 19, space: 18, speed: [21, 30], path: [[150, 52, .17], [150, -56, .18], [130, 0, .3], [150, -46, .17], [150, 54, .18]] }, (b) => b
  .go(24).slalom(4, ['spire', 'mushroom'], 1.8).drop('dropRock', 5, 14).jump(20, 2.9).item('star', 0, 1).low('whirl', 2.4, -2.4).low('whirl', 2.4, 2.4).low('whirl', 2.4, 0).bridge([[14, 0, 4.4, 2.2, .9], [14, 0, 4.4, 2.2, .9], [14, 0, 4.4, 2.2, .9]], 'rock').item('shield', 0).cp()
  .tube(180, 6, 'pipe', (q) => q.ring(4, 5, 1.4).item('diamond', 5.6, 1).ob('valve', 0, {}, 14)).swing('spire', 4, 3.4, 1.5).duck('pipebar').low('log').jump(22, 3.1).item('magnet', 0).drop('dropRock', 6, 13).roll('boulder', 5, 12, 14).cp()
  .zone('treasure', (q) => q.go(40, -2, 2).kick(0, 'star').go(40, 2, -2).chest(6.6).gates([0, 2.2], ['idol'])).item('double', 0).bridge([[14, -1.6, 4], [14, 1.6, 4], [14, -1.6, 4], [14, 1.6, 4]], 'rock').tube(150, 6, 'pipe', (q) => q.ring(4, 5.4, 1.5).item('star', -3.4, 1)).gates([2.2, 0, -2.2], ['spire', 'mushroom']).drop('dropRock', 5, 13).jump(24, 3.2).go(24));
