import { approach, clamp } from './physics.mjs';

// The original longitudinal coordinate is retained for lesson, bridge and
// checkpoint IDs. Cross-trail distances are in metres. Only the 3D run owns
// these copies; custom packs and classic worlds remain immutable templates.
export const DEPTH = 30;
export const HEIGHT = 54;
export const EDGE = 3.05;
export const altitude = y => (600 - y) / HEIGHT;
export const centre = d => 3.4 * Math.sin(d * .095) + 1.4 * Math.cos(d * .158);
export const inLane = (p, item) => item.lane == null || Math.abs(p.lane - item.lane) <= item.radius;

export function spatialRoute(template) {
  const world = structuredClone(template);
  const stones = world.platforms.filter(p => p.type === 'stone');
  const highSide = x => x < 1200 || x > 2350 ? -2.36 : 2.36;
  for (const p of world.platforms) {
    if (p.type === 'stone' || p.type === 'bounce') {
      p.lane = highSide(p.x);
      p.radius = p.type === 'stone' ? 1.18 : .94;
    }
  }
  for (const coin of world.coins) {
    const stone = stones.find(s => coin.x >= s.x-14 && coin.x <= s.x+s.w+14 && Math.abs(s.y-coin.y-44)<24);
    coin.lane = stone?.lane ?? (coin.x<320 ? .85+(coin.x-150)*.006 : 0);
    coin.radius = coin.x<320 ? 1.44 : 1.04;
    if (!stone && coin.y >= 510) coin.y = 555;
  }
  world.enemies.forEach((enemy,i) => {
    enemy.lane = i % 2 ? -1.1 : 1.15;
    enemy.radius = .77;
  });
  world.hazards.forEach((hazard,i) => {
    hazard.lane = [0,-1.8,1.6][i%3];
    hazard.radius = 1.36;
  });
  if (world.waterwheel) {
    for (const item of ['lift','loft','prize']) {
      Object.assign(world.waterwheel[item], {lane:1.8, radius:1.32});
    }
  }
  if (world.sentenceBridge) {
    // Keep the paper hunt legible against the coins on the approach.
    world.coins = world.coins.filter(c=>c.x>855 || (c.x>230 && c.x<335) || c.x===720);
    for(const coin of world.coins)if(coin.x<335)coin.lane=-1.96;
    for (const tile of world.sentenceBridge.tiles) {
      tile.lane = tile.y < 500 ? -1.2 : 1.2;
      tile.radius = 1.6;
    }
  }
  return world;
}

export function steer(p, input, dt) {
  const axis = Number(!!input.east) - Number(!!input.west);
  const grip=p.ice&&p.grounded?(axis?22:14):(axis?41:58);
  p.strafe = approach(p.strafe, axis * 6.3, grip * dt);
  p.lane = clamp(p.lane + p.strafe * dt, -EDGE, EDGE);
  if (Math.abs(p.lane) === EDGE) p.strafe = 0;
}

export function stopAtGate(p, world, learned, fromX=-Infinity) {
  const gate = world.shrines.find(g => !learned.has(g.lessonId)&&g.x>fromX+p.w/2);
  if (gate && p.x + p.w/2 > gate.x - 55) {
    p.x = gate.x - 55 - p.w/2;
    p.vx = 0;
    p.dashTimer = 0;
  }
}
