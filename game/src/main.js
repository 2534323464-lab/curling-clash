// Curling Clash — top-down curling vs AI. Drag back to aim, release to throw.
// While your stone slides, hold mouse / S to sweep (brush trail, less friction, straighter).
// Arrow keys + Space also throw. 4 ends, 4 stones each per end, hammer alternates.
const cv = document.getElementById('game'), ctx = cv.getContext('2d');
const W = 1100, H = 700, HX = 880, HY = 350, HR = 120; // house center/radius
const SX = 150, SY = 350, SR = 17; // start stone
let stones = [], turn = 0, end = 1, score = [0, 0], hammer = 0, moving = false;
let drag = null, sweep = false, trail = [], msg = 'Drag back from the stone, release to throw!', over = false;
let aimAngle = 0, power = 0, charging = false;
const params = new URLSearchParams(location.search), shot = params.get('shot');

function resize() { cv.width = innerWidth; cv.height = innerHeight; }
addEventListener('resize', resize); resize();
function scale() { return Math.min(cv.width / W, cv.height / H); }
function toGame(e) {
  const s = scale(), ox = (cv.width - W * s) / 2, oy = (cv.height - H * s) / 2;
  const t = e.touches ? e.touches[0] : e;
  return { x: (t.clientX - ox) / s, y: (t.clientY - oy) / s };
}
const curTeam = () => (hammer + turn) % 2; // hammer throws last: turn parity offset
function throwStone(vx, vy) {
  stones.push({ x: SX, y: SY, vx, vy, team: curTeam() });
  moving = true; trail = [];
}
function aiThrow() {
  const tx = HX + (Math.random() * 90 - 45), ty = HY + (Math.random() * 90 - 45);
  const dx = tx - SX, dy = ty - SY, d = Math.hypot(dx, dy);
  const sp = 8.6 + Math.random() * 1.1;
  throwStone(dx / d * sp, dy / d * sp);
  msg = 'AI throws… hold S to sweep yours next!';
}
function endEnd() {
  const inHouse = stones.filter(s => Math.hypot(s.x - HX, s.y - HY) < HR + SR)
    .sort((a, b) => Math.hypot(a.x - HX, a.y - HY) - Math.hypot(b.x - HX, b.y - HY));
  let pts = 0, win = -1;
  if (inHouse.length) { win = inHouse[0].team; for (const s of inHouse) { if (s.team === win) pts++; else break; } score[win] += pts; }
  msg = win < 0 ? 'Blank end!' : (win === 0 ? 'You score ' + pts + '!' : 'AI scores ' + pts + '!');
  if (end >= 4) { over = true; msg = (score[0] > score[1] ? '🏆 You win ' : score[0] < score[1] ? 'AI wins ' : 'Draw ') + score[0] + '–' + score[1] + '  Click to play again'; return; }
  end++; hammer = win >= 0 ? 1 - win : hammer; stones = []; turn = 0;
  msg += '  End ' + end + ' — ' + (hammer === 0 ? 'you have' : 'AI has') + ' hammer 🔨';
  if (curTeam() === 1) setTimeout(aiThrow, 900);
}
function step() {
  let any = false;
  for (const s of stones) {
    const sp = Math.hypot(s.vx, s.vy);
    if (sp > 0.04) {
      any = true;
      const fr = (sweep && s.team === 0) ? 0.992 : 0.986;
      s.vx *= fr; s.vy *= fr;
      if (!(sweep && s.team === 0)) s.vy += 0.004 * Math.sign(s.vx); // curl
      s.x += s.vx; s.y += s.vy;
      if (sweep && s.team === 0) trail.push({ x: s.x + 22, y: s.y, a: 1 });
      if (s.y < 70 + SR || s.y > 630 - SR) { s.vy *= -0.5; s.y = Math.max(70 + SR, Math.min(630 - SR, s.y)); }
    }
  }
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
    const a = stones[i], b = stones[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d < SR * 2 && d > 0) {
      const nx = dx / d, ny = dy / d, p = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (p > 0) { a.vx -= p * nx; a.vy -= p * ny; b.vx += p * nx; b.vy += p * ny; any = true; }
      const push = (SR * 2 - d) / 2; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
    }
  }
  stones = stones.filter(s => s.x < W + 40);
  trail.forEach(t => t.a -= 0.012); trail = trail.filter(t => t.a > 0);
  if (!any && moving) {
    moving = false; turn++;
    if (turn >= 8) endEnd();
    else if (curTeam() === 1) setTimeout(aiThrow, 700);
    else msg = 'Your throw — drag back and release!';
  }
}
function drawStone(x, y, team) {
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 5, SR, SR * .8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#8d99a6'; ctx.beginPath(); ctx.arc(x, y, SR, 0, 7); ctx.fill();
  ctx.fillStyle = '#c7d2dc'; ctx.beginPath(); ctx.arc(x, y, SR - 4, 0, 7); ctx.fill();
  ctx.fillStyle = team === 0 ? '#d7263d' : '#1d6fd1'; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.stroke();
}
function draw() {
  const s = scale(), ox = (cv.width - W * s) / 2, oy = (cv.height - H * s) / 2;
  ctx.fillStyle = '#0a2e4f'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.save(); ctx.translate(ox, oy); ctx.scale(s, s);
  // sheet
  const g = ctx.createLinearGradient(0, 60, 0, 640); g.addColorStop(0, '#eaf7ff'); g.addColorStop(1, '#b9dff2');
  ctx.fillStyle = g; ctx.fillRect(30, 60, 1040, 580);
  ctx.strokeStyle = 'rgba(90,140,180,.35)';
  for (let x = 80; x < 1070; x += 55) { ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, 640); ctx.stroke(); }
  // house
  [[HR, '#1d6fd1'], [HR * .72, '#fff'], [HR * .45, '#d7263d'], [HR * .2, '#fff']].forEach(([r, c]) => {
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(HX, HY, r, 0, 7); ctx.fill();
  });
  ctx.strokeStyle = '#d7263d'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(HX, 60); ctx.lineTo(HX, 640); ctx.stroke(); // tee line
  ctx.beginPath(); ctx.moveTo(330, 60); ctx.lineTo(330, 640); ctx.stroke(); // hog line
  ctx.strokeStyle = '#345'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(30, HY); ctx.lineTo(1070, HY); ctx.stroke();
  // brush trail
  for (const t of trail) {
    ctx.strokeStyle = `rgba(255,170,0,${t.a})`; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(t.x - 14, t.y - 16); ctx.lineTo(t.x + 14, t.y + 16);
    ctx.moveTo(t.x - 14, t.y + 16); ctx.lineTo(t.x + 14, t.y - 16); ctx.stroke();
  }
  stones.forEach(st => drawStone(st.x, st.y, st.team));
  if (!moving && !over && curTeam() === 0 && turn < 8) {
    drawStone(SX, SY, 0);
    if (drag) {
      ctx.strokeStyle = '#ff9500'; ctx.lineWidth = 4; ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.moveTo(SX, SY);
      ctx.lineTo(SX + (SX - drag.x) * 2.2, SY + (SY - drag.y) * 2.2); ctx.stroke(); ctx.setLineDash([]);
    }
    if (charging) { ctx.fillStyle = '#ff9500'; ctx.fillRect(90, 600, power * 18, 16); }
  }
  // scoreboard
  ctx.fillStyle = 'rgba(6,32,56,.92)'; ctx.fillRect(30, 8, 1040, 44);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 24px Arial'; ctx.textAlign = 'left';
  ctx.fillText(`🥌 Curling Clash   End ${end}/4   Hammer: ${hammer === 0 ? '🔴 You 🔨' : '🔵 AI 🔨'}`, 48, 38);
  ctx.textAlign = 'right';
  ctx.fillText(`🔴 You ${score[0]} — ${score[1]} AI 🔵   Stones left: ${8 - turn}`, 1052, 38);
  ctx.textAlign = 'center'; ctx.font = 'bold 22px Arial'; ctx.fillStyle = '#06304f';
  ctx.fillText(msg, W / 2, 678);
  ctx.font = '16px Arial'; ctx.fillStyle = '#356';
  ctx.fillText('Drag = aim & power · Hold mouse/S while sliding = sweep 🧹 · Arrows+Space also throw', W / 2, 652);
  ctx.restore();
}
function loop() { if (!shot) step(); draw(); requestAnimationFrame(loop); }

