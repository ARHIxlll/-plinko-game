const tg = window.Telegram && window.Telegram.WebApp;
if (tg) { tg.ready(); tg.expand(); }
let userName = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user && tg.initDataUnsafe.user.first_name) || 'Игрок';
const defSave = { stars: 150, bestT: 0, bestE: 0, bestC: 0, vibro: true, audio: true, ctrl: 'auto', trail: 'none', owned: new Array('none') };
let save = Object.assign({}, defSave, JSON.parse(localStorage.getItem('luck_v4') || '{}'));
if (!Array.isArray(save.owned)) save.owned = new Array('none');

function saveGame() { localStorage.setItem('luck_v4', JSON.stringify(save)); }

let actx = null;
function playSnd(type, pitch) {
  if (!save.audio) return;
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const o = actx.createOscillator(), g = actx.createGain(), now = actx.currentTime;
    o.connect(g); g.connect(actx.destination);
    if (type === 'hit') {
      o.type = 'sine'; o.frequency.setValueAtTime(320 + (pitch || 0) * 35, now);
      g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      o.start(now); o.stop(now + 0.08);
    } else if (type === 'shoot') {
      o.type = 'triangle'; o.frequency.setValueAtTime(220, now); o.frequency.exponentialRampToValueAtTime(90, now + 0.12);
      g.gain.setValueAtTime(0.12, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      o.start(now); o.stop(now + 0.12);
    } else if (type === 'slot') {
      o.type = 'triangle'; o.frequency.setValueAtTime(520, now); o.frequency.setValueAtTime(780, now + 0.07);
      g.gain.setValueAtTime(0.14, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      o.start(now); o.stop(now + 0.2);
    } else if (type === 'win') {
      o.type = 'sine'; o.frequency.setValueAtTime(440, now); o.frequency.setValueAtTime(660, now + 0.1); o.frequency.setValueAtTime(880, now + 0.2);
      g.gain.setValueAtTime(0.15, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      o.start(now); o.stop(now + 0.35);
    }
  } catch (e) {}
}

function vibro(t) {
  if (!save.vibro || !tg || !tg.HapticFeedback) return;
  if (t === 'hit') tg.HapticFeedback.impactOccurred('light');
  else if (t === 'slot') tg.HapticFeedback.impactOccurred('medium');
  else if (t === 'win') tg.HapticFeedback.notificationOccurred('success');
}

function toggleVibro() { save.vibro = !save.vibro; saveGame(); updStars(); }
function toggleAudio() { save.audio = !save.audio; saveGame(); updStars(); }
function setCtrl(c) { save.ctrl = c; saveGame(); updStars(); }
function shareGame() {
  const best = Math.max(save.bestT, save.bestE, save.bestC).toLocaleString('ru-RU');
  const txt = '🔥 Мой рекорд в «Шар падает вниз»: ' + best + ' очков! Сможешь побить?';
  if (tg && tg.switchInlineQuery) tg.switchInlineQuery(txt);
  else alert(txt);
}
function goScr(id) {
  document.querySelectorAll('.scr').forEach(s => s.classList.remove('on'));
  document.getElementById(id).classList.add('on');
  updStars();
}
function oM(id) { if (id === 'mShop') renderShop(); document.getElementById(id).classList.add('on'); }
function cM(id) { document.getElementById(id).classList.remove('on'); }

const trailShop = new Array(
  { id: 'none', name: 'Без следа (Базовый)', price: 0 },
  { id: 'smoke', name: '💨 Дымчатый серый', price: 250 },
  { id: 'neon', name: '⚡ Неоновый циан', price: 1000 },
  { id: 'fire', name: '🔥 Огненное пламя', price: 5000 },
  { id: 'rainbow', name: '🌈 Радужный перелив', price: 15000 }
);

function renderShop() {
  const box = document.getElementById('trailList'); box.innerHTML = '';
  trailShop.forEach(t => {
    const owned = save.owned.includes(t.id), eq = save.trail === t.id;
    const row = document.createElement('div');
    row.className = 'tr-item' + (eq ? ' eq' : '');
    const btnTxt = eq ? '✅ Выбран' : (owned ? 'Надеть' : ('⭐ ' + t.price));
    row.innerHTML = '<span>' + t.name + '</span><button class="tr-btn">' + btnTxt + '</button>';
    row.querySelector('button').onclick = () => {
      if (owned) { save.trail = t.id; }
      else if (save.stars >= t.price) { save.stars -= t.price; save.owned.push(t.id); save.trail = t.id; playSnd('win'); }
      else { alert('Недостаточно звезд ⭐'); return; }
      saveGame(); updStars(); renderShop();
    };
    box.appendChild(row);
  });
}

function updStars() {
  document.getElementById('st0').innerText = save.stars;
  document.getElementById('st1').innerText = save.stars;
  document.getElementById('infBest').innerText = save.bestE.toLocaleString('ru-RU');
  document.getElementById('chaosBest').innerText = save.bestC.toLocaleString('ru-RU');
  document.getElementById('btnSnd').innerText = 'Виброотклик: ' + (save.vibro ? 'ВКЛ' : 'ВЫКЛ');
  document.getElementById('btnAud').innerText = 'Звуки: ' + (save.audio ? 'ВКЛ' : 'ВЫКЛ');
  document.getElementById('ctlAuto').classList.toggle('on', save.ctrl === 'auto');
  document.getElementById('ctlTap').classList.toggle('on', save.ctrl === 'tap');
  document.getElementById('ctlDrag').classList.toggle('on', save.ctrl === 'drag');
}

let gameMode = 'T', superActive = false;
function toLobby() {
  superActive = false;
  document.getElementById('btnSup').innerText = '⭐ Золотой (50 ⭐)';
  document.getElementById('btnSup').style.borderColor = '#ffea00';
  renderLobbyLB(); goScr('s1');
}

function setMode(m) {
  gameMode = m;
  document.getElementById('mdT').classList.toggle('on', m === 'T');
  document.getElementById('mdE').classList.toggle('on', m === 'E');
  document.getElementById('mdC').classList.toggle('on', m === 'C');
  document.getElementById('boxT').classList.toggle('hidden', m !== 'T');
  document.getElementById('boxE').classList.toggle('hidden', m !== 'E');
  document.getElementById('boxC').classList.toggle('hidden', m !== 'C');
}
function buySuper() {
  if (superActive) return;
  if (save.stars < 50) { alert('Недостаточно звезд!'); return; }
  save.stars -= 50; saveGame(); updStars(); superActive = true;
  document.getElementById('btnSup').innerText = '✅ Золотой активен';
  document.getElementById('btnSup').style.borderColor = '#00f0ff';
}

function renderLobbyLB() {
  const box = document.getElementById('lbList'); box.innerHTML = '';
  const rows = new Array(
    { pos: 1, name: 'Лига Конструктора', pts: '250 000+', me: false },
    { pos: 2, name: 'Серебряный порог', pts: '120 000+', me: false },
    { pos: 3, name: 'Бронзовый порог', pts: '60 000+', me: false },
    { pos: '★', name: userName + ' (Твой рекорд)', pts: save.bestT.toLocaleString('ru-RU'), me: true }
  );
  rows.forEach(r => {
    const d = document.createElement('div');
    d.className = 'lb-row' + (r.me ? ' me' : '');
    d.innerHTML = '<span><b class="gold-txt">' + r.pos + '</b> &nbsp;' + r.name + '</span><b>' + r.pts + '</b>';
    box.appendChild(d);
  });
}

const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const goalsT = new Array(5000, 10000, 18000, 30000, 48000, 75000, 110000, 160000, 230000, 320000, 450000, 650000);
let rnd = 1, rGoal = 5000, rScore = 0, totScore = 0, en = 2, mult = 1, shields = 3, shake = 0;
let phase = 'UPGRADE', selCardIdx = -1, selectTargetType = '', energyThreshold = 5000;
let activeCtrl = 'auto', splitNext = false, magnetOn = false, goldRain = false, dragging = false;
let ammoQueue = new Array(), currentShots = new Array(), balls = new Array(), pegs = new Array();
let rails = new Array(), sideBumpers = new Array(), floatTexts = new Array(), sparks = new Array(), cards = new Array();
let slots = new Array(1000, 1000, 5000, 2500, 5000, 1000, 1000);
let slotFlash = new Array(0, 0, 0, 0, 0, 0, 0);
let cannon = { x: 190, dir: 1, speed: 2.2, minX: 66, maxX: 314 };

const upgradePool = new Array(
  { id: 'norm_ball', rar: 'common', tag: 'ОБЫЧНАЯ', w: 20, ico: '🔵', title: '+1 Шар', desc: 'Больше бросков' },
  { id: 'rail_r', rar: 'common', tag: 'ОБЫЧНАЯ', w: 18, ico: '📐', title: 'Рельс вправо', desc: 'Ставится на поле' },
  { id: 'rail_l', rar: 'common', tag: 'ОБЫЧНАЯ', w: 18, ico: '📐', title: 'Рельс влево', desc: 'Ставится на поле' },
  { id: 'slot_up', rar: 'common', tag: 'ОБЫЧНАЯ', w: 18, ico: '🎰', title: 'Слот +2500', desc: 'Усилить лунку' },
  { id: 'gold_ball', rar: 'rare', tag: 'РЕДКАЯ', w: 14, ico: '🟡', title: '+1 Золотой', desc: 'Очки x2 за всё' },
  { id: 'pin_gold', rar: 'rare', tag: 'РЕДКАЯ', w: 13, ico: '🌟', title: '2 Золотых пина', desc: '+500 при ударе' },
  { id: 'pin_pink', rar: 'rare', tag: 'РЕДКАЯ', w: 13, ico: '🔮', title: '2 Неон-пина', desc: 'Золотит шар' },
  { id: 'split_shot', rar: 'epic', tag: 'ЭПИК', w: 7, ico: '⚡', title: 'Мульти-выстрел', desc: '1-й шар надвое' },
  { id: 'pin_bomb', rar: 'epic', tag: 'ЭПИК', w: 7, ico: '💣', title: 'Взрывной пин', desc: 'Волна очков +3000' },
  { id: 'add_shield', rar: 'epic', tag: 'ЭПИК', w: 6, ico: '🛡️', title: '+1 Щит', desc: 'Защита раунда' },
  { id: 'gold_rain', rar: 'legend', tag: 'ЛЕГЕНДА', w: 2, ico: '👑', title: 'Золотой дождь', desc: 'Все шары x2 на раунд' },
  { id: 'slot_x2', rar: 'legend', tag: 'ЛЕГЕНДА', w: 2, ico: '💎', title: 'Джекпот x2', desc: 'Удвоить лунку' },
  { id: 'magnet', rar: 'legend', tag: 'ЛЕГЕНДА', w: 2, ico: '🧲', title: 'Магнит центра', desc: 'Тянет в центр' }
);
function buildBoard(layoutIdx) {
  pegs = new Array();
  const mode = layoutIdx % 5;
  for (let r = 0; r < 9; r++) {
    let cols = r % 2 === 0 ? 7 : 6;
    if (mode === 1) cols = Math.min(7, 3 + Math.floor(r * 0.6));
    else if (mode === 2) cols = 7 - Math.abs(4 - r);
    const stepX = 42, startX = (cv.width - (cols - 1) * stepX) / 2, y = 95 + r * 32;
    for (let c = 0; c < cols; c++) {
      if (mode === 3 && r > 1 && r < 7 && (c === 2 || c === 3)) continue;
      const offY = mode === 4 ? Math.sin(c * 1.1) * 7 : 0;
      let type = (r === 2 && c >= 1 && c <= cols - 2) ? 'G' : ((r === 4 && (c === 1 || c === cols - 2)) ? 'P' : 'N');
      pegs.push({ x: startX + c * stepX, y: y + offY, r: 4, type: type, hit: 0 });
    }
  }
  sideBumpers = new Array(
    { x1: 0, y1: 55, x2: 38, y2: 115 }, { x1: 38, y1: 115, x2: 26, y2: 175 },
    { x1: 26, y1: 175, x2: 44, y2: 235 }, { x1: 44, y1: 235, x2: 28, y2: 295 },
    { x1: 28, y1: 295, x2: 42, y2: 355 }, { x1: 42, y1: 355, x2: 24, y2: 400 },
    { x1: cv.width, y1: 55, x2: cv.width - 38, y2: 115 }, { x1: cv.width - 38, y1: 115, x2: cv.width - 26, y2: 175 },
    { x1: cv.width - 26, y1: 175, x2: cv.width - 44, y2: 235 }, { x1: cv.width - 44, y1: 235, x2: cv.width - 28, y2: 295 },
    { x1: cv.width - 28, y1: 295, x2: cv.width - 42, y2: 355 }, { x1: cv.width - 42, y1: 355, x2: cv.width - 24, y2: 400 }
  );
}

function startGame() {
  rnd = 1; totScore = 0; en = 2; mult = 1; shields = 3; rails = new Array();
  slots = new Array(1000, 1000, 5000, 2500, 5000, 1000, 1000);
  slotFlash = new Array(0, 0, 0, 0, 0, 0, 0);
  ammoQueue = new Array('N', 'N', 'N', 'N', 'N');
  if (superActive) ammoQueue.push('G');
  balls = new Array(); floatTexts = new Array(); sparks = new Array();
  buildBoard(gameMode === 'T' ? 0 : Math.floor(Math.random() * 5));
  goScr('s2'); prepareRound();
}

function getRoundGoal(r) {
  if (gameMode === 'T') return goalsT.at(Math.min(r - 1, goalsT.length - 1));
  return Math.floor(5000 * Math.pow(1.36, r - 1) / 500) * 500;
}

function prepareRound() {
  rGoal = getRoundGoal(rnd); rScore = 0; energyThreshold = Math.max(5000, Math.floor(rGoal * 0.6));
  selCardIdx = -1; selectTargetType = ''; phase = 'UPGRADE';
  splitNext = false; magnetOn = false; goldRain = false;
  if (gameMode !== 'T' && rnd > 1 && (rnd - 1) % 5 === 0) buildBoard(Math.floor(rnd / 5));
  activeCtrl = save.ctrl;
  let subInfo = '';
  if (gameMode === 'C') {
    const ctrls = new Array('auto', 'tap', 'drag');
    activeCtrl = ctrls.at(Math.floor(Math.random() * 3));
    slots = slots.map(v => Math.max(1000, Math.abs(v))).sort(() => Math.random() - 0.5);
    const badIdx = Math.floor(Math.random() * slots.length);
    slots.splice(badIdx, 1, -2500);
    const names = { auto: '⚡ АВТО-ПУШКА', tap: '🎯 ТАП В ТОЧКУ', drag: '🕹️ ПРИЦЕЛ' };
    subInfo = names[activeCtrl] + ' • 💀 МИНУС-ЛУНКА!';
  }
  const ban = document.getElementById('rndBanner');
  document.getElementById('rbTitle').innerText = 'Раунд ' + rnd + (gameMode === 'T' ? ' / 12' : '');
  document.getElementById('rbGoal').innerText = rGoal.toLocaleString('ru-RU');
  document.getElementById('rbSub').innerText = subInfo;
  ban.classList.remove('hidden'); setTimeout(() => ban.classList.add('hidden'), 1550);
  rollCards(); switchBottomPanel('UPGRADE'); updUI();
}
function switchBottomPanel(m) {
  document.getElementById('panUp').classList.toggle('hidden', m !== 'UPGRADE');
  document.getElementById('panPlay').classList.toggle('hidden', m !== 'PLAY');
}

function rollCards() {
  cards = new Array(); const pool = upgradePool.slice();
  for (let i = 0; i < 3; i++) {
    let totalW = 0; pool.forEach(item => totalW += item.w);
    let rndW = Math.random() * totalW, chosen = 0;
    for (let j = 0; j < pool.length; j++) {
      rndW -= pool.at(j).w;
      if (rndW <= 0) { chosen = j; break; }
    }
    cards.push(pool.at(chosen)); pool.splice(chosen, 1);
  }
  renderCards();
}

function rerollCards() {
  if (en < 2) { oM('mBon'); return; }
  en -= 2; selCardIdx = -1; selectTargetType = ''; rollCards(); updUI();
}

function renderCards() {
  const row = document.getElementById('cardsRow'); row.innerHTML = '';
  cards.forEach((c, i) => {
    const el = document.createElement('div');
    el.className = 'up-card ' + c.rar + (selCardIdx === i ? ' sel' : '');
    el.innerHTML = '<div class="uc-tag">' + c.tag + '</div><div class="uc-ico">' + c.ico + '</div><div class="uc-lbl">' + c.title + '</div><div class="uc-desc">' + c.desc + '</div>';
    el.onclick = () => pickCard(i); row.appendChild(el);
  });
}

function pickCard(i) {
  if (phase !== 'UPGRADE' && phase !== 'PLACE') return;
  selCardIdx = i; renderCards(); const c = cards.at(i);
  if (c.id === 'gold_ball') { if (ammoQueue.length < 9) ammoQueue.push('G'); beginShooting(); }
  else if (c.id === 'norm_ball') { if (ammoQueue.length < 9) ammoQueue.push('N'); beginShooting(); }
  else if (c.id === 'split_shot') { splitNext = true; beginShooting(); }
  else if (c.id === 'gold_rain') { goldRain = true; beginShooting(); }
  else if (c.id === 'magnet') { magnetOn = true; beginShooting(); }
  else if (c.id === 'add_shield') { shields = Math.min(5, shields + 1); beginShooting(); }
  else if (c.id === 'rail_r' || c.id === 'rail_l') {
    phase = 'PLACE'; selectTargetType = c.id;
    document.getElementById('upHint').innerText = '👇 ТАПНИ ПО ПОЛЮ — ПОСТАВИТЬ РЕЛЬС';
  } else if (c.id === 'slot_up' || c.id === 'slot_x2') {
    phase = 'PLACE'; selectTargetType = c.id;
    document.getElementById('upHint').innerText = '👇 НАЖМИ НА ЛЮБУЮ ЛУНКУ ВНИЗУ';
  } else if (c.id === 'pin_gold' || c.id === 'pin_pink' || c.id === 'pin_bomb') {
    let added = 0, need = c.id === 'pin_bomb' ? 1 : 2;
    const tCode = c.id === 'pin_gold' ? 'G' : (c.id === 'pin_pink' ? 'P' : 'B');
    pegs.slice().sort(() => Math.random() - 0.5).forEach(p => {
      if (added < need && p.type === 'N') { p.type = tCode; p.hit = 1; added++; }
    });
    beginShooting();
  }
}
function beginShooting() {
  phase = 'PLAY'; selectTargetType = '';
  currentShots = goldRain ? ammoQueue.map(() => 'G') : ammoQueue.slice();
  const hints = { auto: '⚡ ТАПНИ В НУЖНЫЙ МОМЕНТ — ВЫСТРЕЛ', tap: '🎯 ТАПНИ В ЛЮБУЮ ТОЧКУ — ПРИЦЕЛЬНЫЙ СБРОС', drag: '🕹️ ПОВЕДИ ПАЛЬЦЕМ ДЛЯ ПРИЦЕЛА И ОТПУСТИ' };
  document.getElementById('playHint').innerText = hints[activeCtrl] || hints.auto;
  switchBottomPanel('PLAY'); updUI();
}

function cycleMult() {
  if (currentShots.length < ammoQueue.length) return;
  mult = mult === 1 ? 2 : (mult === 2 ? 3 : 1);
  document.getElementById('multTxt').innerText = mult + 'X';
}

function updUI() {
  const cap = document.getElementById('ammoBox'); cap.innerHTML = '';
  (phase === 'PLAY' ? currentShots : ammoQueue).forEach(t => {
    const d = document.createElement('div');
    d.className = 'ball-dot' + (t === 'G' || goldRain ? ' gold' : ''); cap.appendChild(d);
  });
  document.getElementById('enVal').innerText = en;
  document.getElementById('enBadge').innerText = en;
  document.getElementById('scCur').innerText = rScore.toLocaleString('ru-RU');
  document.getElementById('scGoal').innerText = rGoal.toLocaleString('ru-RU');
  document.getElementById('progFill').style.width = Math.min(100, (rScore / rGoal) * 100) + '%';
}

function fireBall() {
  if (phase !== 'PLAY' || currentShots.length === 0) return;
  const bType = currentShots.shift(); updUI(); vibro('hit'); playSnd('shoot');
  const isG = bType === 'G' || goldRain;
  const baseVx = activeCtrl === 'auto' ? cannon.dir * 0.45 : (Math.random() - 0.5) * 0.25;
  balls.push({ x: cannon.x, y: 46, vx: baseVx, vy: 1.7, r: 10.5, gold: isG, stuck: 0, trail: new Array() });
  if (splitNext) {
    splitNext = false;
    balls.push({ x: cannon.x + 8, y: 46, vx: baseVx + 1.4, vy: 1.7, r: 10.5, gold: isG, stuck: 0, trail: new Array() });
  }
}

function getCanvasPos(e) {
  const rc = cv.getBoundingClientRect();
  return { x: (e.clientX - rc.left) * (cv.width / rc.width), y: (e.clientY - rc.top) * (cv.height / rc.height) };
}

cv.addEventListener('pointerdown', e => {
  const pt = getCanvasPos(e);
  if (phase === 'PLACE') {
    if (selectTargetType === 'rail_r' || selectTargetType === 'rail_l') {
      const cy = Math.max(95, Math.min(340, pt.y)), cx = Math.max(70, Math.min(cv.width - 70, pt.x));
      if (gameMode !== 'T' && rails.length >= 4) rails.shift();
      if (selectTargetType === 'rail_r') rails.push({ x1: cx - 24, y1: cy - 12, x2: cx + 24, y2: cy + 12 });
      else rails.push({ x1: cx + 24, y1: cy - 12, x2: cx - 24, y2: cy + 12 });
      beginShooting();
    } else if (selectTargetType === 'slot_up' || selectTargetType === 'slot_x2') {
      const idx = Math.floor((pt.x - 24) / ((cv.width - 48) / slots.length));
      if (idx >= 0 && idx < slots.length) {
        const cur = slots.at(idx);
        const nextV = selectTargetType === 'slot_x2' ? cur * 2 : cur + 2500;
        slots.splice(idx, 1, Math.min(250000, nextV));
        slotFlash.splice(idx, 1, 1); beginShooting();
      }
    }
    return;
  }
  if (phase !== 'PLAY' || currentShots.length === 0) return;
  if (activeCtrl === 'auto') fireBall();
  else if (activeCtrl === 'tap') { cannon.x = Math.max(cannon.minX, Math.min(cannon.maxX, pt.x)); fireBall(); }
  else if (activeCtrl === 'drag') { dragging = true; cannon.x = Math.max(cannon.minX, Math.min(cannon.maxX, pt.x)); }
});

cv.addEventListener('pointermove', e => {
  if (dragging && activeCtrl === 'drag' && phase === 'PLAY') {
    cannon.x = Math.max(cannon.minX, Math.min(cannon.maxX, getCanvasPos(e).x));
  }
});
cv.addEventListener('pointerup', () => { if (dragging) { dragging = false; fireBall(); } });
function checkRoundEnd() {
  if (phase === 'PLAY' && currentShots.length === 0 && balls.length === 0) {
    phase = 'END'; setTimeout(showRoundResult, 450);
  }
}

function showRoundResult() {
  const passed = rScore >= rGoal;
  document.getElementById('rowShields').classList.toggle('hidden', gameMode === 'T');
  if (passed) {
    vibro('win'); playSnd('win'); en += 1;
    document.getElementById('resHead').innerText = 'РЕЗУЛЬТАТЫ';
    document.getElementById('resTitle').innerText = 'Раунд ' + rnd + ' пройден!';
    document.getElementById('resTitle').style.color = '#ff4dff';
    document.getElementById('resRnd').innerText = rScore.toLocaleString('ru-RU');
    document.getElementById('resEn').innerText = '1';
    document.getElementById('resSh').innerText = '🛡️'.repeat(shields);
    document.getElementById('resTot').innerText = totScore.toLocaleString('ru-RU');
    document.getElementById('resSub').innerText = 'Прогресс сохранен';
    if (gameMode === 'T' && rnd >= 12) {
      document.getElementById('resTitle').innerText = '🏆 ТУРНИР ПРОЙДЕН!';
      document.getElementById('resBtn').innerText = 'ЗАБРАТЬ НАГРАДУ ⭐';
      document.getElementById('resBtn').onclick = () => finishRun();
    } else {
      document.getElementById('resBtn').innerText = 'ПРОДОЛЖИТЬ';
      document.getElementById('resBtn').onclick = () => { cM('mRes'); rnd++; prepareRound(); };
    }
  } else if (gameMode !== 'T' && shields > 1) {
    shields--;
    document.getElementById('resHead').innerText = 'ЩИТ СРАБОТАЛ';
    document.getElementById('resTitle').innerText = 'Цель не набрана (-1 🛡️)';
    document.getElementById('resTitle').style.color = '#ffea00';
    document.getElementById('resRnd').innerText = rScore.toLocaleString('ru-RU');
    document.getElementById('resEn').innerText = '0';
    document.getElementById('resSh').innerText = '🛡️'.repeat(shields);
    document.getElementById('resTot').innerText = totScore.toLocaleString('ru-RU');
    document.getElementById('resSub').innerText = 'Забег продолжается!';
    document.getElementById('resBtn').innerText = 'ДАЛЬШЕ';
    document.getElementById('resBtn').onclick = () => { cM('mRes'); rnd++; prepareRound(); };
  } else {
    document.getElementById('resHead').innerText = 'ИГРА ОКОНЧЕНА';
    document.getElementById('resTitle').innerText = 'Цель раунда не достигнута';
    document.getElementById('resTitle').style.color = '#ff3b6b';
    document.getElementById('resRnd').innerText = rScore.toLocaleString('ru-RU');
    document.getElementById('resEn').innerText = '0';
    document.getElementById('resSh').innerText = '💔';
    document.getElementById('resTot').innerText = totScore.toLocaleString('ru-RU');
    document.getElementById('resSub').innerText = 'Награда начислена в профиль';
    document.getElementById('resBtn').innerText = 'В МЕНЮ';
    document.getElementById('resBtn').onclick = () => finishRun();
  }
  oM('mRes');
}

function finishRun() {
  cM('mPau'); cM('mRes');
  const multStar = gameMode === 'C' ? 1.5 : 1;
  save.stars += Math.max(15, Math.floor((totScore / 3500) * multStar));
  if (gameMode === 'T' && totScore > save.bestT) save.bestT = totScore;
  if (gameMode === 'E' && totScore > save.bestE) save.bestE = totScore;
  if (gameMode === 'C' && totScore > save.bestC) save.bestC = totScore;
  saveGame(); toLobby();
}

function collideSegment(b, x1, y1, x2, y2, bounce) {
  const dx = x2 - x1, dy = y2 - y1, lenSq = dx * dx + dy * dy;
  const t = Math.max(0, Math.min(1, ((b.x - x1) * dx + (b.y - y1) * dy) / lenSq));
  const px = x1 + t * dx, py = y1 + t * dy, dist = Math.hypot(b.x - px, b.y - py);
  if (dist < b.r + 3.5 && dist > 0.001) {
    const nx = (b.x - px) / dist, ny = (b.y - py) / dist, dot = b.vx * nx + b.vy * ny;
    if (dot < 0) { b.vx -= (1 + bounce) * dot * nx; b.vy -= (1 + bounce) * dot * ny; }
    b.x = px + nx * (b.r + 4); b.y = py + ny * (b.r + 4); return true;
  }
  return false;
}
function addSparks(x, y, col) {
  for (let i = 0; i < 7; i++) {
    const a = Math.random() * Math.PI * 2, s = 1.2 + Math.random() * 2.5;
    sparks.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, col: col });
  }
}

