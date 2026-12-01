// Drawing for EMBERFALL VALE: procedural canvas art only — every tree, wolf,
// flame and HUD bar is drawn from code, no image or font files. One job: paint
// the world state, the HUD and the screens.
import { TILE, WORLD_W, WORLD_H, WORLD_PX_W, WORLD_PX_H, SLOT_ORDER, ITEM_NAMES, RECIPES, CAMPFIRE_LIGHT, LANTERN_LIGHT } from './config.js';
import { T_GRASS, T_ASH, T_WATER, T_LAVA, T_ROCKGROUND, N_TREE, N_ROCK, N_BUSH, N_MUSHROOM, N_FIBER, B_CAMPFIRE, B_TENT, B_FENCE } from './world.js';
import { hash2 } from './random.js';

const GRASS_SHADES = ['#5d8a4a', '#679452', '#547f42', '#6b9a55'];
const ASH_SHADES = ['#6f6a66', '#7a7470', '#655f5b'];
const WATER_SHADES = ['#2f6f8f', '#357a9e', '#2a6584'];

const SHORT_NAMES = { wood: 'Wood', stone: 'Stone', fiber: 'Fiber', berry: 'Berry', mushroom: 'Mushroom', cooked: 'Cooked', spear: 'Spear', carried: 'Carried' };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  const lightCtx = lightCanvas.getContext('2d');
  let viewW = 0; let viewH = 0;
  let cam = { x: 0, y: 0 };

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    viewW = window.innerWidth; viewH = window.innerHeight;
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    canvas.style.width = `${viewW}px`;
    canvas.style.height = `${viewH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lightCanvas.width = Math.floor(viewW * dpr);
    lightCanvas.height = Math.floor(viewH * dpr);
    lightCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function drawTile(world, tx, ty) {
    const t = world.terrain[ty * WORLD_W + tx];
    const x = tx * TILE; const y = ty * TILE;
    const h = hash2(tx, ty, world.state.seed);
    if (t === T_GRASS) {
      ctx.fillStyle = GRASS_SHADES[Math.floor(h * GRASS_SHADES.length)];
      ctx.fillRect(x, y, TILE, TILE);
      // Patchy ground: occasional darker or sunlit tile so grass is not flat.
      const patch = hash2(tx, ty, world.state.seed + 77);
      if (patch > 0.9) { ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x, y, TILE, TILE); }
      else if (patch < 0.08) { ctx.fillStyle = 'rgba(255,255,190,0.07)'; ctx.fillRect(x, y, TILE, TILE); }
      // Specks of darker grass.
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(x + (h * 20), y + ((h * 47) % 20), 3, 3);
      ctx.fillRect(x + ((h * 31) % 24), y + ((h * 13) % 24), 2, 2);
    } else if (t === T_ASH) {
      ctx.fillStyle = ASH_SHADES[Math.floor(h * ASH_SHADES.length)];
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = 'rgba(255,120,40,0.10)';
      if (h > 0.6) ctx.fillRect(x + 6, y + 8, 5, 3);
    } else if (t === T_WATER) {
      ctx.fillStyle = WATER_SHADES[Math.floor(h * WATER_SHADES.length)];
      ctx.fillRect(x, y, TILE, TILE);
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 10 + h * 8);
      ctx.lineTo(x + 20, y + 10 + h * 8);
      ctx.moveTo(x + 10, y + 22);
      ctx.lineTo(x + 26, y + 22);
      ctx.stroke();
    } else if (t === T_LAVA) {
      ctx.fillStyle = '#3a1c12';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = h > 0.5 ? '#ff5a1f' : '#ff8c2f';
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 16);
      ctx.lineTo(x + 16, y + 6);
      ctx.lineTo(x + 28, y + 16);
      ctx.lineTo(x + 16, y + 26);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#7d7468';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(x + 8, y + 12, 6, 5);
      ctx.fillRect(x + 20, y + 20, 5, 4);
    }
  }

  function drawDecor(d, time) {
    const sway = Math.sin(time * 1.5 + d.phase) * 1;
    if (d.kind === 'flower') {
      ctx.strokeStyle = '#3a7d3a'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + sway, d.y - 8); ctx.stroke();
      ctx.fillStyle = d.color;
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(d.x + sway + Math.cos(a) * 3, d.y - 9 + Math.sin(a) * 3, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath(); ctx.arc(d.x + sway, d.y - 9, 1.8, 0, Math.PI * 2); ctx.fill();
    } else if (d.kind === 'shrub') {
      ctx.fillStyle = '#2f7d3a';
      ctx.beginPath(); ctx.arc(d.x - 8, d.y, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(d.x + 8, d.y - 2, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(d.x, d.y - 9, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = d.variant > 0.5 ? '#e86aa0' : '#ffd76a';
      ctx.beginPath(); ctx.arc(d.x - 6, d.y - 6, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(d.x + 7, d.y - 8, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(d.x + 1, d.y + 1, 2.4, 0, Math.PI * 2); ctx.fill();
    } else if (d.kind === 'boulder') {
      ctx.fillStyle = '#7d828c';
      ctx.beginPath();
      ctx.moveTo(d.x - d.size, d.y + d.size * 0.5);
      ctx.lineTo(d.x - d.size * 0.6, d.y - d.size * 0.8);
      ctx.lineTo(d.x + d.size * 0.5, d.y - d.size);
      ctx.lineTo(d.x + d.size, d.y + d.size * 0.4);
      ctx.lineTo(d.x + d.size * 0.4, d.y + d.size * 0.6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.moveTo(d.x - d.size * 0.6, d.y - d.size * 0.8);
      ctx.lineTo(d.x + d.size * 0.2, d.y - d.size * 0.9);
      ctx.lineTo(d.x - d.size * 0.1, d.y - d.size * 0.2);
      ctx.closePath(); ctx.fill();
    } else if (d.kind === 'tuft') {
      ctx.strokeStyle = '#7fb069'; ctx.lineWidth = 1.5;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(d.x + i * 3, d.y + 2);
        ctx.quadraticCurveTo(d.x + i * 3 + sway, d.y - 5, d.x + i * 4 + sway, d.y - 9 - Math.abs(i));
        ctx.stroke();
      }
    } else if (d.kind === 'leaves') {
      ctx.fillStyle = d.variant > 0.5 ? 'rgba(200,120,40,0.55)' : 'rgba(160,90,30,0.5)';
      for (let i = 0; i < 5; i += 1) {
        const ox = (hash2(i, 3, Math.floor(d.variant * 1000)) - 0.5) * 22;
        const oy = (hash2(i, 5, Math.floor(d.variant * 1000)) - 0.5) * 12;
        ctx.beginPath(); ctx.ellipse(d.x + ox, d.y + oy, 3.5, 2, d.phase, 0, Math.PI * 2); ctx.fill();
      }
    } else if (d.kind === 'dirt') {
      ctx.fillStyle = 'rgba(90,60,35,0.35)';
      ctx.beginPath(); ctx.ellipse(d.x, d.y, 16, 9, d.phase, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(60,40,22,0.3)';
      ctx.beginPath(); ctx.ellipse(d.x + 4, d.y + 2, 8, 4, d.phase, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawNode(node, time) {
    const bob = Math.sin(time * 2 + node.phase) * 1.5;
    if (node.kind === N_TREE) {
      ctx.fillStyle = '#6b4a2f';
      ctx.fillRect(node.x - 3, node.y - 2, 6, 14);
      ctx.fillStyle = node.amount > 0 ? '#2f6b2f' : '#4a5d3a';
      ctx.beginPath(); ctx.arc(node.x, node.y - 14, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a7d3a';
      ctx.beginPath(); ctx.arc(node.x - 6, node.y - 20, 10, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(node.x + 7, node.y - 19, 9, 0, Math.PI * 2); ctx.fill();
    } else if (node.kind === N_ROCK) {
      ctx.fillStyle = '#8a8d94';
      ctx.beginPath();
      ctx.moveTo(node.x - 13, node.y + 8); ctx.lineTo(node.x - 8, node.y - 10);
      ctx.lineTo(node.x + 6, node.y - 12); ctx.lineTo(node.x + 13, node.y + 6);
      ctx.lineTo(node.x + 4, node.y + 10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.moveTo(node.x - 6, node.y - 8); ctx.lineTo(node.x + 2, node.y - 10); ctx.lineTo(node.x - 2, node.y - 2); ctx.closePath(); ctx.fill();
    } else if (node.kind === N_BUSH) {
      ctx.fillStyle = '#2f7d3a';
      ctx.beginPath(); ctx.arc(node.x - 7, node.y, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(node.x + 7, node.y - 2, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(node.x, node.y - 8, 9, 0, Math.PI * 2); ctx.fill();
      if (node.amount > 0) {
        ctx.fillStyle = '#e33e5a';
        ctx.beginPath(); ctx.arc(node.x - 6, node.y - 4, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(node.x + 6, node.y - 6, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(node.x + 1, node.y + 2, 3, 0, Math.PI * 2); ctx.fill();
      }
    } else if (node.kind === N_MUSHROOM) {
      ctx.fillStyle = '#e8dcc0';
      ctx.fillRect(node.x - 2, node.y - 4, 4, 8);
      ctx.fillStyle = '#d94f3d';
      ctx.beginPath(); ctx.arc(node.x, node.y - 4 + bob * 0.3, 8, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(node.x - 3, node.y - 8, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(node.x + 3, node.y - 6, 1.4, 0, Math.PI * 2); ctx.fill();
    } else if (node.kind === N_FIBER) {
      ctx.strokeStyle = '#c9b458';
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(node.x + i * 4, node.y + 6);
        ctx.quadraticCurveTo(node.x + i * 5, node.y - 6, node.x + i * 7, node.y - 12 - Math.abs(i));
        ctx.stroke();
      }
    }
    if (node.amount <= 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.arc(node.x, node.y, 4, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawBuilding(b, time) {
    if (b.kind === B_CAMPFIRE) {
      ctx.fillStyle = '#8a8d94';
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * 14, b.y + Math.sin(a) * 12, 4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(b.x - 9, b.y + 4); ctx.lineTo(b.x + 9, b.y - 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(b.x - 9, b.y - 2); ctx.lineTo(b.x + 9, b.y + 4); ctx.stroke();
      const fuel = b.fuel ?? 1; // a rain-soaked fire burns low before it drowns
      const fl = (1 + Math.sin(time * 9 + b.phase) * 0.18 + Math.sin(time * 23 + b.phase * 2) * 0.1) * (0.45 + 0.55 * fuel);
      ctx.fillStyle = '#ff8c2f';
      ctx.beginPath();
      ctx.moveTo(b.x - 8, b.y); ctx.quadraticCurveTo(b.x - 4, b.y - 22 * fl, b.x, b.y - 26 * fl);
      ctx.quadraticCurveTo(b.x + 4, b.y - 22 * fl, b.x + 8, b.y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath();
      ctx.moveTo(b.x - 4, b.y); ctx.quadraticCurveTo(b.x - 2, b.y - 12 * fl, b.x, b.y - 15 * fl);
      ctx.quadraticCurveTo(b.x + 2, b.y - 12 * fl, b.x + 4, b.y); ctx.closePath(); ctx.fill();
    } else if (b.kind === B_TENT) {
      ctx.fillStyle = '#b98a4e';
      ctx.beginPath();
      ctx.moveTo(b.x - 22, b.y + 12); ctx.lineTo(b.x, b.y - 20); ctx.lineTo(b.x + 22, b.y + 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a6a3a';
      ctx.beginPath();
      ctx.moveTo(b.x - 22, b.y + 12); ctx.lineTo(b.x, b.y - 20); ctx.lineTo(b.x, b.y + 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3a2a18';
      ctx.beginPath();
      ctx.moveTo(b.x - 6, b.y + 12); ctx.lineTo(b.x, b.y - 2); ctx.lineTo(b.x + 6, b.y + 12); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(b.x, b.y - 20); ctx.lineTo(b.x, b.y - 28); ctx.stroke();
      ctx.fillStyle = '#ff5a4e';
      ctx.beginPath(); ctx.moveTo(b.x, b.y - 28); ctx.lineTo(b.x + 9, b.y - 25); ctx.lineTo(b.x, b.y - 22); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = '#8a6a3a';
      ctx.fillRect(b.x - 16, b.y - 8, 32, 5);
      ctx.fillRect(b.x - 16, b.y + 2, 32, 5);
      ctx.fillStyle = '#6b4a2f';
      ctx.fillRect(b.x - 14, b.y - 12, 5, 22);
      ctx.fillRect(b.x + 9, b.y - 12, 5, 22);
    }
  }

  function drawWolf(w, time) {
    const bob = Math.sin(time * 10 + w.phase) * 1.5;
    ctx.save();
    ctx.translate(w.x, w.y + bob);
    ctx.fillStyle = w.flash > 0 ? '#ff8a80' : '#7a7d84';
    ctx.beginPath(); ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-14, -4); ctx.lineTo(-22, -2); ctx.lineTo(-14, 4); ctx.closePath(); ctx.fill();
    const dir = Math.sign(Math.cos(Math.atan2(0, 1))) || 1;
    void dir;
    ctx.beginPath(); ctx.arc(13, -3, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a7d84';
    ctx.beginPath(); ctx.moveTo(9, -9); ctx.lineTo(11, -16); ctx.lineTo(14, -9); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(15, -9); ctx.lineTo(17, -16); ctx.lineTo(20, -9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(16, -4, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawPlayer(p, world, time) {
    const bob = p.moving ? Math.sin(time * 12) * 2 : Math.sin(time * 2) * 1;
    ctx.save();
    ctx.translate(p.x, p.y + bob * 0.4);
    if (p.hurtFlash > 0) ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 30);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 12, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    // Cloak body.
    ctx.fillStyle = '#2f6f6a';
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#255a55';
    ctx.beginPath(); ctx.arc(0, 4, 10, 0, Math.PI); ctx.fill();
    // Backpack.
    ctx.fillStyle = '#8a6a3a';
    ctx.fillRect(-14, -6, 7, 12);
    // Head + wide-brim cartographer hat.
    ctx.fillStyle = '#f0c8a0';
    ctx.beginPath(); ctx.arc(0, -2, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a5230';
    ctx.beginPath(); ctx.ellipse(0, -6, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a6a3a';
    ctx.beginPath(); ctx.arc(0, -8, 5, Math.PI, 0); ctx.fill();
    // Facing nose.
    ctx.fillStyle = '#f0c8a0';
    ctx.beginPath(); ctx.arc(Math.cos(p.facing) * 7, -2 + Math.sin(p.facing) * 7, 2.5, 0, Math.PI * 2); ctx.fill();
    // Spear in hand when owned; swing arc while attacking.
    if (world.state.inv.spear > 0) {
      const ang = p.swing > 0 ? p.facing + (0.22 - p.swing) * 6 : p.facing + 0.5;
      ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 8, Math.sin(ang) * 8 - 2);
      ctx.lineTo(Math.cos(ang) * 30, Math.sin(ang) * 30 - 2);
      ctx.stroke();
      ctx.fillStyle = '#cfd6dd';
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 30, Math.sin(ang) * 30 - 2);
      ctx.lineTo(Math.cos(ang) * 38, Math.sin(ang) * 38 - 2);
      ctx.lineTo(Math.cos(ang) * 30 + 4, Math.sin(ang) * 30 + 2);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    // Gather progress ring above the target node.
    if (p.gatherTarget && p.gatherProgress > 0) {
      const n = p.gatherTarget;
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(n.x, n.y - 26, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(n.x, n.y - 26, 10, -Math.PI / 2, -Math.PI / 2 + (p.gatherProgress / 0.55) * Math.PI * 2); ctx.stroke();
    }
  }

  function drawItemIcon(kind, x, y, size) {
    const s = size / 24;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (kind === 'wood') {
      ctx.fillStyle = '#6b4a2f'; ctx.fillRect(-7, -4, 14, 8);
      ctx.fillStyle = '#8a6a3a'; ctx.beginPath(); ctx.arc(7, 0, 4, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'stone') {
      ctx.fillStyle = '#8a8d94'; ctx.beginPath(); ctx.moveTo(-8, 5); ctx.lineTo(-4, -7); ctx.lineTo(6, -5); ctx.lineTo(8, 5); ctx.closePath(); ctx.fill();
    } else if (kind === 'fiber') {
      ctx.strokeStyle = '#c9b458'; ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i += 1) { ctx.beginPath(); ctx.moveTo(i * 4, 8); ctx.lineTo(i * 5, -8); ctx.stroke(); }
    } else if (kind === 'berry') {
      ctx.fillStyle = '#e33e5a'; ctx.beginPath(); ctx.arc(-4, 0, 5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(5, -2, 5, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'mushroom') {
      ctx.fillStyle = '#e8dcc0'; ctx.fillRect(-2, -2, 4, 8);
      ctx.fillStyle = '#d94f3d'; ctx.beginPath(); ctx.arc(0, -2, 8, Math.PI, 0); ctx.fill();
    } else if (kind === 'cooked') {
      ctx.fillStyle = '#b03a4e'; ctx.beginPath(); ctx.arc(-4, 0, 5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(5, -2, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-2, -10); ctx.quadraticCurveTo(0, -14, 2, -10); ctx.stroke();
    } else if (kind === 'spear') {
      ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-8, 8); ctx.lineTo(6, -6); ctx.stroke();
      ctx.fillStyle = '#cfd6dd'; ctx.beginPath(); ctx.moveTo(6, -6); ctx.lineTo(11, -11); ctx.lineTo(9, -3); ctx.closePath(); ctx.fill();
    } else if (kind === 'carried') {
      ctx.fillStyle = '#ff8c2f'; ctx.beginPath(); ctx.moveTo(-6, 4); ctx.quadraticCurveTo(0, -12, 6, 4); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function bar(x, y, w, h, frac, color, label, value) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x, y, w, h, 4); ctx.fill();
    ctx.fillStyle = color;
    roundRect(ctx, x + 2, y + 2, Math.max(0, (w - 4) * Math.max(0, Math.min(1, frac))), h - 4, 3); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(`${label} ${Math.ceil(value)}`, x + 6, y + h / 2 + 0.5);
  }

  function drawHUD(world) {
    const s = world.state;
    const p = s.player;
    ctx.save();
    // Top-left stat bars.
    bar(12, 12, 190, 18, p.health / 100, '#e33e5a', '♥ HP', p.health);
    bar(12, 34, 190, 18, p.hunger / 100, '#e8a33d', '🍖 Hunger', p.hunger);
    bar(12, 56, 190, 18, p.stamina / 100, '#4da3e8', '⚡ Stamina', p.stamina);
    bar(12, 78, 190, 18, p.warmth / 100, '#e86a4d', '🔥 Warmth', p.warmth);
    // Objective line.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.font = '12px system-ui, sans-serif';
    const obj = `Survive until dawn of Day 6 — Day ${s.day} / 5`;
    const ow = ctx.measureText(obj).width + 16;
    roundRect(ctx, 12, 102, ow, 22, 5); ctx.fill();
    ctx.fillStyle = '#ffd76a'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(obj, 20, 113);
    // Rain status under the objective.
    if (s.rain.active) {
      const rt = '☔ Rain — campfires burn out faster';
      const rw = ctx.measureText(rt).width + 16;
      ctx.fillStyle = 'rgba(20,40,70,0.7)';
      roundRect(ctx, 12, 128, rw, 22, 5); ctx.fill();
      ctx.fillStyle = '#9fc4e8';
      ctx.fillText(rt, 20, 139);
    }

    // Top-right clock + day.
    const hh = Math.floor(s.hour); const mm = Math.floor((s.hour - hh) * 60);
    const clock = `Day ${s.day}  ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    ctx.font = 'bold 16px system-ui, sans-serif';
    const cw = ctx.measureText(clock).width + 44;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, viewW - cw - 12, 12, cw, 30, 6); ctx.fill();
    // Sun / moon dot.
    const night = world.isNight();
    ctx.fillStyle = night ? '#f4f1de' : '#ffd76a';
    ctx.beginPath(); ctx.arc(viewW - cw + 6, 27, 8, 0, Math.PI * 2); ctx.fill();
    if (night) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(viewW - cw + 9, 25, 6, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left';
    ctx.fillText(clock, viewW - cw + 20, 28);

    // Messages under the clock.
    ctx.font = '13px system-ui, sans-serif';
    s.messages.forEach((m, i) => {
      const mw = ctx.measureText(m.text).width + 16;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      roundRect(ctx, viewW - mw - 12, 50 + i * 26, mw, 22, 5); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText(m.text, viewW - mw - 4, 61 + i * 26);
    });

    // Bottom inventory bar: 8 slots.
    const slotSize = 46; const gap = 6;
    const totalW = 8 * slotSize + 7 * gap;
    const startX = (viewW - totalW) / 2;
    const y = viewH - slotSize - 12;
    for (let i = 0; i < 8; i += 1) {
      const kind = SLOT_ORDER[i];
      const x = startX + i * (slotSize + gap);
      const selected = p.selected === i;
      ctx.fillStyle = selected ? 'rgba(255,215,106,0.9)' : 'rgba(0,0,0,0.6)';
      roundRect(ctx, x, y, slotSize, slotSize, 6); ctx.fill();
      ctx.strokeStyle = selected ? '#ffd76a' : 'rgba(255,255,255,0.35)';
      ctx.lineWidth = selected ? 3 : 1;
      roundRect(ctx, x, y, slotSize, slotSize, 6); ctx.stroke();
      const count = kind === 'carried' ? (s.carried ? 1 : 0) : (s.inv[kind] || 0);
      if (count > 0) drawItemIcon(kind, x + slotSize / 2, y + slotSize / 2 - 4, 26);
      else { ctx.globalAlpha = 0.35; drawItemIcon(kind, x + slotSize / 2, y + slotSize / 2 - 4, 26); ctx.globalAlpha = 1; }
      ctx.fillStyle = count > 0 ? '#fff' : 'rgba(255,255,255,0.5)';
      ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'right';
      ctx.fillText(count > 0 ? String(count) : '·', x + slotSize - 5, y + 13);
      ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.font = '10px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(String(i + 1), x + 5, y + 13);
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '9px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(SHORT_NAMES[kind], x + slotSize / 2, y + slotSize - 5);
    }
    // Hint line above the inventory.
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center';
    const hint = s.carried ? 'Press E to place the building • Q build menu • Space attack • M map'
      : 'WASD move • E gather/cook/sleep • Q/B build • F eat • Space attack • M map';
    const hw = ctx.measureText(hint).width + 16;
    roundRect(ctx, (viewW - hw) / 2, y - 26, hw, 20, 5); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(hint, viewW / 2, y - 16);

    // Build menu.
    if (s.buildOpen) {
      const rows = Object.entries(RECIPES);
      const bw = 340; const bh = 30 + rows.length * 34;
      const bx = (viewW - bw) / 2; const by = (viewH - bh) / 2 - 40;
      ctx.fillStyle = 'rgba(10,14,20,0.92)';
      roundRect(ctx, bx, by, bw, bh, 10); ctx.fill();
      ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2;
      roundRect(ctx, bx, by, bw, bh, 10); ctx.stroke();
      ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('🔨 Build (Q to close)', bx + 14, by + 20);
      rows.forEach(([id, r], i) => {
        const ry = by + 34 + i * 34;
        const afford = Object.entries(r.cost).every(([it, n]) => (s.inv[it] || 0) >= n);
        ctx.fillStyle = afford ? '#fff' : 'rgba(255,255,255,0.45)';
        ctx.font = '13px system-ui, sans-serif';
        const cost = Object.entries(r.cost).map(([it, n]) => `${n} ${ITEM_NAMES[it]}`).join(' + ');
        ctx.fillText(`[${r.key}] ${r.name} — ${cost}`, bx + 14, ry + 12);
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.font = '11px system-ui, sans-serif';
        ctx.fillText(r.desc, bx + 14, ry + 26);
      });
    }

    // Minimap.
    if (s.mapOpen) {
      const mw = 220; const mh = 220;
      const mx = viewW - mw - 12; const my = 110;
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      roundRect(ctx, mx - 6, my - 6, mw + 12, mh + 12, 8); ctx.fill();
      const sx = mw / WORLD_PX_W; const sy = mh / WORLD_PX_H;
      for (let ty = 0; ty < WORLD_H; ty += 3) {
        for (let tx = 0; tx < WORLD_W; tx += 3) {
          const t = world.terrain[ty * WORLD_W + tx];
          ctx.fillStyle = t === T_WATER ? '#2f6f8f' : t === T_LAVA ? '#ff5a1f' : t === T_ASH ? '#6f6a66' : '#5d8a4a';
          ctx.fillRect(mx + tx * TILE * sx, my + ty * TILE * sy, 3 * TILE * sx + 1, 3 * TILE * sy + 1);
        }
      }
      for (const b of s.buildings) {
        ctx.fillStyle = b.kind === B_CAMPFIRE ? '#ff8c2f' : b.kind === B_TENT ? '#e8dcc0' : '#c9a86a';
        ctx.fillRect(mx + b.x * sx - 3, my + b.y * sy - 3, 6, 6);
      }
      for (const w of s.wolves) {
        ctx.fillStyle = '#ff5a4e';
        ctx.beginPath(); ctx.arc(mx + w.x * sx, my + w.y * sy, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(mx + p.x * sx, my + p.y * sy, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(mx + p.x * sx, my + p.y * sy, 7, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('Valley Map — M to close', mx, my + mh + 22);
    }
    ctx.restore();
  }

  // Rain squall: slanted streaks, ripples where drops hit water, and a
  // slightly darkened sky. Positions are pure functions of time, so a staged
  // screenshot always shows the same rain.
  function drawRain(world, time) {
    const seed = world.state.seed;
    ctx.fillStyle = 'rgba(40,60,90,0.10)';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.strokeStyle = 'rgba(174,194,224,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 90; i += 1) {
      const rx = (hash2(i, 7, seed) * (viewW + 60) + time * 140) % (viewW + 60) - 30;
      const ry = ((hash2(i, 13, seed) * (viewH + 60) + time * 520) % (viewH + 60)) - 30;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 14);
    }
    ctx.stroke();
    // Ripples on lake tiles inside the view.
    ctx.strokeStyle = 'rgba(220,235,255,0.45)';
    ctx.lineWidth = 1;
    const rippleTick = Math.floor(time * 2.5);
    for (let i = 0; i < 24; i += 1) {
      const rx = hash2(i, rippleTick, seed) * viewW;
      const ry = hash2(i, rippleTick + 50, seed) * viewH;
      const wx = rx + cam.x; const wy = ry + cam.y;
      if (world.tileAt(wx, wy) !== T_WATER) continue;
      const rr = 3 + ((time * 14 + i * 7) % 6);
      ctx.beginPath(); ctx.ellipse(rx, ry, rr, rr * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }

  function drawScreenOverlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(8,10,16,0.72)';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText(title, viewW / 2, viewH / 2 - 90);
    ctx.fillStyle = '#fff';
    ctx.font = '17px system-ui, sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, viewW / 2, viewH / 2 - 50 + i * 28));
  }

  function draw(world, time) {
    const s = world.state;
    const p = s.player;
    cam.x = Math.max(0, Math.min(WORLD_PX_W - viewW, p.x - viewW / 2));
    cam.y = Math.max(0, Math.min(WORLD_PX_H - viewH, p.y - viewH / 2));
    if (WORLD_PX_W < viewW) cam.x = (WORLD_PX_W - viewW) / 2;
    if (WORLD_PX_H < viewH) cam.y = (WORLD_PX_H - viewH) / 2;

    ctx.fillStyle = '#11141b';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.save();
    ctx.translate(-Math.round(cam.x), -Math.round(cam.y));

    const x0 = Math.max(0, Math.floor(cam.x / TILE));
    const y0 = Math.max(0, Math.floor(cam.y / TILE));
    const x1 = Math.min(WORLD_W - 1, Math.ceil((cam.x + viewW) / TILE));
    const y1 = Math.min(WORLD_H - 1, Math.ceil((cam.y + viewH) / TILE));
    for (let ty = y0; ty <= y1; ty += 1) {
      for (let tx = x0; tx <= x1; tx += 1) drawTile(world, tx, ty);
    }
    // Volcano glow in the north-east.
    const vg = ctx.createRadialGradient(world.volcano.x, world.volcano.y, 10, world.volcano.x, world.volcano.y, 320);
    vg.addColorStop(0, 'rgba(255,90,31,0.35)');
    vg.addColorStop(1, 'rgba(255,90,31,0)');
    ctx.fillStyle = vg;
    ctx.fillRect(world.volcano.x - 320, world.volcano.y - 320, 640, 640);
    // Volcano cone.
    ctx.fillStyle = '#4a3a32';
    ctx.beginPath();
    ctx.moveTo(world.volcano.x - 70, world.volcano.y + 40);
    ctx.lineTo(world.volcano.x, world.volcano.y - 60);
    ctx.lineTo(world.volcano.x + 70, world.volcano.y + 40);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff5a1f';
    ctx.beginPath();
    ctx.moveTo(world.volcano.x - 18, world.volcano.y - 28);
    ctx.lineTo(world.volcano.x, world.volcano.y - 60);
    ctx.lineTo(world.volcano.x + 18, world.volcano.y - 28);
    ctx.lineTo(world.volcano.x + 8, world.volcano.y - 18);
    ctx.lineTo(world.volcano.x - 8, world.volcano.y - 18);
    ctx.closePath(); ctx.fill();

    for (const d of world.decor) {
      if (d.x < cam.x - 40 || d.x > cam.x + viewW + 40 || d.y < cam.y - 40 || d.y > cam.y + viewH + 40) continue;
      drawDecor(d, time);
    }
    for (const node of world.nodes) {
      if (node.x < cam.x - 40 || node.x > cam.x + viewW + 40 || node.y < cam.y - 40 || node.y > cam.y + viewH + 40) continue;
      drawNode(node, time);
    }
    for (const b of s.buildings) drawBuilding(b, time);
    for (const w of s.wolves) drawWolf(w, time);
    drawPlayer(p, world, time);
    // Particles.
    for (const pt of s.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Embers drifting from the volcano.
    ctx.fillStyle = 'rgba(255,140,47,0.7)';
    for (const e of s.embers) {
      if (e.x < cam.x - 10 || e.x > cam.x + viewW + 10 || e.y < cam.y - 10 || e.y > cam.y + viewH + 10) continue;
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 2 + e.phase);
      ctx.beginPath(); ctx.arc(e.x, e.y, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Night darkness with light cutouts around fires and the player.
    const dark = world.darkness();
    if (dark > 0.02) {
      lightCtx.clearRect(0, 0, viewW, viewH);
      lightCtx.fillStyle = `rgba(4,8,26,${0.82 * dark})`;
      lightCtx.fillRect(0, 0, viewW, viewH);
      lightCtx.globalCompositeOperation = 'destination-out';
      for (const b of s.buildings) {
        if (b.kind !== B_CAMPFIRE) continue;
        const sx = b.x - cam.x; const sy = b.y - cam.y;
        const flicker = CAMPFIRE_LIGHT * (1 + Math.sin(time * 9 + b.phase) * 0.06);
        const g = lightCtx.createRadialGradient(sx, sy, 20, sx, sy, flicker);
        g.addColorStop(0, 'rgba(0,0,0,1)');
        g.addColorStop(0.6, 'rgba(0,0,0,0.75)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        lightCtx.fillStyle = g;
        lightCtx.beginPath(); lightCtx.arc(sx, sy, flicker, 0, Math.PI * 2); lightCtx.fill();
      }
      const px = p.x - cam.x; const py = p.y - cam.y;
      const pg = lightCtx.createRadialGradient(px, py, 10, px, py, LANTERN_LIGHT);
      pg.addColorStop(0, 'rgba(0,0,0,0.9)');
      pg.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = pg;
      lightCtx.beginPath(); lightCtx.arc(px, py, LANTERN_LIGHT, 0, Math.PI * 2); lightCtx.fill();
      lightCtx.globalCompositeOperation = 'source-over';
      ctx.drawImage(lightCanvas, 0, 0, viewW, viewH);
    }

    if (s.rain.active) drawRain(world, time);

    drawHUD(world);

    if (s.screen === 'title') {
      drawScreenOverlay('EMBERFALL VALE', [
        'You are a cartographer stranded in a smoking volcanic valley.',
        'Gather wood, stone, berries and fiber. Build a campfire and a tent.',
        'Survive 5 days — and do not let the night wolves find you.',
        '',
        'WASD move • E gather / cook / sleep • Q build • F eat • Space attack • M map',
        '',
        'Press Enter to start',
      ], '#ffd76a');
    } else if (s.screen === 'paused') {
      drawScreenOverlay('PAUSED', ['Press P or Esc to continue.', `Day ${s.day} • Score ${world.score()}`], '#fff');
    } else if (s.screen === 'win') {
      drawScreenOverlay('YOU SURVIVED! 🏕️', [
        `Five days in Emberfall Vale — dawn of day 6 breaks.`,
        `Score ${world.score()} • Gathered ${s.gathered} • Wolves defeated ${s.wolvesDefeated}`,
        '',
        'Press Enter to play again',
      ], '#ffd76a');
    } else if (s.screen === 'lose') {
      drawScreenOverlay('YOU FELL', [
        `You fell on day ${s.day}. The valley shows no mercy.`,
        `Score ${world.score()} • Gathered ${s.gathered} • Wolves defeated ${s.wolvesDefeated}`,
        '',
        'Press Enter to try again',
      ], '#ff5a4e');
    }
    // Hurt vignette.
    if (p.hurtFlash > 0) {
      ctx.fillStyle = `rgba(227,62,90,${p.hurtFlash * 0.45})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }

  return { draw, resize, get viewW() { return viewW; }, get viewH() { return viewH; } };
}
