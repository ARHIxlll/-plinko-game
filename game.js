const tg = window.Telegram && window.Telegram.WebApp;
if (tg) { tg.ready(); tg.expand(); }
let userName = 'Игрок';
if (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) {
  userName = tg.initDataUnsafe.user.first_name || 'Игрок';
}
let save = JSON.parse(localStorage.getItem('luck_builder_v2') || '{"stars":150,"bestT":0,"bestE":0,"vibro":true}');
function saveGame() { localStorage.setItem('luck_builder_v2', JSON.stringify(save)); }
function vibro(type) {
  if (!save.vibro || !tg || !tg.HapticFeedback) return;
  if (type === 'hit') tg.HapticFeedback.impactOccurred('light');
  else if (type === 'slot') tg.HapticFeedback.impactOccurred('medium');
  else if (type === 'win') tg.HapticFeedback.notificationOccurred('success');
}
function toggleVibro() {
  save.vibro = !save.vibro;
  saveGame();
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
let gameMode = 'T';
let superActive = false;
function toLobby() {
  superActive = false;
  document.getElementById('btnSup').innerText = '⭐ Взять за 50 ⭐';
  document.getElementById('btnSup').style.borderColor = '#ffea00';
  renderLobbyLB();
  goScr('s1');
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
  if (save.stars < 50) {
    alert('Недостаточно звезд! Сыграй забег, чтобы заработать ⭐');
    return;
  }
  save.stars -= 50;
  saveGame();
  updStars();
  superActive = true;
  document.getElementById('btnSup').innerText = '✅ Золотой шар активен';
  document.getElementById('btnSup').style.borderColor = '#00f0ff';
}
function renderLobbyLB() {
  const box = document.getElementById('lbList');
  box.innerHTML = '';
  const rows = new Array(
    { pos: 1, name: 'Лига Конструктора', pts: 'Топ-1: 250 000+', me: false },
    { pos: 2, name: 'Серебряный порог', pts: 'Топ-2: 120 000+', me: false },
    { pos: 3, name: 'Бронзовый порог', pts: 'Топ-3: 60 000+', me: false },
    { pos: '★', name: userName + ' (Твой рекорд)', pts: save.bestT.toLocaleString('ru-RU'), me: true }
  );
  rows.forEach(r => {
    const div = document.createElement('div');
    div.className = 'lb-row' + (r.me ? ' me' : '');
    div.innerHTML = '<span><b class="gold-txt">' + r.pos + '</b> &nbsp;' + r.name + '</span><b>' + r.pts + '</b>';
    box.appendChild(div);
  });
}
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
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
  pegs = new Array();
  rails = new Array();
  slots = new Array(1000, 1000, 5000, 2500, 5000, 1000, 1000);
  slotFlash = new Array(0, 0, 0, 0, 0, 0, 0);
  const rows = 9;
  for (let r = 0; r < rows; r++) {
    const cols = r % 2 === 0 ? 7 : 6;
    const stepX = 42;
    const startX = (cv.width - (cols - 1) * stepX) / 2;
    const y = 95 + r * 32;
    for (let c = 0; c < cols; c++) {
      let type = 'N';
      if (r === 2 && c >= 1 && c <= 4) type = 'G';
      if (r === 4 && (c === 2 || c === 4)) type = 'P';
      pegs.push({ x: startX + c * stepX, y: y, r: 4.5, type: type, hit: 0 });
    }
  }
  sideBumpers = new Array(
    { x1: 0, y1: 60, x2: 36, y2: 115 },
    { x1: 36, y1: 115, x2: 18, y2: 165 },
    { x1: 18, y1: 165, x2: 44, y2: 225 },
    { x1: 44, y1: 225, x2: 20, y2: 280 },
    { x1: 20, y1: 280, x2: 42, y2: 345 },
    { x1: 42, y1: 345, x2: 24, y2: 395 },
    { x1: cv.width, y1: 60, x2: cv.width - 36, y2: 115 },
    { x1: cv.width - 36, y1: 115, x2: cv.width - 18, y2: 165 },
    { x1: cv.width - 18, y1: 165, x2: cv.width - 44, y2: 225 },
    { x1: cv.width - 44, y1: 225, x2: cv.width - 20, y2: 280 },
    { x1: cv.width - 20, y1: 280, x2: cv.width - 42, y2: 345 },
    { x1: cv.width - 42, y1: 345, x2: cv.width - 24, y2: 395 }
  );
}
function startGame() {
  rnd = 1; totScore = 0; en = 2; mult = 1; shields = 3;
  ammoQueue = new Array('N', 'N', 'N', 'N', 'N');
  if (superActive) ammoQueue.push('G');
  balls = new Array();
  floatTexts = new Array();
  buildBoard();
  goScr('s2');
  prepareRound();
}
function getRoundGoal(r) {
  if (gameMode === 'T') return goalsT.at(Math.min(r - 1, goalsT.length - 1));
  return Math.floor(5000 * Math.pow(1.38, r - 1) / 500) * 500;
}
function prepareRound() {
  rGoal = getRoundGoal(rnd);
  rScore = 0;
  energyThreshold = Math.max(5000, Math.floor(rGoal * 0.6));
  selCardIdx = -1;
  selectTargetType = '';
  phase = 'UPGRADE';
  const ban = document.getElementById('rndBanner');
  document.getElementById('rbTitle').innerText = 'Раунд ' + rnd + (gameMode === 'T' ? ' / 12' : '');
  document.getElementById('rbGoal').innerText = rGoal.toLocaleString('ru-RU');
  ban.classList.remove('hidden');
  setTimeout(() => ban.classList.add('hidden'), 1400);
  rollCards();
  switchBottomPanel('UPGRADE');
  updUI();
}
function switchBottomPanel(mode) {
  document.getElementById('panUp').classList.toggle('hidden', mode !== 'UPGRADE');
  document.getElementById('panPlay').classList.toggle('hidden', mode !== 'PLAY');
}
function rollCards() {
  cards = new Array();
  const copy = upgradePool.slice();
  for (let i = 0; i < 3; i++) {
    const idx = Math.floor(Math.random() * copy.length);
    cards.push(copy.at(idx));
    copy.splice(idx, 1);
  }
  renderCards();
}
function rerollCards() {
  if (en < 2) { oM('mBon'); return; }
  en -= 2; selCardIdx = -1; selectTargetType = '';
  rollCards(); updUI();
}
function renderCards() {
  const row = document.getElementById('cardsRow');
  row.innerHTML = '';
  cards.forEach((c, i) => {
    const el = document.createElement('div');
    el.className = 'up-card' + (selCardIdx === i ? ' sel' : '');
    el.innerHTML = '<div class="uc-ico">' + c.ico + '</div><div class="uc-lbl">' + c.title + '</div>';
    el.onclick = () => pickCard(i);
    row.appendChild(el);
  });
}
function pickCard(i) {
  if (phase !== 'UPGRADE' && phase !== 'PLACE') return;
  selCardIdx = i; renderCards();
  const c = cards.at(i);
  if (c.id === 'gold_ball') {
    if (ammoQueue.length < 9) ammoQueue.push('G');
    beginShooting();
  } else if (c.id === 'norm_ball') {
    if (ammoQueue.length < 9) ammoQueue.push('N');
    beginShooting();
  } else if (c.id === 'rail_r' || c.id === 'rail_l') {
    phase = 'PLACE'; selectTargetType = c.id;
    document.getElementById('upHint').innerText = '👇 ТАПНИ ПО ПОЛЮ, ЧТОБЫ ПОСТАВИТЬ РЕЛЬС';
  } else if (c.id === 'slot_up') {
    phase = 'PLACE'; selectTargetType = 'slot';
    document.getElementById('upHint').innerText = '👇 НАЖМИ НА ЛЮБУЮ ЛУНКУ ВНИЗУ (+3000)';
  } else if (c.id === 'pin_gold' || c.id === 'pin_pink') {
    let added = 0;
    const shuffled = pegs.slice().sort(() => Math.random() - 0.5);
    shuffled.forEach(p => {
      if (added < 2 && p.type === 'N') {
        p.type = c.id === 'pin_gold' ? 'G' : 'P';
        p.hit = 1; added++;
      }
    });
    beginShooting();
  }
}
function beginShooting() {
  phase = 'PLAY'; selectTargetType = '';
  currentShots = ammoQueue.slice();
  switchBottomPanel('PLAY'); updUI();
}
function cycleMult() {
  if (currentShots.length < ammoQueue.length) return;
  mult = mult === 1 ? 2 : (mult === 2 ? 3 : 1);
  document.getElementById('multTxt').innerText = mult + 'X';
}
function updUI() {
  const cap = document.getElementById('ammoBox');
  cap.innerHTML = '';
  const listToShow = phase === 'PLAY' ? currentShots : ammoQueue;
  listToShow.forEach(t => {
    const d = document.createElement('div');
    d.className = 'ball-dot' + (t === 'G' ? ' gold' : '');
    cap.appendChild(d);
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