// staged scenes for screenshots (real renders of this same code)
if (shot === 'play' || shot === 'end') {
  end = shot === 'end' ? 4 : 2; score = shot === 'end' ? [5, 3] : [2, 1]; hammer = 0; turn = 6;
  stones = [
    { x: HX - 18, y: HY - 10, vx: 0, vy: 0, team: 0 }, { x: HX + 55, y: HY + 40, vx: 0, vy: 0, team: 1 },
    { x: HX - 80, y: HY + 62, vx: 0, vy: 0, team: 0 }, { x: HX + 20, y: HY - 78, vx: 0, vy: 0, team: 1 },
    { x: 560, y: 300, vx: 0, vy: 0, team: 0 }, { x: 700, y: 430, vx: 0, vy: 0, team: 1 },
  ];
  for (let i = 0; i < 26; i++) trail.push({ x: 590 + i * 9, y: 308 + Math.sin(i) * 14, a: 1 - i / 30 });
  msg = shot === 'end' ? '🏆 You win 5–3  Click to play again' : 'Your throw — drag back and release!';
  if (shot === 'end') over = true;
}
if (shot === 'start') msg = 'Drag back from the stone, release to throw!';

cv.addEventListener('mousedown', e => {
  if (over) { stones = []; turn = 0; end = 1; score = [0, 0]; hammer = 0; over = false; msg = 'Drag back from the stone, release to throw!'; return; }
  if (moving) { sweep = true; return; }
  if (curTeam() === 0) drag = toGame(e);
});
cv.addEventListener('mousemove', e => { if (drag) drag = toGame(e); });
addEventListener('mouseup', () => {
  sweep = false;
  if (drag && !moving) {
    const vx = (SX - drag.x) / 16, vy = (SY - drag.y) / 16;
    drag = null;
    if (vx > 2) { throwStone(vx, vy); msg = 'Sweep! Hold mouse or S 🧹'; }
  }
});
cv.addEventListener('touchstart', e => { e.preventDefault(); if (moving) sweep = true; else if (curTeam() === 0) drag = toGame(e); }, { passive: false });
cv.addEventListener('touchmove', e => { e.preventDefault(); if (drag) drag = toGame(e); }, { passive: false });
cv.addEventListener('touchend', () => { sweep = false; if (drag && !moving) { const vx = (SX - drag.x) / 16, vy = (SY - drag.y) / 16; drag = null; if (vx > 2) throwStone(vx, vy); } });
addEventListener('keydown', e => {
  if (e.key === 's' || e.key === 'S') sweep = true;
  if (e.key === 'ArrowUp') aimAngle -= 0.02;
  if (e.key === 'ArrowDown') aimAngle += 0.02;
  if (e.key === ' ' && !moving && curTeam() === 0 && !over) { charging = true; power = Math.min(10, power + 0.25); e.preventDefault(); }
});
addEventListener('keyup', e => {
  if (e.key === 's' || e.key === 'S') sweep = false;
  if (e.key === ' ' && charging) {
    charging = false;
    if (power > 1) throwStone(Math.cos(aimAngle) * power, Math.sin(aimAngle) * power);
    power = 0;
  }
});
if (curTeam() === 1 && !shot) setTimeout(aiThrow, 800);
loop();
if (shot) setTimeout(() => { window.__shotReady = true; }, 300);
