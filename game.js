const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}

let sv = JSON.parse(localStorage.getItem('p5') || '{"st":150,"best":0,"lvl":1}');
function svD() {
  localStorage.setItem('p5', JSON.stringify(sv));
}

function oM(i) {
  if (i === 'rM') dR();
  document.getElementById(i).classList.add('on');
}

function cM(i) {
  document.getElementById(i).classList.remove('on');
}

function sT(n) {
  document.getElementById('t1').classList.toggle('on', n === 1);
  document.getElementById('t2').classList.toggle('on', n === 2);
  document.getElementById('v1').style.display = n === 1 ? 'block' : 'none';
  document.getElementById('v2').style.display = n === 2 ? 'block' : 'none';
}

function uM() {
  document.getElementById('sV').innerText = sv.st;
  const l = document.getElementById('tL');
  l.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    let n = sv.lvl + i;
    let d = document.createElement('div');
    d.className = 'it' + (i === 0 ? ' c' : '');
    d.innerHTML = '<div><b>Турнир ' + n + '</b><div class="muted">Награда: +' + (n * 50) + ' ⭐</div></div><b class="cyan">' + (i === 0 ? 'Играть' : 'Замок') + '</b>';
    l.appendChild(d);
  }
}

function dR() {
  const a = new Array(
    { n: 'Денис К.', s: 716675 },
    { n: 'Дмитрий Н.', s: 550825 },
    { n: 'Ты (Игрок)', s: sv.best },
    { n: 'Алексей В.', s: 25000 }
  );
  a.sort((x, y) => y.s - x.s);
  const b = document.getElementById('rL');
  b.innerHTML = '';
  a.forEach((p, i) => {
    let r = document.createElement('div');
    r.className = 'lr';
    r.innerHTML = '<span>' + (i + 1) + '. ' + p.n + '</span><b>' + p.s + '</b>';
    b.appendChild(r);
  });
}

const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');

let rnd = 1, rSc = 0, rGl = 15000, totSc = 0;
let maxB = 5, bLeft = 5, mult = 1, en = 4;
let st = 'PLAY', selC = -1, erC = 0;

let balls = new Array();
let pegs = new Array();
let walls = new Array();
let cards = new Array();
let slots = new Array(10000, 3000, 1000, 500, 1000, 3000, 10000);

const ups = new Array(
  { id: 'wl', ic: '📐', t: 'Стена Вправо' },
  { id: 'wr', ic: '📐', t: 'Стена Влево' },
  { id: 'sp', ic: '🎰', t: 'Слот +5000' },
  { id: 'gp', ic: '🌟', t: 'Золотой пин' },
  { id: 'er', ic: '🧽', t: 'Убрать 3 пина' },
  { id: 'eb', ic: '🔵', t: '+1 Шар' }
);

function go() {
  rnd = 1;
  rSc = 0;
  rGl = 15000;
  totSc = 0;
  maxB = 5;
  bLeft = 5;
  mult = 1;
  en = 4;
  st = 'PLAY';
  selC = -1;

  slots = new Array(10000, 3000, 1000, 500, 1000, 3000, 10000);
  balls = new Array();
  pegs = new Array();
  walls = new Array();

  for (let r = 0; r < 7; r++) {
    let c = r % 2 === 0 ? 7 : 6;
    let ox = (cv.width - (c - 1) * 46) / 2;
    for (let j = 0; j < c; j++) {
      pegs.push({ x: ox + j * 46, y: 75 + r * 42, r: 5, h: 0, g: false });
    }
  }

  walls.push(
    { x1: 30, y1: 100, x2: 80, y2: 135 },
    { x1: cv.width - 30, y1: 100, x2: cv.width - 80, y2: 135 }
  );

  gC();
  uG();
  document.getElementById('mS').classList.remove('on');
  document.getElementById('gS').classList.add('on');
}

function endG() {
  cM('pM');
  if (totSc > sv.best) sv.best = totSc;
  sv.st += Math.floor(totSc / 5000) + 20;
  sv.lvl++;
  svD();
  document.getElementById('gS').classList.remove('on');
  document.getElementById('mS').classList.add('on');
  uM();
}