function loop() {
  ctx.save();
  if (shake > 0) { ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.85; if (shake < 0.4) shake = 0; }
  ctx.clearRect(-10, -10, cv.width + 20, cv.height + 20);
  if (activeCtrl === 'auto') {
    cannon.x += cannon.dir * cannon.speed;
    if (cannon.x >= cannon.maxX) { cannon.x = cannon.maxX; cannon.dir = -1; }
    if (cannon.x <= cannon.minX) { cannon.x = cannon.minX; cannon.dir = 1; }
  } else if (activeCtrl === 'drag' && dragging && phase === 'PLAY') {
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)'; ctx.setLineDash(new Array(5, 5)); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cannon.x, 42); ctx.lineTo(cannon.x, 380); ctx.stroke(); ctx.setLineDash(new Array());
  }
  ctx.fillStyle = '#2b1854'; ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 2;
  ctx.fillRect(cannon.x - 17, 6, 34, 26); ctx.strokeRect(cannon.x - 17, 6, 34, 26);
  ctx.fillStyle = '#00f0ff'; ctx.fillRect(cannon.x - 12, 32, 24, 6);
  ctx.fillStyle = '#1b2847'; ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 55); sideBumpers.slice(0, 6).forEach(s => ctx.lineTo(s.x2, s.y2)); ctx.lineTo(0, 400); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cv.width, 55); sideBumpers.slice(6, 12).forEach(s => ctx.lineTo(s.x2, s.y2)); ctx.lineTo(cv.width, 400); ctx.closePath(); ctx.fill(); ctx.stroke();
  rails.forEach(r => {
    ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(r.x1, r.y1); ctx.lineTo(r.x2, r.y2); ctx.stroke();
  });
  pegs.forEach(p => {
    if (p.hit > 0) p.hit -= 0.06;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r + p.hit * 2.5, 0, Math.PI * 2);
    ctx.fillStyle = p.hit > 0 ? '#fff' : (p.type === 'G' ? '#ffd700' : (p.type === 'P' ? '#ff33ff' : (p.type === 'B' ? '#ff3b6b' : '#6e738a')));
    ctx.fill();
  });
  const marginX = 24, sw = (cv.width - marginX * 2) / slots.length, slotTop = cv.height - 82, slotH = 74;
  slots.forEach((val, i) => {
    const sx = marginX + i * sw, fl = slotFlash.at(i), neg = val < 0;
    if (fl > 0) slotFlash.splice(i, 1, Math.max(0, fl - 0.05));
    ctx.fillStyle = fl > 0 ? '#ff66ff' : (neg ? '#4a0d1c' : (i === 3 ? '#4a148c' : (val >= 5000 ? '#311b6b' : '#1f1047')));
    ctx.strokeStyle = selectTargetType.startsWith('slot') ? '#ffea00' : (neg ? '#ff3b6b' : (i === 3 ? '#ff00ff' : '#00e5ff'));
    ctx.lineWidth = selectTargetType.startsWith('slot') ? 2.5 : 1.5;
    ctx.fillRect(sx + 2, slotTop, sw - 4, slotH); ctx.strokeRect(sx + 2, slotTop, sw - 4, slotH);
    ctx.save(); ctx.translate(sx + sw / 2, slotTop + slotH / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = neg ? '#ff5277' : (val >= 5000 ? '#ffea00' : '#00f0ff'); ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(val * mult, 0, 0); ctx.restore();
  });
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls.at(i);
    b.trail.push({ x: b.x, y: b.y }); if (b.trail.length > 9) b.trail.shift();
    if (magnetOn) b.vx += (cv.width / 2 - b.x) * 0.0009;
    b.vy += 0.24; b.x += b.vx; b.y += b.vy;
    if (Math.hypot(b.vx, b.vy) < 0.45) {
      b.stuck++;
      if (b.stuck > 90) {
        const comp = 500 * mult * (b.gold ? 2 : 1); rScore += comp; totScore += comp;
        floatTexts.push({ x: b.x, y: b.y - 8, txt: '💨 +' + comp, life: 1, col: '#00f0ff' });
        updUI(); balls.splice(i, 1); checkRoundEnd(); continue;
      }
    } else b.stuck = 0;
    if (b.x < 28) { b.x = 28; b.vx = Math.abs(b.vx) * 0.75 + 0.6; }
    if (b.x > cv.width - 28) { b.x = cv.width - 28; b.vx = -Math.abs(b.vx) * 0.75 - 0.6; }
    sideBumpers.forEach((s, idx) => { if (collideSegment(b, s.x1, s.y1, s.x2, s.y2, 0.75)) { b.vx += idx < 6 ? 1.1 : -1.1; b.vy = Math.max(b.vy, 1.2); vibro('hit'); playSnd('hit', 1); } });
    rails.forEach(r => { if (collideSegment(b, r.x1, r.y1, r.x2, r.y2, 0.78)) { vibro('hit'); playSnd('hit', 2); } });
    for (let j = i - 1; j >= 0; j--) {
      const b2 = balls.at(j), dx = b.x - b2.x, dy = b.y - b2.y, d = Math.hypot(dx, dy), minD = b.r + b2.r;
      if (d < minD && d > 0.01) {
        const nx = dx / d, ny = dy / d, ov = (minD - d) * 0.5;
        b.x += nx * ov; b.y += ny * ov; b2.x -= nx * ov; b2.y -= ny * ov;
        const dv = (b.vx - b2.vx) * nx + (b.vy - b2.vy) * ny;
        if (dv < 0) { b.vx -= dv * nx * 0.8; b.vy -= dv * ny * 0.8; b2.vx += dv * nx * 0.8; b2.vy += dv * ny * 0.8; }
      }
    }
    pegs.forEach(p => {
      const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy);
      if (d < b.r + p.r && d > 0.001) {
        p.hit = 1; vibro('hit'); playSnd('hit', p.type === 'N' ? 0 : 4);
        if (p.type === 'G') { const bn = 500 * mult * (b.gold ? 2 : 1); rScore += bn; totScore += bn; addSparks(p.x, p.y, '#ffd700'); updUI(); }
        else if (p.type === 'P') { b.gold = true; addSparks(p.x, p.y, '#ff33ff'); }
        else if (p.type === 'B') { const bn = 3000 * mult; rScore += bn; totScore += bn; shake = 7; p.type = 'N'; addSparks(p.x, p.y, '#ff3b6b'); floatTexts.push({ x: p.x, y: p.y - 10, txt: '💥 +' + bn, life: 1, col: '#ff3b6b' }); updUI(); }
        const ang = Math.atan2(dy, dx), spd = Math.max(2.0, Math.hypot(b.vx, b.vy) * 0.64);
        b.vx = Math.cos(ang) * spd + (Math.random() - 0.5) * 0.55; b.vy = Math.sin(ang) * spd;
        b.x = p.x + Math.cos(ang) * (b.r + p.r + 0.5); b.y = p.y + Math.sin(ang) * (b.r + p.r + 0.5);
      }
    });
    if (save.trail !== 'none') {
      b.trail.forEach((pt, idx) => {
        const al = (idx + 1) / b.trail.length * 0.55;
        const cols = { smoke: 'rgba(180,190,210,' + al + ')', neon: 'rgba(0,240,255,' + al + ')', fire: 'rgba(255,110,0,' + al + ')', rainbow: 'hsla(' + ((Date.now() / 4 + idx * 35) % 360) + ',100%,60%,' + al + ')' };
        ctx.fillStyle = cols[save.trail] || cols.neon;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, b.r * ((idx + 1) / b.trail.length), 0, Math.PI * 2); ctx.fill();
      });
    }
    const grad = ctx.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, b.r);
    if (b.gold) { grad.addColorStop(0, '#fff9c4'); grad.addColorStop(0.5, '#ffea00'); grad.addColorStop(1, '#ff8f00'); }
    else { grad.addColorStop(0, '#b3e5fc'); grad.addColorStop(0.5, '#00b0ff'); grad.addColorStop(1, '#304ffe'); }
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fillStyle = grad; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5; ctx.stroke();
    if (b.y > slotTop + 8) {
      let idx = Math.max(0, Math.min(slots.length - 1, Math.floor((b.x - marginX) / sw)));
      const gained = slots.at(idx) * mult * (b.gold ? 2 : 1);
      rScore = Math.max(0, rScore + gained); totScore = Math.max(0, totScore + gained); slotFlash.splice(idx, 1, 1); vibro('slot'); playSnd('slot');
      if (Math.abs(gained) >= 5000) shake = 6;
      if (rScore >= energyThreshold) { en++; energyThreshold += Math.max(8000, Math.floor(rGoal * 0.8)); floatTexts.push({ x: cv.width / 2, y: slotTop - 28, txt: '+1 ⚡ ЭНЕРГИЯ!', life: 1, col: '#00f0ff' }); }
      floatTexts.push({ x: marginX + idx * sw + sw / 2, y: slotTop - 6, txt: (gained >= 0 ? '+' : '') + gained.toLocaleString('ru-RU'), life: 1, col: gained < 0 ? '#ff3b6b' : (b.gold ? '#ffea00' : '#fff') });
      updUI(); balls.splice(i, 1); checkRoundEnd();
    }
  }
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks.at(i); s.x += s.vx; s.y += s.vy; s.life -= 0.04;
    if (s.life <= 0) { sparks.splice(i, 1); continue; }
    ctx.globalAlpha = s.life; ctx.fillStyle = s.col; ctx.fillRect(s.x, s.y, 3, 3);
  }
  ctx.globalAlpha = 1;
  for (let i = floatTexts.length - 1; i >= 0; i--) {
    const ft = floatTexts.at(i); ft.y -= 0.8; ft.life -= 0.025;
    if (ft.life <= 0) { floatTexts.splice(i, 1); continue; }
    ctx.save(); ctx.globalAlpha = ft.life; ctx.fillStyle = ft.col; ctx.font = '900 13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(ft.txt, ft.x, ft.y); ctx.restore();
  }
  ctx.restore();
  requestAnimationFrame(loop);
}
updStars();
loop();
