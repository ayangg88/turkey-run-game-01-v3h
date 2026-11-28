// Drawing only: the world's state in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred. All art is hand-drawn vector
// shapes in canvas code: a chunky turkey with a fan of feathers, a comic
// farmer with a flat cap and a net, and warm zone palettes.
import { FIELD, FONT, PALETTE, PLAYER } from './config.js';
import { hazardBox } from './hazards.js';

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${size}:${weight || ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight || ''} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function zonePalette(zoneIndex) {
    if (zoneIndex === 0) return PALETTE.farm;
    if (zoneIndex === 1) return PALETTE.barn;
    if (zoneIndex === 2) return PALETTE.kitchen;
    return PALETTE.woods;
  }

  function drawBackground(state, pal) {
    const g = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    g.addColorStop(0, pal.skyTop);
    g.addColorStop(0.55, pal.skyMid);
    g.addColorStop(1, pal.skyLow);
    context.fillStyle = g;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Sun or moon.
    context.fillStyle = pal.sun;
    context.globalAlpha = 0.9;
    context.beginPath();
    context.arc(1060, 110, 52, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 0.25;
    context.beginPath();
    context.arc(1060, 110, 78, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    // Rolling hills, parallax by distance scrolled.
    const off = (state.scroll * 0.12) % 640;
    context.fillStyle = pal.hillFar;
    context.beginPath();
    context.moveTo(-off, FIELD.groundY);
    for (let x = -off; x < FIELD.width + 640; x += 320) {
      context.quadraticCurveTo(x + 160, FIELD.groundY - 120, x + 320, FIELD.groundY);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
    const off2 = (state.scroll * 0.3) % 480;
    context.fillStyle = pal.hillNear;
    context.beginPath();
    context.moveTo(-off2, FIELD.groundY);
    for (let x = -off2; x < FIELD.width + 480; x += 240) {
      context.quadraticCurveTo(x + 120, FIELD.groundY - 62, x + 240, FIELD.groundY);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
    // Ground.
    context.fillStyle = pal.groundTop;
    context.fillRect(0, FIELD.groundY, FIELD.width, 10);
    context.fillStyle = pal.ground;
    context.fillRect(0, FIELD.groundY + 10, FIELD.width, FIELD.height - FIELD.groundY - 10);
    // Scrub dashes rushing past on the ground.
    context.fillStyle = pal.fence;
    const off3 = state.scroll % 90;
    for (let x = -off3; x < FIELD.width; x += 90) {
      context.fillRect(x, FIELD.groundY + 52, 46, 6);
    }
  }

  // Farmer Bram: flat cap, red shirt, blue overalls, and a big net.
  // He bobs as he runs; when lunging he leans forward, net out.
  function drawFarmer(f, pal) {
    const x = f.x;
    const y = f.y;
    const bob = Math.sin(f.bob) * 3;
    const lunge = f.state === 'lunge';
    context.save();
    context.translate(x, y + bob);
    if (lunge) context.rotate(0.12);
    // Legs.
    context.strokeStyle = '#2b2118';
    context.lineWidth = 7;
    const stride = Math.sin(f.bob) * 12;
    context.beginPath();
    context.moveTo(18, 62);
    context.lineTo(18 + stride, 94);
    context.moveTo(34, 62);
    context.lineTo(34 - stride, 94);
    context.stroke();
    // Overalls.
    context.fillStyle = '#33507a';
    roundRect(6, 28, 44, 38, 6);
    context.fill();
    // Shirt.
    context.fillStyle = '#c0392b';
    context.fillRect(4, 30, 48, 14);
    // Arm + net, reaching forward.
    context.strokeStyle = '#e8b48a';
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(44, 38);
    context.lineTo(66, lunge ? 26 : 44);
    context.stroke();
    context.strokeStyle = '#8a6d3b';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(76, lunge ? 24 : 44, 16, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = 'rgba(138,109,59,0.7)';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(60, lunge ? 24 : 44);
    context.lineTo(92, lunge ? 24 : 44);
    context.moveTo(76, (lunge ? 24 : 44) - 16);
    context.lineTo(76, (lunge ? 24 : 44) + 16);
    context.stroke();
    // Head + cap + moustache.
    context.fillStyle = '#e8b48a';
    context.beginPath();
    context.arc(28, 16, 15, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#2e5d34';
    context.beginPath();
    context.arc(28, 8, 15, Math.PI, 0);
    context.fill();
    context.fillRect(12, 6, 34, 5);
    context.fillStyle = '#5b3a1a';
    context.fillRect(20, 24, 16, 4);
    // Angry eyes.
    context.fillStyle = '#1b1b1b';
    context.fillRect(20, 13, 4, 4);
    context.fillRect(32, 13, 4, 4);
    context.restore();
    // A grabbed follower dangles from his net.
    if (f.grabbed) {
      drawTurkey(f.x + 52, f.y + 6, 0.55, true, 0, false, '#8a5a30');
    }
    // "!" when he is about to lunge.
    if (f.state === 'lunge') {
      text('!', f.x + 30, f.y - 18, 44, pal.danger, 'center', '900');
    }
  }

  // A pen: a little fenced yard with a turkey pacing inside until freed.
  function drawPen(pen, pal) {
    const x = pen.x;
    const y = FIELD.groundY;
    context.fillStyle = pal.fence;
    context.fillRect(x, y - 64, 8, 64);
    context.fillRect(x + 104, y - 64, 8, 64);
    context.fillRect(x, y - 64, 112, 8);
    context.fillRect(x, y - 34, 112, 7);
    if (!pen.rescued) {
      const pace = Math.sin(pen.wobble) * 18;
      drawTurkey(x + 30 + pace, y - 62, 0.8, false, 0, false, '#8a5a30');
      text('E — FREE!', x + 56, y - 76, 18, pal.accent, 'center', '800');
    } else {
      context.fillStyle = pal.accent;
      context.fillRect(x + 4, y - 60, 104, 6);
    }
  }

  // A turkey: fan of tail feathers, round body, head, beak, wattle and
  // skinny legs. `panic` widens the eyes; `scale` shrinks followers down
  // the line; `squash` flattens the body on landing; `slide` flattens it
  // into a low sliding blob.
  function drawTurkey(x, y, scale, panic, squash, slide, tint) {
    const w = 64 * scale;
    const h = 78 * scale;
    const cx = x + w / 2;
    const base = y + h;
    const sq = squash > 0 ? 1 - squash * 0.18 : 1;
    const stretch = squash > 0 ? 1 + squash * 0.12 : 1;
    const slideSy = slide ? 0.52 : 1;
    const slideSx = slide ? 1.3 : 1;
    context.save();
    context.translate(cx, base);
    context.scale((1 / Math.sqrt(sq)) * slideSx, sq * stretch * slideSy);
    context.translate(-cx, -base);
    // Tail fan: five feathers, alternating browns and golds.
    const tailColors = ['#8a4b2a', '#b5651d', '#d98e32', '#b5651d', '#8a4b2a'];
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI * 0.5 + (i - 2) * 0.38;
      context.save();
      context.translate(cx - 6, base - h * 0.42);
      context.rotate(angle);
      context.fillStyle = tailColors[i];
      context.beginPath();
      context.ellipse(0, -h * 0.42, w * 0.13, h * 0.46, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // Body.
    context.fillStyle = tint || '#7a4a21';
    context.beginPath();
    context.ellipse(cx, base - h * 0.38, w * 0.34, h * 0.36, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255,255,255,0.14)';
    context.beginPath();
    context.ellipse(cx - 4, base - h * 0.44, w * 0.2, h * 0.18, 0, 0, Math.PI * 2);
    context.fill();
    // Wing.
    context.fillStyle = '#5e3617';
    context.beginPath();
    context.ellipse(cx - 2, base - h * 0.36, w * 0.2, h * 0.22, -0.4, 0, Math.PI * 2);
    context.fill();
    // Legs (hidden while sliding).
    if (!slide) {
      context.strokeStyle = '#e8a33c';
      context.lineWidth = 4 * scale;
      context.beginPath();
      context.moveTo(cx - 8, base - h * 0.06);
      context.lineTo(cx - 10, base + 2);
      context.moveTo(cx + 8, base - h * 0.06);
      context.lineTo(cx + 10, base + 2);
      context.stroke();
    }
    // Head, beak, wattle, eye.
    const hx = cx + w * 0.3;
    const hy = base - h * 0.82;
    context.fillStyle = '#d9a066';
    context.beginPath();
    context.arc(hx, hy, w * 0.16, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#f2c94c';
    context.beginPath();
    context.moveTo(hx + w * 0.1, hy - 2);
    context.lineTo(hx + w * 0.3, hy + 4);
    context.lineTo(hx + w * 0.1, hy + 8);
    context.closePath();
    context.fill();
    context.fillStyle = '#e5534b';
    context.beginPath();
    context.ellipse(hx + w * 0.04, hy + w * 0.14, 4 * scale, 7 * scale, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#fff';
    context.beginPath();
    context.arc(hx + w * 0.05, hy - w * 0.05, panic ? 6 * scale : 4.5 * scale, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#1b1b1b';
    context.beginPath();
    context.arc(hx + w * 0.07, hy - w * 0.05, panic ? 3 * scale : 2.2 * scale, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawHazard(h, pal, isDangerous) {
    const x = h.x;
    const y = h.y;
    const danger = isDangerous(h);
    // Telegraph label above every hazard that can bite.
    if (h.kind !== 'mud') {
      const label = { fence: 'JUMP!', bale: 'JUMP!', cart: 'SLIDE!', beam: 'SLIDE!', pumpkin: 'JUMP!', knife: 'KNIFE!', oven: 'OVEN!', steam: 'STEAM!' }[h.kind];
      const alpha = danger ? 1 : 0.45;
      context.globalAlpha = alpha;
      text(label, x + h.w / 2, y - 12, 19, danger ? pal.danger : pal.muted, 'center', '800');
      context.globalAlpha = 1;
    }
    if (h.kind === 'fence') {
      context.fillStyle = pal.fence;
      context.fillRect(x, y, 6, h.h);
      context.fillRect(x + h.w - 6, y, 6, h.h);
      context.fillRect(x, y, h.w, 7);
      context.fillRect(x, y + 30, h.w, 7);
    } else if (h.kind === 'bale') {
      context.fillStyle = '#c9a227';
      roundRect(x, y, h.w, h.h, 12);
      context.fill();
      context.strokeStyle = '#8a6d1b';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(x + h.w / 2, y + h.h / 2, 20, 0, Math.PI * 2);
      context.stroke();
    } else if (h.kind === 'cart') {
      context.fillStyle = '#7a4a26';
      roundRect(x, y - 62 + 20, h.w, 22, 5);
      context.fill();
      context.fillStyle = '#d9a066';
      context.fillRect(x + 6, y - 62, h.w - 12, 12);
      context.fillStyle = '#3a2a18';
      context.beginPath();
      context.arc(x + 18, y - 8, 12, 0, Math.PI * 2);
      context.arc(x + h.w - 18, y - 8, 12, 0, Math.PI * 2);
      context.fill();
    } else if (h.kind === 'beam') {
      context.fillStyle = '#4a2e18';
      context.fillRect(x, y, h.w, h.h);
      context.fillStyle = pal.danger;
      context.fillRect(x, y + h.h - 6, h.w, 6);
    } else if (h.kind === 'pumpkin') {
      context.save();
      context.translate(x + h.w / 2, y + h.h / 2);
      context.rotate(h.spin);
      context.fillStyle = '#e8722a';
      context.beginPath();
      context.ellipse(0, 0, 30, 26, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#b34a12';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(-10, -24);
      context.quadraticCurveTo(-14, 0, -10, 24);
      context.moveTo(10, -24);
      context.quadraticCurveTo(14, 0, 10, 24);
      context.stroke();
      context.restore();
    } else if (h.kind === 'mud') {
      context.fillStyle = '#5b3a1e';
      context.beginPath();
      context.ellipse(x + h.w / 2, FIELD.groundY - 4, h.w / 2, 9, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#7a5230';
      context.beginPath();
      context.ellipse(x + h.w * 0.3, FIELD.groundY - 5, 18, 4, 0, 0, Math.PI * 2);
      context.ellipse(x + h.w * 0.7, FIELD.groundY - 5, 14, 3, 0, 0, Math.PI * 2);
      context.fill();
    } else if (h.kind === 'knife') {
      // Swinging from a rope: blade drops low when the swing is vertical.
      const swing = Math.sin(h.phase) * 70;
      const px = x + swing;
      context.strokeStyle = '#3a2a18';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(x + 15, 0);
      context.lineTo(px + 13, 70);
      context.stroke();
      context.save();
      context.translate(px + 13, 70);
      context.rotate(Math.sin(h.phase) * 0.35);
      context.fillStyle = '#7a4a26';
      context.fillRect(-5, 0, 10, 34);
      context.fillStyle = danger ? '#e8edf2' : '#9aa3ad';
      context.beginPath();
      context.moveTo(-11, 34);
      context.lineTo(11, 34);
      context.lineTo(0, 150);
      context.closePath();
      context.fill();
      context.restore();
    } else if (h.kind === 'oven') {
      context.fillStyle = '#3d3d4a';
      roundRect(x, y, h.w, h.h, 8);
      context.fill();
      context.fillStyle = '#22222e';
      roundRect(x + 12, y + 18, h.w - 24, 62, 6);
      context.fill();
      if (danger) {
        // Fire bursting out of the door.
        const flick = Math.sin(h.t * 22) * 8;
        context.fillStyle = '#ff6d00';
        context.beginPath();
        context.moveTo(x + 14, y + 80);
        context.quadraticCurveTo(x + h.w / 2 + flick, y - 46, x + h.w - 14, y + 80);
        context.closePath();
        context.fill();
        context.fillStyle = '#ffd23f';
        context.beginPath();
        context.moveTo(x + 26, y + 80);
        context.quadraticCurveTo(x + h.w / 2 - flick, y - 10, x + h.w - 26, y + 80);
        context.closePath();
        context.fill();
      } else {
        context.fillStyle = '#ff9f1c';
        context.beginPath();
        context.arc(x + h.w / 2, y + 48, 10, 0, Math.PI * 2);
        context.fill();
      }
    } else if (h.kind === 'steam') {
      context.fillStyle = '#4a4a55';
      roundRect(x + 8, y + 96, h.w - 16, 54, 10);
      context.fill();
      context.fillStyle = '#6b6b78';
      context.beginPath();
      context.ellipse(x + h.w / 2, y + 96, h.w / 2 - 6, 12, 0, 0, Math.PI * 2);
      context.fill();
      if (danger) {
        context.fillStyle = 'rgba(240,244,255,0.85)';
        for (let i = 0; i < 3; i += 1) {
          const sx = x + 22 + i * 20 + Math.sin(h.t * 6 + i) * 6;
          context.beginPath();
          context.ellipse(sx, y + 50 - ((h.t * 40 + i * 30) % 90), 10, 26, 0, 0, Math.PI * 2);
          context.fill();
        }
      }
    }
  }

  function drawPickup(pk) {
    const bobY = Math.sin(pk.bob) * 3;
    if (pk.kind === 'corn') {
      context.fillStyle = '#f2c94c';
      context.beginPath();
      context.ellipse(pk.x, pk.y + bobY, 12, 18, 0.3, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#7a9e2e';
      context.fillRect(pk.x - 14, pk.y + bobY + 12, 6, 12);
    } else if (pk.kind === 'feather') {
      context.fillStyle = '#eef1f5';
      context.beginPath();
      context.ellipse(pk.x, pk.y + bobY, 9, 18, 0.5, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#8b93a3';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(pk.x, pk.y + bobY - 16);
      context.lineTo(pk.x + 4, pk.y + bobY + 16);
      context.stroke();
    } else {
      // Pie slice: golden crust, red filling.
      context.fillStyle = '#e8a33c';
      context.beginPath();
      context.moveTo(pk.x - 16, pk.y + bobY + 10);
      context.lineTo(pk.x + 16, pk.y + bobY + 10);
      context.lineTo(pk.x + 16, pk.y + bobY - 8);
      context.closePath();
      context.fill();
      context.fillStyle = '#c0392b';
      context.beginPath();
      context.moveTo(pk.x - 12, pk.y + bobY + 6);
      context.lineTo(pk.x + 12, pk.y + bobY + 6);
      context.lineTo(pk.x + 12, pk.y + bobY - 6);
      context.closePath();
      context.fill();
    }
  }

  // Paint the whole field for one frame: background, pens, pickups,
  // hazards, farmer, flock line and Gobble, in that order.
  function drawField(world) {
    const pal = zonePalette(world.state.escaped ? 3 : world.state.zoneIndex);
    drawBackground(world.state, pal);
    for (const pen of world.pens) drawPen(pen, pal);
    for (const pk of world.pickups) drawPickup(pk);
    for (const h of world.hazards.list) drawHazard(h, pal, world.hazards.isDangerous);
    drawFarmer(world.farmer.f, pal);
    // Followers first (behind), then Gobble on top.
    const followers = world.flock.list;
    for (let i = followers.length - 1; i >= 0; i -= 1) {
      const f = followers[i];
      const scale = 0.72 - i * 0.01;
      const pop = 1 + f.pop * 0.35;
      drawTurkey(f.x - 32 * scale * pop, f.y - 8, scale * pop, false, 0, false, '#8a5a30');
    }
    const p = world.player.p;
    const slide = p.sliding > 0;
    const blink = p.invulnerable > 0 && Math.floor(p.invulnerable * 10) % 2 === 0;
    if (!blink) {
      const drawY = slide ? FIELD.groundY - PLAYER.slideHeight : p.y;
      drawTurkey(p.x, drawY, 1, p.facingPanic, p.squash, slide, null);
      if (world.state.shield) {
        context.strokeStyle = 'rgba(180,220,255,0.9)';
        context.lineWidth = 3;
        context.beginPath();
        context.arc(p.x + 32, p.y + 34, 52, 0, Math.PI * 2);
        context.stroke();
      }
    }
    // Hurt flash.
    if (world.state.flash > 0) {
      context.fillStyle = `rgba(239,71,111,${world.state.flash * 0.28})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    // Rescue banner.
    if (world.state.bannerT > 0) {
      context.globalAlpha = Math.min(1, world.state.bannerT);
      text(world.state.banner, FIELD.width / 2, 150, 30, pal.accent, 'center', '900');
      context.globalAlpha = 1;
    }
  }

  function draw(world, screen) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#14101c';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(world);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, drawField, drawTurkey, zonePalette, text, roundRect, ctx: context, view };
}