function nxM() {
  if (bLeft < maxB) return;
  mult = mult === 1 ? 2 : (mult === 2 ? 5 : 1);
  document.getElementById('mB').innerText = 'Ставка: ' + mult + 'X';
}

function gC() {
  cards = new Array();
  for (let i = 0; i < 3; i++) {
    cards.push(ups.at(Math.floor(Math.random() * ups.length)));
  }
  const r = document.getElementById('cR');
  r.innerHTML = '';
  cards.forEach((c, i) => {
    let d = document.createElement('div');
    d.className = 'uc' + (selC === i ? ' s' : '');
    d.innerHTML = '<div style="font-size:20px">' + c.ic + '</div><div style="font-size:11px;font-weight:bold">' + c.t + '</div>';
    d.onclick = () => pC(i);
    r.appendChild(d);
  });
}

function rr() {
  if (en < 2) {
    oM('bM');
    return;
  }
  en -= 2;
  gC();
  uG();
}

function pC(i) {
  if (st !== 'UP') {
    document.getElementById('hB').innerText = 'СНАЧАЛА ДОКИДАЙ ВСЕ ШАРЫ!';
    return;
  }
  selC = i;
  gC();
  let c = cards.at(i);
  if (c.id === 'eb') {
    maxB++;
    nxR();
  } else if (c.id === 'wl' || c.id === 'wr') {
    st = 'PW';
    document.getElementById('hB').innerText = 'ТАПНИ ПО ПОЛЮ ДЛЯ СТЕНЫ';
  } else if (c.id === 'sp') {
    st = 'PS';
    document.getElementById('hB').innerText = 'НАЖМИ НА ЛУНКУ ВНИЗУ';
  } else if (c.id === 'gp') {
    st = 'PG';
    document.getElementById('hB').innerText = 'НАЖМИ НА ШТЫРЁК';
  } else if (c.id === 'er') {
    st = 'ER';
    erC = 3;
    document.getElementById('hB').innerText = 'УДАЛИ 3 ШТЫРЬКА';
  }
}

function nxR() {
  selC = -1;
  rnd++;
  rSc = 0;
  rGl = Math.floor(rGl * 1.6);
  bLeft = maxB;
  st = 'PLAY';
  gC();
  uG();
  document.getElementById('hB').innerText = 'РАУНД ' + rnd + '! БРОСАЙ ШАРЫ';
}

function uG() {
  document.getElementById('rN').innerText = rnd;
  document.getElementById('rS').innerText = rSc;
  document.getElementById('rG').innerText = rGl;
  document.getElementById('tS').innerText = totSc;
  document.getElementById('eV').innerText = en;
  document.getElementById('pF').style.width = Math.min(100, (rSc / rGl) * 100) + '%';
  let s = '';
  for (let i = 0; i < maxB; i++) {
    s += i < bLeft ? '🔵' : '⚫';
  }
  document.getElementById('bI').innerText = s;
}

cv.addEventListener('pointerdown', e => {
  const rc = cv.getBoundingClientRect();
  const x = (e.clientX - rc.left) * (cv.width / rc.width);
  const y = (e.clientY - rc.top) * (cv.height / rc.height);

  if (st === 'PLAY' && bLeft > 0) {
    bLeft--;
    uG();
    balls.push({
      x: Math.max(30, Math.min(cv.width - 30, x)),
      y: 25,
      vx: (Math.random() - 0.5) * 1.2,
      vy: 0,
      r: 8,
      b: false
    });
  } else if (st === 'PW') {
    let c = cards.at(selC);
    if (c.id === 'wl') walls.push({ x1: x - 26, y1: y - 15, x2: x + 26, y2: y + 15 });
    else walls.push({ x1: x + 26, y1: y - 15, x2: x - 26, y2: y + 15 });
    nxR();
  } else if (st === 'PS') {
    let idx = Math.floor(x / (cv.width / slots.length));
    if (idx >= 0 && idx < slots.length) {
      slots.splice(idx, 1, slots.at(idx) + 5000);
      nxR();
    }
  } else if (st === 'PG') {
    pegs.forEach(p => {
      if (Math.hypot(p.x - x, p.y - y) < 25) {
        p.g = true;
        nxR();
      }
    });
  } else if (st === 'ER') {
    for (let i = 0; i < pegs.length; i++) {
      let p = pegs.at(i);
      if (Math.hypot(p.x - x, p.y - y) < 25) {
        pegs.splice(i, 1);
        erC--;
        if (erC <= 0) nxR();
        else document.getElementById('hB').innerText = 'ОСТАЛОСЬ УДАЛИТЬ: ' + erC;
        break;
      }
    }
  }
});

