const tg = window.Telegram && window.Telegram.WebApp;
if (tg) { tg.ready(); tg.expand(); }
let userName = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user && tg.initDataUnsafe.user.first_name) || 'Игрок';
let save = JSON.parse(localStorage.getItem('luck_v3') || '{"stars":150,"bestT":0,"bestE":0,"vibro":true}');
function saveGame() { localStorage.setItem('luck_v3', JSON.stringify(save)); }
function vibro(t) {
  if (!save.vibro || !tg || !tg.HapticFeedback) return;
  if (t === 'hit') tg.HapticFeedback.impactOccurred('light');
  else if (t === 'slot') tg.HapticFeedback.impactOccurred('medium');
  else if (t === 'win') tg.HapticFeedback.notificationOccurred('success');
}
function toggleVibro() {
  save.vibro = !save.vibro; saveGame();
  document.getElementById('btnSnd').innerText = 'Виброотклик: ' + (save.vibro ? 'ВКЛ' : 'ВЫКЛ');
}
function goScr(id) {
  document.querySelectorAll('.scr').forEach(s => s.classList.remove('on'));
  document.getElementById(id).classList.add('on');
  updStars();
}
function oM(id) { document.getElementById(id).classList.add('on'); }
function cM(id) { document.getElementById(id).classList.remove('on'); }
function updStars() {
  document.getElementById('st0').innerText = save.stars;
  document.getElementById('st1').innerText = save.stars;
  document.getElementById('infBest').innerText = save.bestE.toLocaleString('ru-RU');
  document.getElementById('btnSnd').innerText = 'Виброотклик: ' + (save.vibro ? 'ВКЛ' : 'ВЫКЛ');
}
let gameMode = 'T', superActive = false;
function toLobby() {
  superActive = false;
  document.getElementById('btnSup').innerText = '⭐ Взять за 50 ⭐';
  document.getElementById('btnSup').style.borderColor = '#ffea00';
  renderLobbyLB(); goScr('s1');
}
function setMode(m) {
  gameMode = m;
  document.getElementById('mdT').classList.toggle('on', m === 'T');
  document.getElementById('mdE').classList.toggle('on', m === 'E');
  document.getElementById('boxT').classList.toggle('hidden', m !== 'T');
  document.getElementById('boxE').classList.toggle('hidden', m !== 'E');
}
function buySuper() {
  if (superActive) return;
  if (save.stars < 50) { alert('Недостаточно звезд!'); return; }
  save.stars -= 50; saveGame(); updStars(); superActive = true;
  document.getElementById('btnSup').innerText = '✅ Золотой шар активен';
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
let rnd = 1, rGoal = 5000, rScore = 0, totScore = 0, en = 2, mult = 1, shields = 3;
let phase = 'UPGRADE', selCardIdx = -1, selectTargetType = '', energyThreshold = 5000;
let ammoQueue = new Array(), currentShots = new Array(), balls = new Array(), pegs = new Array();
let rails = new Array(), sideBumpers = new Array(), floatTexts = new Array(), cards = new Array();
let slots = new Array(1000, 1000, 5000, 2500, 5000, 1000, 1000);
let slotFlash = new Array(0, 0, 0, 0, 0, 0, 0);
let cannon = { x: 190, dir: 1, speed: 2.1, minX: 68, maxX: 312 };
const upgradePool = new Array(
  { id: 'gold_ball', ico: '🟡', title: '+1 Золотой шар' },
  { id: 'norm_ball', ico: '🔵', title: '+1 Обычный шар' },
  { id: 'rail_r', ico: '📐', title: 'Рельс вправо' },
  { id: 'rail_l', ico: '📐', title: 'Рельс влево' },
  { id: 'slot_up', ico: '🎰', title: 'Слот +3000' },
  { id: 'pin_gold', ico: '🌟', title: '2 Золотых пина' },
  { id: 'pin_pink', ico: '🔮', title: '2 Неон-пина' }
);
function buildBoard() {
  pegs = new Array(); rails = new Array();
  slots = new Array(1000, 1000, 5000, 2500, 5000, 1000, 1000);
  slotFlash = new Array(0, 0, 0, 0, 0, 0, 0);
  for (let r = 0; r < 9; r++) {
    const cols = r % 2 === 0 ? 7 : 6, stepX = 42, startX = (cv.width - (cols - 1) * stepX) / 2, y = 95 + r * 32;
    for (let c = 0; c < cols; c++) {
      let type = (r === 2 && c >= 1 && c <= 4) ? 'G' : ((r === 4 && (c === 2 || c === 4)) ? 'P' : 'N');
      pegs.push({ x: startX + c * stepX, y: y, r: 4.5, type: type, hit: 0 });
    }
  }
  sideBumpers = new Array(
    { x1: 0, y1: 60, x2: 36, y2: 115 }, { x1: 36, y1: 115, x2: 18, y2: 165 },
    { x1: 18, y1: 165, x2: 44, y2: 225 }, { x1: 44, y1: 225, x2: 20, y2: 280 },
    { x1: 20, y1: 280, x2: 42, y2: 345 }, { x1: 42, y1: 345, x2: 24, y2: 395 },
    { x1: cv.width, y1: 60, x2: cv.width - 36, y2: 115 }, { x1: cv.width - 36, y1: 115, x2: cv.width - 18, y2: 165 },
    { x1: cv.width - 18, y1: 165, x2: cv.width - 44, y2: 225 }, { x1: cv.width - 44, y1: 225, x2: cv.width - 20, y2: 280 },
    { x1: cv.width - 20, y1: 280, x2: cv.width - 42, y2: 345 }, { x1: cv.width - 42, y1: 345, x2: cv.width - 24, y2: 395 }
  );
}
function startGame() {
  rnd = 1; totScore = 0; en = 2; mult = 1; shields = 3;
  ammoQueue = new Array('N', 'N', 'N', 'N', 'N');
  if (superActive) ammoQueue.push('G');
  balls = new Array(); floatTexts = new Array();
  buildBoard(); goScr('s2'); prepareRound();
}
function getRoundGoal(r) {
  if (gameMode === 'T') return goalsT.at(Math.min(r - 1, goalsT.length - 1));
  return Math.floor(5000 * Math.pow(1.38, r - 1) / 500) * 500;
}
function prepareRound() {
  rGoal = getRoundGoal(rnd); rScore = 0; energyThreshold = Math.max(5000, Math.floor(rGoal * 0.6));
  selCardIdx = -1; selectTargetType = ''; phase = 'UPGRADE';
  const ban = document.getElementById('rndBanner');
  document.getElementById('rbTitle').innerText = 'Раунд ' + rnd + (gameMode === 'T' ? ' / 12' : '');
  document.getElementById('rbGoal').innerText = rGoal.toLocaleString('ru-RU');
  ban.classList.remove('hidden'); setTimeout(() => ban.classList.add('hidden'), 1400);
  rollCards(); switchBottomPanel('UPGRADE'); updUI();
}
function switchBottomPanel(m) {
  document.getElementById('panUp').classList.toggle('hidden', m !== 'UPGRADE');
  document.getElementById('panPlay').classList.toggle('hidden', m !== 'PLAY');
}
function rollCards() {
  cards = new Array(); const copy = upgradePool.slice();
  for (let i = 0; i < 3; i++) {
    const idx = Math.floor(Math.random() * copy.length);
    cards.push(copy.at(idx)); copy.splice(idx, 1);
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
    el.className = 'up-card' + (selCardIdx === i ? ' sel' : '');
    el.innerHTML = '<div class="uc-ico">' + c.ico + '</div><div class="uc-lbl">' + c.title + '</div>';
    el.onclick = () => pickCard(i); row.appendChild(el);
  });
}
function pickCard(i) {
  if (phase !== 'UPGRADE' && phase !== 'PLACE') return;
  selCardIdx = i; renderCards(); const c = cards.at(i);
  if (c.id === 'gold_ball') { if (ammoQueue.length < 9) ammoQueue.push('G'); beginShooting(); }
  else if (c.id === 'norm_ball') { if (ammoQueue.length < 9) ammoQueue.push('N'); beginShooting(); }
  else if (c.id === 'rail_r' || c.id === 'rail_l') {
    phase = 'PLACE'; selectTargetType = c.id;
    document.getElementById('upHint').innerText = '👇 ТАПНИ ПО ПОЛЮ, ЧТОБЫ ПОСТАВИТЬ РЕЛЬС';
  } else if (c.id === 'slot_up') {
    phase = 'PLACE'; selectTargetType = 'slot';
    document.getElementById('upHint').innerText = '👇 НАЖМИ НА ЛЮБУЮ ЛУНКУ ВНИЗУ (+3000)';
  } else if (c.id === 'pin_gold' || c.id === 'pin_pink') {
    let added = 0;
    pegs.slice().sort(() => Math.random() - 0.5).forEach(p => {
      if (added < 2 && p.type === 'N') { p.type = c.id === 'pin_gold' ? 'G' : 'P'; p.hit = 1; added++; }
    });
    beginShooting();
  }
}
function beginShooting() {
  phase = 'PLAY'; selectTargetType = ''; currentShots = ammoQueue.slice();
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
    d.className = 'ball-dot' + (t === 'G' ? ' gold' : ''); cap.appendChild(d);
  });
  document.getElementById('enVal').innerText = en;
  document.getElementById('enBadge').innerText = en;
  document.getElementById('scCur').innerText = rScore.toLocaleString('ru-RU');
  document.getElementById('scGoal').innerText = rGoal.toLocaleString('ru-RU');
  document.getElementById('progFill').style.width = Math.min(100, (rScore / rGoal) * 100) + '%';
}
cv.addEventListener('pointerdown', e => {
  const rc = cv.getBoundingClientRect();
  const x = (e.clientX - rc.left) * (cv.width / rc.width);
  const y = (e.clientY - rc.top) * (cv.height / rc.height);
  if (phase === 'PLACE') {
    if (selectTargetType === 'rail_r' || selectTargetType === 'rail_l') {
      const cy = Math.max(95, Math.min(340, y)), cx = Math.max(70, Math.min(cv.width - 70, x));
      if (gameMode === 'E' && rails.length >= 4) rails.shift();
      if (selectTargetType === 'rail_r') rails.push({ x1: cx - 24, y1: cy - 12, x2: cx + 24, y2: cy + 12 });
      else rails.push({ x1: cx + 24, y1: cy - 12, x2: cx - 24, y2: cy + 12 });
      beginShooting();
    } else if (selectTargetType === 'slot') {
      const idx = Math.floor((x - 24) / ((cv.width - 48) / slots.length));
      if (idx >= 0 && idx < slots.length) {
        slots.splice(idx, 1, Math.min(gameMode === 'E' ? 100000 : 250000, slots.at(idx) + 3000));
        slotFlash.splice(idx, 1, 1); beginShooting();
      }
    }
    return;
  }
  if (phase === 'PLAY' && currentShots.length > 0) {
    const bType = currentShots.shift(); updUI(); vibro('hit');
    balls.push({ x: cannon.x, y: 44, vx: cannon.dir * 0.45 + (Math.random() - 0.5) * 0.4, vy: 1.6, r: 7.5, gold: bType === 'G', trail: new Array() });
  }
});
function checkRoundEnd() {
  if (phase === 'PLAY' && currentShots.length === 0 && balls.length === 0) { phase = 'END'; setTimeout(showRoundResult, 450); }
}
function showRoundResult() {
  const passed = rScore >= rGoal;
  document.getElementById('rowShields').classList.toggle('hidden', gameMode !== 'E');
  if (passed) {
    vibro('win'); en += 1;
    document.getElementById('resHead').innerText = 'РЕЗУЛЬТАТЫ';
    document.getElementById('resTitle').innerText = 'Раунд ' + rnd + ' пройден!';
    document.getElementById('resTitle').style.color = '#ff4dff';
    document.getElementById('resRnd').innerText = rScore.toLocaleString('ru-RU');
    document.getElementById('resEn').innerText = '1';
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
  } else if (gameMode === 'E' && shields > 1) {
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
  save.stars += Math.max(15, Math.floor(totScore / 4000));
  if (gameMode === 'T' && totScore > save.bestT) save.bestT = totScore;
  if (gameMode === 'E' && totScore > save.bestE) save.bestE = totScore;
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
function loop() {
  ctx.clearRect(0, 0, cv.width, cv.height);
  cannon.x += cannon.dir * cannon.speed;
  if (cannon.x >= cannon.maxX) { cannon.x = cannon.maxX; cannon.dir = -1; }
  if (cannon.x <= cannon.minX) { cannon.x = cannon.minX; cannon.dir = 1; }
  ctx.fillStyle = '#2b1854'; ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 2;
  ctx.fillRect(cannon.x - 16, 6, 32, 26); ctx.strokeRect(cannon.x - 16, 6, 32, 26);
  ctx.fillStyle = '#00f0ff'; ctx.fillRect(cannon.x - 12, 32, 24, 5);
  ctx.fillStyle = '#1b2847'; ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 60); sideBumpers.slice(0, 6).forEach(s => ctx.lineTo(s.x2, s.y2)); ctx.lineTo(0, 395); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cv.width, 60); sideBumpers.slice(6, 12).forEach(s => ctx.lineTo(s.x2, s.y2)); ctx.lineTo(cv.width, 395); ctx.closePath(); ctx.fill(); ctx.stroke();
  rails.forEach(r => {
    ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 5; ctx.lineCap = 'round';
function checkRoundEnd() {
  if (phase === 'PLAY' && currentShots.length === 0 && balls.length === 0) { phase = 'END'; setTimeout(showRoundResult, 450); }
}
function showRoundResult() {
  const passed = rScore >= rGoal;
  document.getElementById('rowShields').classList.toggle('hidden', gameMode !== 'E');
  if (passed) {
    vibro('win'); en += 1;
    document.getElementById('resHead').innerText = 'РЕЗУЛЬТАТЫ';
    document.getElementById('resTitle').innerText = 'Раунд ' + rnd + ' пройден!';
    document.getElementById('resTitle').style.color = '#ff4dff';
    document.getElementById('resRnd').innerText = rScore.toLocaleString('ru-RU');
    document.getElementById('resEn').innerText = '1';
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
  } else if (gameMode === 'E' && shields > 1) {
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
  save.stars += Math.max(15, Math.floor(totScore / 4000));
  if (gameMode === 'T' && totScore > save.bestT) save.bestT = totScore;
  if (gameMode === 'E' && totScore > save.bestE) save.bestE = totScore;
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
function loop() {
  ctx.clearRect(0, 0, cv.width, cv.height);
  cannon.x += cannon.dir * cannon.speed;
  if (cannon.x >= cannon.maxX) { cannon.x = cannon.maxX; cannon.dir = -1; }
  if (cannon.x <= cannon.minX) { cannon.x = cannon.minX; cannon.dir = 1; }
  ctx.fillStyle = '#2b1854'; ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 2;
  ctx.fillRect(cannon.x - 16, 6, 32, 26); ctx.strokeRect(cannon.x - 16, 6, 32, 26);
  ctx.fillStyle = '#00f0ff'; ctx.fillRect(cannon.x - 12, 32, 24, 5);
  ctx.fillStyle = '#1b2847'; ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 60); sideBumpers.slice(0, 6).forEach(s => ctx.lineTo(s.x2, s.y2)); ctx.lineTo(0, 395); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cv.width, 60); sideBumpers.slice(6, 12).forEach(s => ctx.lineTo(s.x2, s.y2)); ctx.lineTo(cv.width, 395); ctx.closePath(); ctx.fill(); ctx.stroke();
  rails.forEach(r => {
    ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(r.x1, r.y1); ctx.lineTo(r.x2, r.y2); ctx.stroke();
  });
  pegs.forEach(p => {
    if (p.hit > 0) p.hit -= 0.06;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r + p.hit * 2.5, 0, Math.PI * 2);
    ctx.fillStyle = p.hit > 0 ? '#fff' : (p.type === 'G' ? '#ffd700' : (p.type === 'P' ? '#ff33ff' : '#c2b2e6'));
    ctx.fill();
  });
  const marginX = 24, sw = (cv.width - marginX * 2) / slots.length, slotTop = cv.height - 82, slotH = 74;
  slots.forEach((val, i) => {
    const sx = marginX + i * sw, fl = slotFlash.at(i);
    if (fl > 0) slotFlash.splice(i, 1, Math.max(0, fl - 0.05));
    ctx.fillStyle = fl > 0 ? '#ff66ff' : (i === 3 ? '#4a148c' : (val >= 5000 ? '#311b6b' : '#1f1047'));
    ctx.strokeStyle = selectTargetType === 'slot' ? '#ffea00' : (i === 3 ? '#ff00ff' : '#00e5ff');
    ctx.lineWidth = selectTargetType === 'slot' ? 2.5 : 1.5;
    ctx.fillRect(sx + 2, slotTop, sw - 4, slotH); ctx.strokeRect(sx + 2, slotTop, sw - 4, slotH);
    ctx.save(); ctx.translate(sx + sw / 2, slotTop + slotH / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = val >= 5000 ? '#ffea00' : '#00f0ff'; ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(val * mult, 0, 0); ctx.restore();
  });
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls.at(i);
    b.trail.push({ x: b.x, y: b.y }); if (b.trail.length > 7) b.trail.shift();
    b.vy += 0.22; b.x += b.vx; b.y += b.vy;
    if (b.x < 26) { b.x = 26; b.vx = Math.abs(b.vx) * 0.7; }
    if (b.x > cv.width - 26) { b.x = cv.width - 26; b.vx = -Math.abs(b.vx) * 0.7; }
    sideBumpers.forEach(s => { if (collideSegment(b, s.x1, s.y1, s.x2, s.y2, 0.65)) vibro('hit'); });
    rails.forEach(r => { if (collideSegment(b, r.x1, r.y1, r.x2, r.y2, 0.75)) vibro('hit'); });
    pegs.forEach(p => {
      const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy);
      if (d < b.r + p.r && d > 0.001) {
        p.hit = 1; vibro('hit');
        if (p.type === 'G') { const bn = 500 * mult * (b.gold ? 2 : 1); rScore += bn; totScore += bn; updUI(); }
        else if (p.type === 'P') { b.gold = true; }
        const ang = Math.atan2(dy, dx), spd = Math.max(1.8, Math.hypot(b.vx, b.vy) * 0.62);
        b.vx = Math.cos(ang) * spd + (Math.random() - 0.5) * 0.55; b.vy = Math.sin(ang) * spd;
        b.x = p.x + Math.cos(ang) * (b.r + p.r + 0.5); b.y = p.y + Math.sin(ang) * (b.r + p.r + 0.5);
      }
    });
    b.trail.forEach((pt, idx) => {
      const al = (idx + 1) / b.trail.length * 0.45;
      ctx.fillStyle = b.gold ? 'rgba(255,200,0,' + al + ')' : 'rgba(220,0,255,' + al + ')';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, b.r * ((idx + 1) / b.trail.length), 0, Math.PI * 2); ctx.fill();
    });
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = b.gold ? '#ffea00' : '#00f0ff'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
    if (b.y > slotTop + 8) {
      let idx = Math.max(0, Math.min(slots.length - 1, Math.floor((b.x - marginX) / sw)));
      const gained = slots.at(idx) * mult * (b.gold ? 2 : 1);
      rScore += gained; totScore += gained; slotFlash.splice(idx, 1, 1); vibro('slot');
      if (rScore >= energyThreshold) {
        en++; energyThreshold += Math.max(8000, Math.floor(rGoal * 0.8));
        floatTexts.push({ x: cv.width / 2, y: slotTop - 28, txt: '+1 ⚡ ЭНЕРГИЯ!', life: 1, col: '#00f0ff' });
      }
      floatTexts.push({ x: marginX + idx * sw + sw / 2, y: slotTop - 6, txt: '+' + gained.toLocaleString('ru-RU'), life: 1, col: b.gold ? '#ffea00' : '#fff' });
      updUI(); balls.splice(i, 1); checkRoundEnd();
    }
  }
  for (let i = floatTexts.length - 1; i >= 0; i--) {
    const ft = floatTexts.at(i); ft.y -= 0.8; ft.life -= 0.025;
    if (ft.life <= 0) { floatTexts.splice(i, 1); continue; }
    ctx.save(); ctx.globalAlpha = ft.life; ctx.fillStyle = ft.col; ctx.font = '900 13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(ft.txt, ft.x, ft.y); ctx.restore();
  }
  requestAnimationFrame(loop);
}
updStars();
loop();