function loop() {
  ctx.clearRect(0, 0, cv.width, cv.height);

  ctx.strokeStyle = '#00f0ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(20, 185);
  ctx.lineTo(cv.width - 20, 185);
  ctx.stroke();

  ctx.lineWidth = 6;
  walls.forEach(w => {
    ctx.beginPath();
    ctx.moveTo(w.x1, w.y1);
    ctx.lineTo(w.x2, w.y2);
    ctx.stroke();
  });

  pegs.forEach(p => {
    if (p.h > 0) p.h -= 0.05;
    ctx.fillStyle = p.h > 0 ? '#fff' : (p.g ? '#ffd700' : '#a882ff');
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + p.h * 2, 0, Math.PI * 2);
    ctx.fill();
  });

  let sw = cv.width / slots.length;
  slots.forEach((v, i) => {
    ctx.fillStyle = v >= 10000 ? '#ff007f' : (v >= 5000 ? '#0088ff' : '#3a1c6e');
    ctx.fillRect(i * sw + 2, cv.height - 42, sw - 4, 38);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(v * mult, i * sw + sw / 2, cv.height - 19);
  });

  for (let i = balls.length - 1; i >= 0; i--) {
    let b = balls.at(i);
    b.vy += 0.24;
    b.x += b.vx;
    b.y += b.vy;

    if (b.x < b.r) {
      b.x = b.r;
      b.vx *= -0.7;
    }
    if (b.x > cv.width - b.r) {
      b.x = cv.width - b.r;
      b.vx *= -0.7;
    }
    if (!b.b && Math.abs(b.y - 185) < 6) {
      b.b = true;
    }

    walls.forEach(w => {
      let dx = w.x2 - w.x1;
      let dy = w.y2 - w.y1;
      let t = Math.max(0, Math.min(1, ((b.x - w.x1) * dx + (b.y - w.y1) * dy) / (dx * dx + dy * dy)));
      let px = w.x1 + t * dx;
      let py = w.y1 + t * dy;
      let d = Math.hypot(b.x - px, b.y - py);
      if (d < b.r + 4) {
        let nx = (b.x - px) / d;
        let ny = (b.y - py) / d;
        let dot = b.vx * nx + b.vy * ny;
        b.vx -= 1.7 * dot * nx;
        b.vy -= 1.7 * dot * ny;
        b.x = px + nx * (b.r + 5);
        b.y = py + ny * (b.r + 5);
      }
    });

    pegs.forEach(p => {
      let dx = b.x - p.x;
      let dy = b.y - p.y;
      let d = Math.hypot(dx, dy);
      if (d < b.r + p.r) {
        p.h = 1;
        if (p.g) {
          rSc += 2000 * mult;
          totSc += 2000 * mult;
          uG();
        }
        let a = Math.atan2(dy, dx);
        let sp = Math.hypot(b.vx, b.vy) * 0.65;
        b.vx = Math.cos(a) * sp + (Math.random() - 0.5) * 0.7;
        b.vy = Math.sin(a) * sp;
        b.x += Math.cos(a) * (b.r + p.r - d);
        b.y += Math.sin(a) * (b.r + p.r - d);
      }
    });

    ctx.fillStyle = b.b ? '#ff00ff' : '#00f0ff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();

    if (b.y > cv.height - 42) {
      let idx = Math.floor(b.x / sw);
      if (idx >= 0 && idx < slots.length) {
        let e = slots.at(idx) * mult * (b.b ? 2 : 1);
        rSc += e;
        totSc += e;
        uG();
      }
      balls.splice(i, 1);
      if (bLeft === 0 && balls.length === 0) {
        if (rSc >= rGl) {
          st = 'UP';
          document.getElementById('hB').innerText = 'ЦЕЛЬ НАБРАНА! ВЫБЕРИ АПГРЕЙД 👇';
        } else {
          endG();
        }
      }
    }
  }
  requestAnimationFrame(loop);
}

uM();
loop();
