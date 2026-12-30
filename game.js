const tg = window.Telegram && window.Telegram.WebApp;
if (tg) { tg.ready(); tg.expand(); if (tg.disableVerticalSwipes) tg.disableVerticalSwipes(); }

const tgUser = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) || {};
const userId = tgUser.id ? String(tgUser.id) : 'guest';
const userName = tgUser.first_name || 'Игрок';
const ADMIN_ID = '930626755';
const isAdmin = userId === ADMIN_ID;

const ADSGRAM_BLOCK_ID = '69095';
const SAVE_KEY = 'luck_user_' + userId;

const defSave = {
  stars: 100, bestT: 0, bestE: 0, bestC: 0, totalEarned: 0,
  vibro: true, audio: true, ctrl: 'auto', trail: 'none',
  owned: new Array('none'),
  trailViews: {},
  lastFreeWheel: 0,
  dailyDay: '', dailyRounds: 0, dailyClaimed: new Array(),
  bonusStartShield: 0, bonusStartMagnet: false, bonusStartEnergy: 0
};

function loadInitialSave() {
  let raw = localStorage.getItem(SAVE_KEY);
  if (!raw) {
    const legacy = localStorage.getItem('luck_v41') || localStorage.getItem('luck_v40');
    if (legacy) {
      try {
        const old = JSON.parse(legacy);
        delete old.owned;
        raw = JSON.stringify(old);
      } catch (e) {}
    }
  }
  let parsed = {};
  try { parsed = JSON.parse(raw || '{}'); } catch (e) {}
  const st = Object.assign({}, defSave, parsed);
  if (!Array.isArray(st.owned) || !st.owned.includes('none')) st.owned = new Array('none');
  if (!st.trailViews || typeof st.trailViews !== 'object') st.trailViews = {};
  if (!st.owned.includes(st.trail)) st.trail = 'none';
  return st;
}

let save = loadInitialSave();

function saveGame() {
  const raw = JSON.stringify(save);
  localStorage.setItem(SAVE_KEY, raw);
  if (tg && tg.CloudStorage) {
    try { tg.CloudStorage.setItem(SAVE_KEY, raw); } catch (e) {}
  }
}

if (tg && tg.CloudStorage) {
  try {
    tg.CloudStorage.getItem(SAVE_KEY, (err, val) => {
      if (!err && val) {
        try {
          const cloud = JSON.parse(val);
          const mergedOwned = Array.from(new Set([].concat(save.owned || new Array('none'), cloud.owned || new Array('none'))));
          const mergedViews = Object.assign({}, save.trailViews, cloud.trailViews || {});
          save = Object.assign({}, defSave, save, cloud, {
            owned: mergedOwned,
            trailViews: mergedViews,
            stars: Math.max(save.stars || 0, cloud.stars || 0),
            bestT: Math.max(save.bestT || 0, cloud.bestT || 0),
            bestE: Math.max(save.bestE || 0, cloud.bestE || 0),
            bestC: Math.max(save.bestC || 0, cloud.bestC || 0),
            lastFreeWheel: Math.max(save.lastFreeWheel || 0, cloud.lastFreeWheel || 0)
          });
          if (!save.owned.includes(save.trail)) save.trail = 'none';
          saveGame();
          updStars();
        } catch (e) {}
      }
    });
  } catch (e) {}
}
let adBusy = false;
function watchAd(title, onReward) {
  if (adBusy) return;
  adBusy = true;
    if (ADSGRAM_BLOCK_ID && window.Adsgram && isAdmin) {
    try {
      const AdController = window.Adsgram.init({ blockId: ADSGRAM_BLOCK_ID });

      AdController.show().then(() => {
        adBusy = false;
        if (onReward) onReward();
      }).catch(() => {
        adBusy = false;
      });
      return;
    } catch (e) {
      adBusy = false;
    }
  }
  const mod = document.getElementById('mAdMock');
  const tEl = document.getElementById('adMockTitle');
  const sEl = document.getElementById('adMockTimer');
  tEl.innerText = title || 'Рекламный ролик';
  let left = 3;
  sEl.innerText = 'Награда через ' + left + ' сек...';
  mod.classList.add('on');
  const iv = setInterval(() => {
    left--;
    if (left > 0) {
      sEl.innerText = 'Награда через ' + left + ' сек...';
    } else {
      clearInterval(iv);
      mod.classList.remove('on');
      adBusy = false;
      if (onReward) onReward();
    }
  }, 1000);
}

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
      o.type = 'triangle'; o.frequency.setValueAtTime(240, now); o.frequency.exponentialRampToValueAtTime(85, now + 0.14);
      g.gain.setValueAtTime(0.14, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      o.start(now); o.stop(now + 0.14);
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
  const msg = '🔥 Мой рекорд в «Шар падает вниз»: ' + best + ' очков! Сможешь побить?';
  const botUrl = 'https://' + 't.me/ball_drop_game_bot';
  const shareUrl = 'https://' + 't.me/share/url?url=' + encodeURIComponent(botUrl) + '&text=' + encodeURIComponent(msg);
  if (tg && tg.openTelegramLink) tg.openTelegramLink(shareUrl);
  else window.open(shareUrl, '_blank');
}

function goScr(id) {
  document.querySelectorAll('.scr').forEach(s => s.classList.remove('on'));
  document.getElementById(id).classList.add('on');
  updStars();
}
function oM(id) {
  if (id === 'mShop') renderShop();
  if (id === 'mDaily') renderDaily();
  if (id === 'mGoal') updGoalModal();
  if (id === 'mSet') {
    const inGame = document.getElementById('s2').classList.contains('on');
    document.getElementById('btnSetRestart').classList.toggle('hidden', !inGame);
    document.getElementById('btnAdminOpen').classList.toggle('hidden', !isAdmin);
  }
  if (id === 'mAdmin') {
    document.getElementById('admIdTxt').innerText = userId + ' (' + userName + ')';
  }
  if (id === 'mWheel') {
    const wb = document.getElementById('wheelBox');
    document.getElementById('wheelRes').innerText = '';
    wb.classList.remove('win-pop');
    wb.style.transition = 'none';
    wb.style.transform = 'rotate(0deg)';
    wb.innerText = '🎁';
    updWheelUI();
  }
  document.getElementById(id).classList.add('on');
}
function cM(id) {
  if (id === 'mWheel' && wheelSpinning) return;
  document.getElementById(id).classList.remove('on');
}

const trailShop = new Array(
  { id: 'none', name: 'Без следа (Базовый)', reqViews: 0, locked: false, tag: 'Базовый' },
  { id: 'smoke', name: '💨 Дымчатый серый', reqViews: 1, locked: false, tag: '1 просмотр рекламы' },
  { id: 'pickme', name: '🌸 Пушистый Пикми + блёстки', reqViews: 3, locked: false, tag: '3 просмотра рекламы' },
  { id: 'neon', name: '⚡ Неоновый циан', reqViews: 5, locked: false, tag: '5 просмотров рекламы' },
  { id: 'fire', name: '🔥 Огненное пламя', reqViews: 10, locked: false, tag: '10 просмотров рекламы' },
  { id: 'rainbow', name: '🌈 Радужный перелив', reqViews: 15, locked: false, tag: '15 просмотров рекламы' },
  { id: 'supernova', name: '🌌 Космическая Сверхновая', reqViews: 999, locked: true, tag: '🔒 Эксклюзив (Скоро)' }
);

function renderShop() {
  const box = document.getElementById('trailList'); box.innerHTML = '';
  trailShop.forEach(t => {
    const owned = save.owned.includes(t.id);
    const eq = save.trail === t.id;
    const views = save.trailViews[t.id] || 0;
    const row = document.createElement('div');
    row.className = 'tr-item' + (eq ? ' eq' : (t.locked && !owned ? ' locked' : ''));
    let btnHtml = '';
    if (owned) {
      btnHtml = '<button class="tr-btn">' + (eq ? '✅ Выбран' : 'Надеть') + '</button>';
    } else if (t.locked) {
      btnHtml = '<button class="tr-btn lock" disabled>🔒 Скоро</button>';
    } else {
      btnHtml = '<button class="tr-btn ad">🎬 ' + views + '/' + t.reqViews + '</button>';
    }
    row.innerHTML = '<div><b>' + t.name + '</b><div class="sub-txt">' + t.tag + '</div></div>' + btnHtml;
    const btn = row.querySelector('button');
    if (owned) {
      btn.onclick = () => { save.trail = t.id; saveGame(); renderShop(); playSnd('hit', 3); };
    } else if (!t.locked) {
      btn.onclick = () => {
        watchAd('Открытие шлейфа: ' + t.name, () => {
          const nextV = (save.trailViews[t.id] || 0) + 1;
          save.trailViews[t.id] = nextV;
          if (nextV >= t.reqViews) {
            save.owned.push(t.id);
            save.trail = t.id;
            playSnd('win'); vibro('win');
          } else {
            playSnd('slot');
          }
          saveGame(); renderShop();
        });
      };
    }
    box.appendChild(row);
  });
}
const DAY_MS = 86400000;
function getWheelLeftMs() {
  return Math.max(0, (save.lastFreeWheel || 0) + DAY_MS - Date.now());
}
function fmtLeftTime(ms) {
  const sec = Math.ceil(ms / 1000);
  const h = String(Math.floor(sec / 3600)).padStart(2, '0');
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return h + ':' + m + ':' + s;
}
function updWheelUI() {
  const left = getWheelLeftMs();
  const sub = document.getElementById('wheelSub');
  const btn = document.getElementById('btnSpin');
  if (!sub || !btn) return;
  if (left === 0) {
    sub.innerText = '✨ Доступен бесплатный прокрут!';
    btn.innerText = '🎡 КРУТИТЬ БЕСПЛАТНО';
  } else {
    sub.innerText = 'Бесплатный через ' + fmtLeftTime(left) + ' или сразу за рекламу';
    btn.innerText = '🎬 КРУТИТЬ ЗА РЕКЛАМУ';
  }
}

let wheelSpinning = false;
function spinWheel() {
  if (wheelSpinning) return;
  const freeReady = getWheelLeftMs() === 0;
  if (freeReady) {
    save.lastFreeWheel = Date.now();
    saveGame();
    executeWheelSpin();
  } else {
    watchAd('Дополнительный прокрут колеса', () => {
      executeWheelSpin();
    });
  }
}

function executeWheelSpin() {
  wheelSpinning = true;
  const wb = document.getElementById('wheelBox'), wr = document.getElementById('wheelRes');
  const btnS = document.getElementById('btnSpin'), btnC = document.getElementById('btnCloseWheel');
  btnS.disabled = true; btnC.disabled = true;
  wr.innerText = 'Крутим колесо...';
  wb.classList.remove('win-pop');
  wb.style.transition = 'none';
  wb.style.transform = 'rotate(0deg)';
  void wb.offsetWidth;
  const deg = 2160 + Math.floor(Math.random() * 360);
  wb.style.transition = 'transform 3.8s cubic-bezier(0.12, 0.85, 0.2, 1)';
  wb.style.transform = 'rotate(' + deg + 'deg)';

  const prizes = new Array(
    { w: 35, ico: '⚡', txt: '+5 Энергии на следующий забег!', fn: () => { save.bonusStartEnergy = (save.bonusStartEnergy || 0) + 5; } },
    { w: 25, ico: '⭐', txt: '+150 Звёзд на баланс!', fn: () => { save.stars += 150; } },
    { w: 15, ico: '🟡', txt: 'Бесплатный «Золотой старт» активирован!', fn: () => { activateSuper(); } },
    { w: 12, ico: '🛡️', txt: '+1 Запасной щит на следующую игру!', fn: () => { save.bonusStartShield = 1; } },
    { w: 10, ico: '🧲', txt: 'Магнит на поле со старта забега!', fn: () => { save.bonusStartMagnet = true; } },
    { w: 3, ico: '👑', txt: 'ДЖЕКПОТ! +500 ⭐ и +5 ⚡!', fn: () => { save.stars += 500; save.bonusStartEnergy = (save.bonusStartEnergy || 0) + 5; } }
  );
  let r = Math.random() * 100, chosen = prizes.at(0);
  for (let i = 0; i < prizes.length; i++) { r -= prizes.at(i).w; if (r <= 0) { chosen = prizes.at(i); break; } }

  const icons = new Array('⚡', '⭐', '🟡', '🛡️', '🧲', '👑');
  let step = 0, delay = 70;
  function tickWheel() {
    if (!wheelSpinning) return;
    wb.innerText = icons.at(step % icons.length);
    playSnd('hit', step % 5);
    vibro('hit');
    step++;
    if (step > 18) delay += 28;
    if (delay < 380) setTimeout(tickWheel, delay);
  }
  tickWheel();

  setTimeout(() => {
    wheelSpinning = false;
    wb.innerText = chosen.ico;
    wb.classList.add('win-pop');
    wr.innerText = chosen.txt;
    chosen.fn(); saveGame(); updStars(); updWheelUI(); playSnd('win'); vibro('win');
    btnS.disabled = false; btnC.disabled = false;
  }, 3850);
}
function admUnlockAll() {
  if (!isAdmin) return;
  save.owned = trailShop.map(t => t.id);
  saveGame(); renderShop(); playSnd('win');
  alert('✅ Все шлейфы (включая Сверхновую) открыты!');
}
function admAddBoosts() {
  if (!isAdmin) return;
  save.stars += 5000;
  save.bonusStartEnergy = (save.bonusStartEnergy || 0) + 10;
  save.bonusStartShield = 3;
  save.bonusStartMagnet = true;
  activateSuper(); saveGame(); updStars(); playSnd('win');
  alert('✅ Начислено +5000 ⭐ и стартовые бусты!');
}
function admResetWheel() {
  if (!isAdmin) return;
  save.lastFreeWheel = 0;
  saveGame(); updStars(); updWheelUI(); playSnd('win');
  alert('✅ Таймер колеса сброшен!');
}

function renderDaily() {
  const today = new Date().toISOString().slice(0, 10);
  if (save.dailyDay !== today) { save.dailyDay = today; save.dailyRounds = 0; save.dailyClaimed = new Array(); saveGame(); }
  const tasks = new Array(
    { id: 1, title: 'Испытание 1: Пройти 4 раунда', need: 4, rew: 50 },
    { id: 2, title: 'Испытание 2: Пройти 8 раундов', need: 8, rew: 150 },
    { id: 3, title: 'Испытание 3: Пройти 12 раундов', need: 12, rew: 300 }
  );
  const box = document.getElementById('dailyList'); box.innerHTML = '';
  tasks.forEach(tk => {
    const claimed = save.dailyClaimed.includes(tk.id), done = save.dailyRounds >= tk.need;
    const row = document.createElement('div'); row.className = 'tr-item';
    const btnTxt = claimed ? '✅ Забрано' : (done ? ('Забрать +' + tk.rew + ' ⭐') : (save.dailyRounds + '/' + tk.need));
    row.innerHTML = '<span>' + tk.title + '</span><button class="tr-btn">' + btnTxt + '</button>';
    row.querySelector('button').onclick = () => {
      if (!claimed && done) { save.stars += tk.rew; save.dailyClaimed.push(tk.id); saveGame(); updStars(); renderDaily(); playSnd('win'); }
    };
    box.appendChild(row);
  });
}

function updBoostBadges() {
  const row = document.getElementById('activeBoostsRow');
  if (!row) return;
  const list = new Array();
  if (superActive) list.push('🟡 Золотой шар');
  if (save.bonusStartEnergy > 0) list.push('⚡ +' + save.bonusStartEnergy);
  if (save.bonusStartShield > 0) list.push('🛡️ +' + save.bonusStartShield);
  if (save.bonusStartMagnet) list.push('🧲 Магнит');
  if (list.length > 0) {
    row.innerText = 'Активно на старт: ' + list.join(' • ');
    row.classList.remove('hidden');
  } else {
    row.classList.add('hidden');
  }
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
  const wBtn = document.getElementById('btnWheel');
  if (wBtn) {
    wBtn.innerText = getWheelLeftMs() === 0 ? '🎡 КОЛЕСО УДАЧИ (БЕСПЛАТНО!)' : '🎡 КОЛЕСО УДАЧИ';
  }
  updBoostBadges();
}
let gameMode = 'T', superActive = false, tourneyEnd = Date.now() + 1800000;
const botNicks = new Array(
  'Артём_77', 'KazanBoy', 'Lera_Vibe', 'Максим К.', 'ShadowKing', 'Даня_Pro',
  'NeonFox', 'Вика ✨', 'Rustam_01', 'Тимур Г.', 'Mila_Play', 'Sanya_Top',
  'Димон_VIP', 'Kira_Star', 'Влад С.', 'LuckyStrike', 'Настя_99', 'Илья М.',
  'CyberWolf', 'Алина_К', 'Роман_KZ', 'GIV_Master', 'Соня_Луна', 'Егор_2026',
  'TurboBall', 'Денис_Р', 'Катя_Мур', 'ZeroGravity', 'Никита_О', 'Flash_TG'
);
let activeBots = new Array();

function rollTourneyBots() {
  const shuffled = botNicks.slice().sort(() => Math.random() - 0.5);
  activeBots = new Array(shuffled.at(0), shuffled.at(1), shuffled.at(2), shuffled.at(3));
}
rollTourneyBots();

function toLobby() {
  superActive = false;
  document.getElementById('btnSup').innerText = '🎬 Золотой старт';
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

function activateSuper() {
  superActive = true;
  document.getElementById('btnSup').innerText = '✅ Золотой активен';
  document.getElementById('btnSup').style.borderColor = '#00f0ff';
  updBoostBadges();
  playSnd('win');
}

function buySuper() {
  if (superActive) return;
  watchAd('Золотой шар на старт забега', () => {
    activateSuper();
  });
}

function renderLobbyLB() {
  const box = document.getElementById('lbList'); box.innerHTML = '';
  const base = Math.max(45000, save.bestT);
  const pool = new Array(
    { name: activeBots.at(0), pts: Math.floor(base * 1.28), me: false },
    { name: activeBots.at(1), pts: Math.floor(base * 1.12), me: false },
    { name: activeBots.at(2), pts: Math.floor(base * 0.85), me: false },
    { name: activeBots.at(3), pts: Math.floor(base * 0.52), me: false },
    { name: userName + ' (Ты)', pts: save.bestT, me: true }
  ).sort((a, b) => b.pts - a.pts);
  pool.forEach((r, idx) => {
    const d = document.createElement('div');
    d.className = 'lb-row' + (r.me ? ' me' : '');
    d.innerHTML = '<span><b class="gold-txt">' + (idx + 1) + '</b> &nbsp;' + r.name + '</span><b>' + r.pts.toLocaleString('ru-RU') + '</b>';
    box.appendChild(d);
  });
}

setInterval(() => {
  let left = Math.max(0, Math.floor((tourneyEnd - Date.now()) / 1000));
  if (left === 0) { tourneyEnd = Date.now() + 1800000; save.bestT = 0; rollTourneyBots(); renderLobbyLB(); }
  const m = String(Math.floor(left / 60)).padStart(2, '0'), s = String(left % 60).padStart(2, '0');
  const el = document.getElementById('tTimer');
  if (el) el.innerText = m + ':' + s;
  if (document.getElementById('mWheel').classList.contains('on')) updWheelUI();
}, 1000);

const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const goalsT = new Array(6000, 9500, 14000, 19500, 26000, 34000, 44000, 56000, 70000, 88000, 110000, 135000);
let rnd = 1, rGoal = 6000, rScore = 0, totScore = 0, en = 2, shields = 3, shake = 0, cannonRecoil = 0;
let phase = 'UPGRADE', selCardIdx = -1, selectTargetType = '', bonusEn1 = false, bonusEn2 = false;
let activeCtrl = 'auto', splitNext = false, goldRain = false, dragging = false;
let questSlot = -1, questDone = false, questBonus = 3000, wallShape = 0;
let sniperHits = 0, sniperNeed = 15, missionRewardPending = false, endTimer = null;
let savedSlotsBeforeRescue = null;
let ammoQueue = new Array(), currentShots = new Array(), balls = new Array(), pegs = new Array();
let rails = new Array(), fieldMagnets = new Array(), sideBumpers = new Array(), floatTexts = new Array(), sparks = new Array(), shockwaves = new Array(), cards = new Array();
let slots = new Array(1500, 5000, 500, 7000, 500, 5000, 1500);
let slotMults = new Array(1, 1, 1, 1, 1, 1, 1);
let slotFlash = new Array(0, 0, 0, 0, 0, 0, 0);
let slotPortals = new Array(0, 0, 0, 0, 0, 0, 0);
let cannon = { x: 190, dir: 1, speed: 2.1, minX: 66, maxX: 314 };

const upgradePool = new Array(
  { id: 'norm_ball', rar: 'common', tag: '★ ОБЫЧНАЯ', w: 18, ico: '🔵', title: '+1 Шар', desc: 'Больше бросков' },
  { id: 'rail_r', rar: 'common', tag: '★ ОБЫЧНАЯ', w: 20, ico: '📐', title: 'Рельс вправо', desc: 'Строить коробку' },
  { id: 'rail_l', rar: 'common', tag: '★ ОБЫЧНАЯ', w: 20, ico: '📐', title: 'Рельс влево', desc: 'Строить коробку' },
  { id: 'slot_up', rar: 'common', tag: '★ ОБЫЧНАЯ', w: 16, ico: '🎰', title: 'Слот +3500', desc: 'Усилить желоб' },
  { id: 'gold_ball', rar: 'rare', tag: '★★ РЕДКАЯ', w: 14, ico: '🟡', title: '+1 Золотой', desc: 'Очки x2 за всё' },
  { id: 'pin_farm', rar: 'rare', tag: '★★ РЕДКАЯ', w: 15, ico: '🌟', title: '2 Фарм-пина', desc: '+450 за каждый удар' },
  { id: 'pin_pink', rar: 'rare', tag: '★★ РЕДКАЯ', w: 13, ico: '🔮', title: '2 Неон-пина', desc: 'Золотит шар' },
  { id: 'slot_x2', rar: 'rare', tag: '★★ РЕДКАЯ', w: 14, ico: '✖️', title: 'Лунка x2', desc: 'Удвоить множитель' },
  { id: 'portal_slot', rar: 'epic', tag: '★★★ ЭПИК', w: 11, ico: '🌀', title: 'Портал-лунка', desc: 'Сброс шара 4 раза' },
  { id: 'magnet_u', rar: 'epic', tag: '★★★ ЭПИК', w: 10, ico: '🧲', title: 'Магнит-цикл', desc: 'Тянет и отпускает' },
  { id: 'split_shot', rar: 'epic', tag: '★★★ ЭПИК', w: 8, ico: '⚡', title: 'Мульти-выстрел', desc: '1-й шар надвое' },
  { id: 'pin_bomb', rar: 'epic', tag: '★★★ ЭПИК', w: 8, ico: '💣', title: 'Взрывной пин', desc: 'Волна очков +4500' },
  { id: 'slot_x4', rar: 'legend', tag: '👑 ЛЕГЕНДА', w: 5, ico: '💎', title: 'Лунка x4', desc: 'Множитель x4 в слот' },
  { id: 'gold_rain', rar: 'legend', tag: '👑 ЛЕГЕНДА', w: 3, ico: '👑', title: 'Золотой дождь', desc: 'Все шары x2 на раунд' }
);

function buildWalls(shape) {
  wallShape = shape % 2;
  if (wallShape === 1) {
    sideBumpers = new Array(
      { x1: 0, y1: 55, x2: 52, y2: 145 }, { x1: 52, y1: 145, x2: 34, y2: 230 },
      { x1: 34, y1: 230, x2: 48, y2: 310 }, { x1: 48, y1: 310, x2: 22, y2: 390 },
      { x1: 22, y1: 390, x2: 22, y2: 390 }, { x1: 22, y1: 390, x2: 22, y2: 390 },
      { x1: cv.width, y1: 55, x2: cv.width - 52, y2: 145 }, { x1: cv.width - 52, y1: 145, x2: cv.width - 34, y2: 230 },
      { x1: cv.width - 34, y1: 230, x2: cv.width - 48, y2: 310 }, { x1: cv.width - 48, y1: 310, x2: cv.width - 22, y2: 390 },
      { x1: cv.width - 22, y1: 390, x2: cv.width - 22, y2: 390 }, { x1: cv.width - 22, y1: 390, x2: cv.width - 22, y2: 390 }
    );
  } else {
    sideBumpers = new Array(
      { x1: 0, y1: 55, x2: 38, y2: 115 }, { x1: 38, y1: 115, x2: 26, y2: 175 },
      { x1: 26, y1: 175, x2: 44, y2: 235 }, { x1: 44, y1: 235, x2: 28, y2: 295 },
      { x1: 28, y1: 295, x2: 42, y2: 355 }, { x1: 42, y1: 355, x2: 24, y2: 390 },
      { x1: cv.width, y1: 55, x2: cv.width - 38, y2: 115 }, { x1: cv.width - 38, y1: 115, x2: cv.width - 26, y2: 175 },
      { x1: cv.width - 26, y1: 175, x2: cv.width - 44, y2: 235 }, { x1: cv.width - 44, y1: 235, x2: cv.width - 28, y2: 295 },
      { x1: cv.width - 28, y1: 295, x2: cv.width - 42, y2: 355 }, { x1: cv.width - 42, y1: 355, x2: cv.width - 24, y2: 390 }
    );
  }
}

function buildBoard(layoutIdx) {
  pegs = new Array();
  const mode = layoutIdx % 4;
  for (let r = 0; r < 8; r++) {
    let cols = r % 2 === 0 ? 6 : 5;
    if (mode === 1) cols = 6 - Math.abs(3 - r);
    const stepX = 46, startX = (cv.width - (cols - 1) * stepX) / 2, y = 100 + r * 34;
    for (let c = 0; c < cols; c++) {
      if (mode === 2 && r > 1 && r < 6 && (c === 2 || c === 3)) continue;
      let type = (r === 2 && c >= 1 && c <= cols - 2) ? 'G' : ((r === 4 && (c === 1 || c === cols - 2)) ? 'P' : 'N');
      pegs.push({ x: startX + c * stepX, y: y, r: 4.2, type: type, hit: 0 });
    }
  }
}

function startGame() {
  if (endTimer) { clearTimeout(endTimer); endTimer = null; }
  savedSlotsBeforeRescue = null;
  rnd = 1; totScore = 0; rails = new Array(); fieldMagnets = new Array();
  en = 2 + (save.bonusStartEnergy || 0);
  shields = 3 + (save.bonusStartShield || 0);
  if (save.bonusStartMagnet) fieldMagnets.push({ x: cv.width / 2, y: 230, r: 58, born: performance.now() });
  save.bonusStartShield = 0; save.bonusStartMagnet = false; save.bonusStartEnergy = 0; saveGame();
  sniperHits = 0; missionRewardPending = false;
  slots = new Array(1500, 5000, 500, 7000, 500, 5000, 1500);
  slotMults = new Array(1, 1, 1, 1, 1, 1, 1);
  slotFlash = new Array(0, 0, 0, 0, 0, 0, 0);
  slotPortals = new Array(0, 0, 0, 0, 0, 0, 0);
  ammoQueue = new Array('N', 'N', 'N', 'N', 'N');
  if (superActive) ammoQueue.push('G');
  balls = new Array(); floatTexts = new Array(); sparks = new Array(); shockwaves = new Array();
  buildWalls(Math.floor(Math.random() * 2));
  buildBoard(gameMode === 'T' ? 0 : Math.floor(Math.random() * 4));
  goScr('s2'); prepareRound();
}
function getRoundGoal(r) {
  if (gameMode === 'T') return goalsT.at(Math.min(r - 1, goalsT.length - 1));
  const mult = gameMode === 'C' ? 1.15 : 1.17;
  return Math.floor(6000 * Math.pow(mult, r - 1) / 500) * 500;
}

function updGoalModal() {
  document.getElementById('gMain').innerText = rGoal.toLocaleString('ru-RU') + ' ✔️';
  document.getElementById('gBonus1').innerText = (rGoal * 3).toLocaleString('ru-RU');
  document.getElementById('gBonus2').innerText = (rGoal * 10).toLocaleString('ru-RU');
  document.getElementById('gMisName').innerText = 'Миссия: «Снайпер»';
  document.getElementById('gMisDesc').innerText = 'Попади в отмеченный слот ◎ ' + sniperNeed + ' раз (' + sniperHits + '/' + sniperNeed + ')';
}

function prepareRound() {
  if (endTimer) { clearTimeout(endTimer); endTimer = null; }
  if (savedSlotsBeforeRescue) {
    slots = savedSlotsBeforeRescue.slice();
    savedSlotsBeforeRescue = null;
  }
  rGoal = getRoundGoal(rnd); rScore = 0; bonusEn1 = false; bonusEn2 = false;
  selCardIdx = -1; selectTargetType = ''; phase = 'UPGRADE';
  splitNext = false; goldRain = false;
  document.getElementById('btnCancelPlace').classList.add('hidden');
  questSlot = Math.floor(Math.random() * slots.length);
  questDone = false; questBonus = Math.floor(rGoal * 0.45 / 500) * 500;
  if (gameMode !== 'T' && rnd > 1 && (rnd - 1) % 5 === 0) {
    buildWalls(wallShape + 1);
    buildBoard(Math.floor(rnd / 5));
  }
  activeCtrl = save.ctrl;
  let subInfo = '◎ Цель-слот №' + (questSlot + 1) + ' (+' + questBonus + ')';
  if (gameMode === 'C') {
    const ctrls = new Array('auto', 'tap', 'drag');
    activeCtrl = ctrls.at(Math.floor(Math.random() * 3));
    if (rnd % 2 === 0) buildWalls(wallShape + 1);
    slots = slots.map(v => Math.max(1000, Math.abs(v))).sort(() => Math.random() - 0.5);
    const badIdx = (questSlot + 2) % slots.length;
    slots.splice(badIdx, 1, -2500);
    const names = { auto: '⚡ АВТО', tap: '🎯 ТАП', drag: '🕹️ ПРИЦЕЛ' };
    subInfo = names[activeCtrl] + ' • 💀 МИНУС-СЛОТ!';
  }
  const ban = document.getElementById('rndBanner');
  document.getElementById('rbTitle').innerText = 'Раунд ' + rnd + (gameMode === 'T' ? ' / 12' : '');
  document.getElementById('rbGoal').innerText = rGoal.toLocaleString('ru-RU');
  document.getElementById('rbSub').innerText = subInfo;
  ban.classList.remove('hidden'); setTimeout(() => ban.classList.add('hidden'), 1550);
  document.getElementById('upHint').innerText = missionRewardPending ? '👑 НАГРАДА ЗА МИССИЮ «СНАЙПЕР»!' : ('◎ МИШЕНЬ В ЖЕЛОБЕ №' + (questSlot + 1) + ' (+' + questBonus + ')');
  rollCards(); switchBottomPanel('UPGRADE'); updUI();
}

function switchBottomPanel(m) {
  document.getElementById('panUp').classList.toggle('hidden', m !== 'UPGRADE');
  document.getElementById('panPlay').classList.toggle('hidden', m !== 'PLAY');
}

function rollCards() {
  cards = new Array();
  let basePool = gameMode === 'T' ? upgradePool.filter(u => u.id !== 'portal_slot') : upgradePool.slice();
  const pool = missionRewardPending ? basePool.filter(u => u.rar === 'epic' || u.rar === 'legend') : basePool;
  missionRewardPending = false;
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
  en -= 2; selCardIdx = -1; selectTargetType = ''; phase = 'UPGRADE';
  document.getElementById('btnCancelPlace').classList.add('hidden');
  rollCards(); updUI();
}

function watchEnergyAd() {
  watchAd('Пополнение +3 энергии', () => {
    en += 3;
    updUI();
    cM('mBon');
    playSnd('win');
  });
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

function cancelPlace() {
  phase = 'UPGRADE'; selCardIdx = -1; selectTargetType = '';
  document.getElementById('btnCancelPlace').classList.add('hidden');
  document.getElementById('upHint').innerText = '◎ МИШЕНЬ В ЖЕЛОБЕ №' + (questSlot + 1) + ' (+' + questBonus + ')';
  renderCards();
}

function pickCard(i) {
  if (phase !== 'UPGRADE' && phase !== 'PLACE') return;
  selCardIdx = i; renderCards(); const c = cards.at(i);
    if (c.id === 'gold_ball') { ammoQueue.push('G'); beginShooting(); }
  else if (c.id === 'norm_ball') { ammoQueue.push('N'); beginShooting(); }

  else if (c.id === 'split_shot') { splitNext = true; beginShooting(); }
  else if (c.id === 'gold_rain') { goldRain = true; beginShooting(); }
  else if (c.id === 'rail_r' || c.id === 'rail_l') {
    phase = 'PLACE'; selectTargetType = c.id;
    document.getElementById('btnCancelPlace').classList.remove('hidden');
    document.getElementById('upHint').innerText = '👇 ТАПНИ ПО ПОДСВЕЧЕННОМУ ПИНУ — РЕЛЬС';
  } else if (c.id === 'magnet_u') {
    phase = 'PLACE'; selectTargetType = 'magnet_u';
    document.getElementById('btnCancelPlace').classList.remove('hidden');
    document.getElementById('upHint').innerText = '👇 ТАПНИ В ЦЕНТР ПОЛЯ — МАГНИТ';
  } else if (c.id === 'slot_up' || c.id === 'slot_x2' || c.id === 'slot_x4' || c.id === 'portal_slot') {
    phase = 'PLACE'; selectTargetType = c.id;
    document.getElementById('btnCancelPlace').classList.remove('hidden');
    document.getElementById('upHint').innerText = c.id === 'portal_slot' ? '🌀 НАЖМИ НА ЛЮБОЙ ЖЕЛОБ ДЛЯ ПОРТАЛА' : '👇 НАЖМИ НА ЛЮБОЙ ЖЕЛОБ ВНИЗУ';
  } else if (c.id === 'pin_farm' || c.id === 'pin_pink' || c.id === 'pin_bomb') {
    let added = 0, need = c.id === 'pin_bomb' ? 1 : 2;
    const tCode = c.id === 'pin_farm' ? 'G' : (c.id === 'pin_pink' ? 'P' : 'B');
    pegs.slice().sort(() => Math.random() - 0.5).forEach(p => {
      if (added < need && p.type === 'N') { p.type = tCode; p.hit = 1; added++; }
    });
    beginShooting();
  }
}

function beginShooting() {
  phase = 'PLAY'; selectTargetType = '';
  document.getElementById('btnCancelPlace').classList.add('hidden');
  currentShots = goldRain ? ammoQueue.map(() => 'G') : ammoQueue.slice();
  const hints = {
    auto: '⚡ ТАПНИ В МОМЕНТ • ◎ МИШЕНЬ: ЖЕЛОБ №' + (questSlot + 1),
    tap: '🎯 ТАПНИ В ТОЧКУ • ◎ МИШЕНЬ: ЖЕЛОБ №' + (questSlot + 1),
    drag: '🕹️ ПОВЕДИ ДЛЯ ПРИЦЕЛА И ОТПУСТИ'
  };
  document.getElementById('playHint').innerText = hints[activeCtrl] || hints.auto;
  switchBottomPanel('PLAY'); updUI();
}

function updUI() {
  const cap = document.getElementById('ammoBox'); cap.innerHTML = '';
  const list = phase === 'PLAY' ? currentShots : ammoQueue;
  const maxShow = 15;
  const visible = list.slice(0, maxShow);
  const overlap = visible.length <= 7 ? 4 : (visible.length <= 10 ? -4 : -9);
  visible.forEach((t, idx) => {
    const d = document.createElement('div');
    d.className = 'ball-dot' + (t === 'G' || goldRain ? ' gold' : '');
    if (idx > 0) d.style.marginLeft = overlap + 'px';
    cap.appendChild(d);
  });
  if (list.length > maxShow) {
    const more = document.createElement('span');
    more.className = 'ammo-more';
    more.innerText = '+' + (list.length - maxShow);
    cap.appendChild(more);
  }

  document.getElementById('enVal').innerText = en;
  document.getElementById('enBadge').innerText = en;

  const enBox = document.getElementById('enStatBox');
  if (enBox) { enBox.classList.toggle('en-glow', en > 0); enBox.classList.toggle('en-dim', en <= 0); }
  const boltB = document.getElementById('boltBadge');
  if (boltB) { boltB.classList.toggle('en-glow', en > 0); boltB.classList.toggle('en-dim', en <= 0); }
  const btnR = document.getElementById('btnReroll');
  if (btnR) { btnR.classList.toggle('reroll-glow', en >= 2); btnR.classList.toggle('reroll-dim', en < 2); }

  const maxSlotM = Math.max.apply(null, slotMults);
  const mBox = document.getElementById('multBox');
  if (mBox) {
    document.getElementById('multTxt').innerText = maxSlotM > 1 ? ('ДО x' + maxSlotM) : 'x1';
    mBox.classList.toggle('has-bonus', maxSlotM > 1);
  }

  document.getElementById('scCur').innerText = rScore.toLocaleString('ru-RU');
  document.getElementById('scGoal').innerText = rGoal.toLocaleString('ru-RU') + (rScore >= rGoal ? ' ✔️' : '');
  document.getElementById('progFill').style.width = Math.min(100, (rScore / rGoal) * 100) + '%';
  const pw = document.getElementById('progWrap');
  if (pw) pw.classList.toggle('goal-met', rScore >= rGoal);
}
function fireBall() {
  if (phase !== 'PLAY' || currentShots.length === 0) return;
  const bType = currentShots.shift(); updUI(); vibro('hit'); playSnd('shoot');
  cannonRecoil = 7;
  const isG = bType === 'G' || goldRain;
  const baseVx = activeCtrl === 'auto' ? cannon.dir * 0.42 : (Math.random() - 0.5) * 0.22;
  balls.push({ x: cannon.x, y: 48, vx: baseVx, vy: 1.4, r: 10, gold: isG, hits: 0, maxHits: 45, age: 0, trail: new Array() });
  if (splitNext) {
    splitNext = false;
    balls.push({ x: cannon.x + 8, y: 48, vx: baseVx + 1.3, vy: 1.4, r: 10, gold: isG, hits: 0, maxHits: 45, age: 0, trail: new Array() });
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
      let bestP = null, bestD = 38;
      pegs.forEach(p => {
        if (p.y > 330) return;
        const d = Math.hypot(pt.x - p.x, pt.y - p.y);
        if (d < bestD) { bestD = d; bestP = p; }
      });
      if (!bestP) { document.getElementById('upHint').innerText = '⚠️ НАЖМИ ПРЯМО НА ПОДСВЕЧЕННЫЙ ПИН!'; return; }
      const dirX = selectTargetType === 'rail_r' ? 1 : -1;
      let targetP = null, minPairD = 68;
      pegs.forEach(p2 => {
        if (p2.y > bestP.y + 15 && p2.y < bestP.y + 52 && (p2.x - bestP.x) * dirX > 8) {
          const d2 = Math.hypot(p2.x - bestP.x, p2.y - bestP.y);
          if (d2 < minPairD) { minPairD = d2; targetP = p2; }
        }
      });
      const x2 = targetP ? targetP.x : Math.max(48, Math.min(cv.width - 48, bestP.x + dirX * 36));
      const y2 = targetP ? targetP.y : bestP.y + 32;
      rails.push({ x1: bestP.x, y1: bestP.y, x2: x2, y2: y2 });
      playSnd('slot'); beginShooting();
    } else if (selectTargetType === 'magnet_u') {
      if (pt.y > 80 && pt.y < 365 && pt.x > 45 && pt.x < cv.width - 45) {
        fieldMagnets.push({ x: pt.x, y: pt.y, r: 58, born: performance.now() });
        playSnd('slot'); beginShooting();
      } else {
        document.getElementById('upHint').innerText = '⚠️ СТАВЬ МАГНИТ ВНУТРИ ЗОНЫ ПИНОВ!';
      }
    } else if (selectTargetType === 'slot_up' || selectTargetType === 'slot_x2' || selectTargetType === 'slot_x4' || selectTargetType === 'portal_slot') {
      const idx = Math.floor((pt.x - 24) / ((cv.width - 48) / slots.length));
      if (idx >= 0 && idx < slots.length) {
        if (selectTargetType === 'portal_slot') {
          slotPortals.splice(idx, 1, 4);
        } else if (selectTargetType === 'slot_x2') {
          slotMults.splice(idx, 1, Math.min(16, slotMults.at(idx) * 2));
        } else if (selectTargetType === 'slot_x4') {
          slotMults.splice(idx, 1, Math.min(16, slotMults.at(idx) * 4));
        } else {
          slots.splice(idx, 1, Math.min(500000, slots.at(idx) + 3500));
        }
        slotFlash.splice(idx, 1, 1); playSnd('slot'); beginShooting();
      }
    }
    return;
  }
  if (phase !== 'PLAY' || currentShots.length === 0) return;
  if (activeCtrl === 'auto') fireBall();
  else if (activeCtrl === 'tap') { cannon.x = Math.max(cannon.minX, Math.min(cannon.maxX, pt.x)); fireBall(); }
  else if (activeCtrl === 'drag') { cv.setPointerCapture(e.pointerId); dragging = true; cannon.x = Math.max(cannon.minX, Math.min(cannon.maxX, pt.x)); }
});
cv.addEventListener('pointermove', e => {
  if (dragging && activeCtrl === 'drag' && phase === 'PLAY') {
    e.preventDefault();
    cannon.x = Math.max(cannon.minX, Math.min(cannon.maxX, getCanvasPos(e).x));
  }
});
cv.addEventListener('pointerup', () => { if (dragging) { dragging = false; fireBall(); } });
cv.addEventListener('pointercancel', () => { if (dragging) { dragging = false; } });

function checkRoundEnd() {
  if (phase === 'PLAY' && currentShots.length === 0 && balls.length === 0) {
    phase = 'END';
    if (endTimer) clearTimeout(endTimer);
    endTimer = setTimeout(() => { endTimer = null; showRoundResult(); }, 450);
  }
}
function showRoundResult() {
  const passed = rScore >= rGoal;
  document.getElementById('rowShields').classList.toggle('hidden', gameMode === 'T');
  document.getElementById('resMis').innerText = sniperHits + '/' + sniperNeed;
  document.getElementById('resSaveBtn').classList.add('hidden');

  if (passed) {
    vibro('win'); playSnd('win'); en += 1;
    const today = new Date().toISOString().slice(0, 10);
    if (save.dailyDay !== today) { save.dailyDay = today; save.dailyRounds = 0; save.dailyClaimed = new Array(); }
    save.dailyRounds++; saveGame();

    document.getElementById('resHead').innerText = 'РЕЗУЛЬТАТЫ';
    document.getElementById('resTitle').innerText = 'Раунд ' + rnd + ' пройден!';
    document.getElementById('resTitle').style.color = '#ff4dff';
    document.getElementById('resRnd').innerText = rScore.toLocaleString('ru-RU');
    document.getElementById('resEn').innerText = '1';
    document.getElementById('resSh').innerText = '🛡️'.repeat(shields);
    document.getElementById('resTot').innerText = totScore.toLocaleString('ru-RU');
    document.getElementById('resSub').innerText = 'Прогресс сохранен в профиль Telegram';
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
    document.getElementById('resTitle').innerText = 'Не хватило: ' + (rGoal - rScore).toLocaleString('ru-RU');
    document.getElementById('resTitle').style.color = '#ffea00';
    document.getElementById('resRnd').innerText = rScore.toLocaleString('ru-RU');
    document.getElementById('resEn').innerText = '0';
    document.getElementById('resSh').innerText = '🛡️'.repeat(shields);
    document.getElementById('resTot').innerText = totScore.toLocaleString('ru-RU');
    document.getElementById('resSub').innerText = 'Щит спас забег!';
    document.getElementById('resBtn').innerText = 'ДАЛЬШЕ';
    document.getElementById('resBtn').onclick = () => { cM('mRes'); rnd++; prepareRound(); };
  } else {
    document.getElementById('resHead').innerText = 'ИГРА ОКОНЧЕНА';
    document.getElementById('resTitle').innerText = 'Не хватило: ' + (rGoal - rScore).toLocaleString('ru-RU');
    document.getElementById('resTitle').style.color = '#ff3b6b';
    document.getElementById('resRnd').innerText = rScore.toLocaleString('ru-RU');
    document.getElementById('resEn').innerText = '0';
    document.getElementById('resSh').innerText = '💔';
    document.getElementById('resTot').innerText = totScore.toLocaleString('ru-RU');
    document.getElementById('resSub').innerText = 'Заряди золотой шар (100% добивание) или выйди';
    document.getElementById('resSaveBtn').classList.remove('hidden');
    document.getElementById('resBtn').innerText = 'В МЕНЮ';
    document.getElementById('resBtn').onclick = () => finishRun();
  }
  oM('mRes');
}

function watchRescueAd() {
  watchAd('Золотой шар спасения (100% победа)', () => {
    rescueRound();
  });
}

function rescueRound() {
  cM('mRes');
  if (endTimer) { clearTimeout(endTimer); endTimer = null; }
  savedSlotsBeforeRescue = slots.slice();
  const need = Math.max(1000, rGoal - rScore);
  const minBase = Math.ceil((need / 2) / 500) * 500;
  slots = slots.map((v, i) => {
    const pos = v <= 0 ? Math.max(2500, Math.abs(v)) : v;
    const sm = slotMults.at(i) || 1;
    const reqForSlot = Math.ceil((need / (2 * sm)) / 500) * 500;
    return Math.max(pos, reqForSlot, minBase);
  });
  slotFlash = slots.map(() => 1);
  phase = 'PLAY';
  currentShots = new Array('G');
  document.getElementById('playHint').innerText = '✨ СПАСЕНИЕ! ВСЕ ЛУНКИ УСИЛЕНЫ ДЛЯ 100% ПОБЕДЫ!';
  switchBottomPanel('PLAY'); updUI();
}
function finishRun() {
  cM('mRes'); cM('mPau');
  if (endTimer) { clearTimeout(endTimer); endTimer = null; }
  savedSlotsBeforeRescue = null;
  sniperHits = 0; missionRewardPending = false;
  const multStars = gameMode === 'C' ? 1.5 : 1;
  const earned = Math.max(5, Math.floor((totScore / 2000) * multStars));
  save.stars += earned; save.totalEarned = (save.totalEarned || 0) + totScore;
  if (gameMode === 'T' && totScore > save.bestT) save.bestT = totScore;
  if (gameMode === 'E' && totScore > save.bestE) save.bestE = totScore;
  if (gameMode === 'C' && totScore > save.bestC) save.bestC = totScore;
  saveGame(); toLobby();
}

function collideSegment(b, x1, y1, x2, y2, bounce) {
  const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy;
  if (len2 === 0) return false;
  let t = Math.max(0, Math.min(1, ((b.x - x1) * dx + (b.y - y1) * dy) / len2));
  const cx = x1 + t * dx, cy = y1 + t * dy, dist = Math.hypot(b.x - cx, b.y - cy);
  if (dist < b.r && dist > 0.0001) {
    const nx = (b.x - cx) / dist, ny = (b.y - cy) / dist;
    b.x = cx + nx * (b.r + 0.5); b.y = cy + ny * (b.r + 0.5);
    const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) { b.vx -= (1 + bounce) * vn * nx; b.vy -= (1 + bounce) * vn * ny; }
    return true;
  }
  return false;
}

function addSparks(x, y, col) {
  for (let i = 0; i < 8; i++) {
    const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 2.5;
    sparks.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, col: col });
  }
}

function addShockwave(x, y, col, maxR) {
  shockwaves.push({ x: x, y: y, r: 5, maxR: maxR || 24, life: 1, col: col || '#00f0ff' });
}

function drawCannon(x, recoil) {
  const cy = 6 - recoil;
  ctx.save();
  if (dragging && activeCtrl === 'drag' && phase === 'PLAY') {
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(x, cy + 38); ctx.lineTo(x, 380); ctx.stroke(); ctx.setLineDash([]);
  }
  const bodyGrad = ctx.createLinearGradient(x - 24, 0, x + 24, 0);
  bodyGrad.addColorStop(0, '#131d36'); bodyGrad.addColorStop(0.5, '#354b82'); bodyGrad.addColorStop(1, '#131d36');
  ctx.fillStyle = bodyGrad; ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x - 22, cy, 44, 18, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1b2847';
  ctx.fillRect(x - 27, cy + 4, 5, 14); ctx.fillRect(x + 22, cy + 4, 5, 14);
  const nextIsGold = (currentShots.at(0) === 'G') || goldRain;
  ctx.beginPath(); ctx.arc(x, cy + 20, 15, 0, Math.PI);
  ctx.fillStyle = nextIsGold ? 'rgba(255, 215, 0, 0.25)' : 'rgba(0, 240, 255, 0.25)'; ctx.fill();
  ctx.strokeStyle = nextIsGold ? '#ffd700' : '#00f0ff'; ctx.lineWidth = 2.5; ctx.stroke();
  if (phase === 'PLAY' && currentShots.length > 0) {
    ctx.beginPath(); ctx.arc(x, cy + 23, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = nextIsGold ? '#ffea00' : '#00e5ff'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 2.5, cy + 20.5, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
function drawSlots(marginX, sw, slotTop, slotH) {
  const targetSlotCard = phase === 'PLACE' && (selectTargetType.startsWith('slot') || selectTargetType === 'portal_slot');
  slots.forEach((val, i) => {
    const sx = marginX + i * sw, fl = slotFlash.at(i), neg = val < 0, isQ = !questDone && i === questSlot, pLeft = slotPortals.at(i), sm = slotMults.at(i);
    if (fl > 0) slotFlash.splice(i, 1, Math.max(0, fl - 0.05));
    const g = ctx.createLinearGradient(0, slotTop, 0, slotTop + slotH);
    g.addColorStop(0, 'rgba(13, 5, 29, 0.2)');
    g.addColorStop(1, pLeft > 0 ? 'rgba(0, 240, 255, 0.55)' : (fl > 0 ? 'rgba(255, 77, 255, 0.65)' : (neg ? 'rgba(255, 59, 107, 0.45)' : (isQ ? 'rgba(0, 255, 136, 0.38)' : (sm > 1 ? 'rgba(255, 215, 0, 0.4)' : (val >= 5000 ? 'rgba(255, 215, 0, 0.32)' : 'rgba(0, 229, 255, 0.22)'))))));
    ctx.fillStyle = g; ctx.fillRect(sx + 3, slotTop + 6, sw - 6, slotH - 6);
    if (targetSlotCard || fl > 0.2) {
      ctx.strokeStyle = fl > 0.2 ? 'rgba(255, 255, 255, ' + fl + ')' : 'rgba(255, 234, 0, 0.75)';
      ctx.lineWidth = fl > 0.2 ? 2 : 1.5;
      ctx.strokeRect(sx + 3, slotTop + 6, sw - 6, slotH - 6);
    }
    ctx.fillStyle = pLeft > 0 ? '#00f0ff' : (neg ? '#ff3b6b' : (isQ ? '#00ff88' : (sm > 1 || val >= 5000 ? '#ffea00' : '#00f0ff')));
    ctx.fillRect(sx + 5, slotTop + slotH - 5, sw - 10, 4);
    if (pLeft > 0) {
      ctx.fillStyle = '#00f0ff'; ctx.font = '900 11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('🌀' + pLeft, sx + sw / 2, slotTop - 10);
    } else if (sm > 1) {
      ctx.fillStyle = '#ffea00'; ctx.font = '900 11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('x' + sm, sx + sw / 2, slotTop - 10);
    } else if (isQ) {
      ctx.strokeStyle = '#00ff88'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx + sw / 2, slotTop - 10, 6, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#00ff88'; ctx.beginPath(); ctx.arc(sx + sw / 2, slotTop - 10, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.save(); ctx.translate(sx + sw / 2, slotTop + slotH / 2 + 2); ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = neg ? '#ff5277' : (isQ ? '#00ff88' : (sm > 1 || val >= 5000 ? '#ffea00' : '#fff'));
    ctx.font = '900 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(val * sm, 0, 0); ctx.restore();
  });
  for (let i = 0; i <= slots.length; i++) {
    const px = marginX + i * sw;
    ctx.fillStyle = '#1b2847'; ctx.strokeStyle = targetSlotCard ? '#ffea00' : '#00e5ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(px - 3, slotTop, 6, slotH, [3, 3, 0, 0]); ctx.fill(); ctx.stroke();
  }
}

function loop() {
  const now = performance.now();
  ctx.save();
  if (shake > 0) { ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.86; if (shake < 0.4) shake = 0; }
  if (cannonRecoil > 0) { cannonRecoil *= 0.78; if (cannonRecoil < 0.2) cannonRecoil = 0; }
  ctx.clearRect(0, 0, cv.width, cv.height);

  ctx.strokeStyle = 'rgba(0, 229, 255, 0.06)'; ctx.lineWidth = 1;
  for (let gx = 38; gx < cv.width; gx += 38) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, cv.height); ctx.stroke(); }
  for (let gy = 40; gy < cv.height; gy += 40) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(cv.width, gy); ctx.stroke(); }

  if (phase === 'PLACE' && selectTargetType === 'magnet_u') {
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.strokeRect(45, 80, cv.width - 90, 285); ctx.setLineDash([]);
  }

  if (phase === 'PLAY' && activeCtrl === 'auto') {
    cannon.x += cannon.dir * cannon.speed;
    if (cannon.x >= cannon.maxX || cannon.x <= cannon.minX) cannon.dir *= -1;
  }

  drawCannon(cannon.x, cannonRecoil);

  ctx.fillStyle = '#1b2847'; ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 55); sideBumpers.slice(0, 6).forEach(s => ctx.lineTo(s.x2, s.y2)); ctx.lineTo(0, 390); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cv.width, 55); sideBumpers.slice(6, 12).forEach(s => ctx.lineTo(s.x2, s.y2)); ctx.lineTo(cv.width, 390); ctx.closePath(); ctx.fill(); ctx.stroke();

  fieldMagnets.forEach(m => {
    const cooling = (m.cooldownUntil || 0) > now;
    if (!cooling && m.holdStart && now - m.holdStart >= 1600) {
      m.holdStart = 0;
      m.cooldownUntil = now + 1800;
    }
    const active = (m.cooldownUntil || 0) <= now;
    const pulse = active ? (0.88 + 0.12 * Math.sin(now / 120)) : 0.65;
    ctx.beginPath(); ctx.arc(m.x, m.y, m.r * pulse, 0, Math.PI * 2);
    ctx.fillStyle = active ? 'rgba(0, 240, 255, 0.11)' : 'rgba(255, 152, 0, 0.08)'; ctx.fill();
    ctx.strokeStyle = active ? 'rgba(0, 240, 255, 0.55)' : 'rgba(255, 152, 0, 0.45)';
    ctx.lineWidth = 1.8; ctx.setLineDash(active ? [4, 4] : [2, 6]); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = active ? 1 : 0.55;
    ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🧲', m.x, m.y);
    ctx.globalAlpha = 1;
  });
  rails.forEach(r => {
    ctx.strokeStyle = '#ffffff'; ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 8; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(r.x1, r.y1); ctx.lineTo(r.x2, r.y2); ctx.stroke(); ctx.shadowBlur = 0;
  });

  const placeRail = phase === 'PLACE' && (selectTargetType === 'rail_r' || selectTargetType === 'rail_l');
  pegs.forEach(p => {
    if (p.hit > 0) p.hit -= 0.06;
    if (placeRail && p.y <= 330) {
      ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r + p.hit * 2.5, 0, Math.PI * 2);
    ctx.fillStyle = p.hit > 0 ? '#fff' : (p.type === 'G' ? '#ffd700' : (p.type === 'P' ? '#ff33ff' : (p.type === 'B' ? '#ff3b6b' : '#8a94b8')));
    ctx.fill();
  });

  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const swv = shockwaves[i];
    swv.r += 1.4; swv.life -= 0.055;
    if (swv.life <= 0) { shockwaves.splice(i, 1); continue; }
    ctx.save(); ctx.globalAlpha = swv.life * 0.7; ctx.strokeStyle = swv.col; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(swv.x, swv.y, swv.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }

  const marginX = 24, sw = (cv.width - marginX * 2) / slots.length, slotTop = cv.height - 84, slotH = 76;
  drawSlots(marginX, sw, slotTop, slotH);

  const isPlayingScr = document.getElementById('s2').classList.contains('on') && !document.getElementById('mPau').classList.contains('on');
  const maxTrailLen = save.trail === 'supernova' ? 22 : (save.trail === 'pickme' ? 14 : 10);

  if (isPlayingScr && phase === 'PLAY' && currentShots.length === 0 && balls.length === 0) {
    checkRoundEnd();
  }

  for (let i = balls.length - 1; i >= 0; i--) {
    if (!isPlayingScr) break;
    const b = balls[i];
    b.age = (b.age || 0) + 1;
    b.trail.push({ x: b.x, y: b.y });
    while (b.trail.length > maxTrailLen) b.trail.shift();

    fieldMagnets.forEach(m => {
      const dx = m.x - b.x, dy = m.y - b.y, d = Math.hypot(dx, dy);
      if (d < m.r && d > 4) {
        if ((m.cooldownUntil || 0) <= now) {
          if (!m.holdStart) m.holdStart = now;
          b.vx += (dx / d) * 0.24;
          b.vy += (dy / d) * 0.19;
        } else {
          b.vy += 0.24;
          b.vx += (b.x >= m.x ? 0.09 : -0.09);
        }
      }
    });

    b.vy += 0.165; b.x += b.vx; b.y += b.vy;
    if (b.x < 28) { b.x = 28; b.vx = Math.abs(b.vx) * 0.75 + 0.6; }
    if (b.x > cv.width - 28) { b.x = cv.width - 28; b.vx = -Math.abs(b.vx) * 0.75 - 0.6; }
    if (b.y < 12) { b.y = 12; b.vy = Math.abs(b.vy) * 0.6 + 1; }
    sideBumpers.forEach((s, idx) => { if (collideSegment(b, s.x1, s.y1, s.x2, s.y2, 0.75)) { b.vx += idx < 6 ? 1.1 : -1.1; b.vy = Math.max(b.vy, 1.2); vibro('hit'); playSnd('hit', 1); } });
    rails.forEach(r => { if (collideSegment(b, r.x1, r.y1, r.x2, r.y2, 0.8)) { b.hits++; vibro('hit'); playSnd('hit', 2); } });

    for (let sIdx = 0; sIdx <= slots.length; sIdx++) {
      const px = marginX + sIdx * sw;
      if (collideSegment(b, px, slotTop, px, slotTop + slotH, 0.65)) { b.hits++; vibro('hit'); }
    }
    for (let j = i - 1; j >= 0; j--) {
      const b2 = balls[j], dx = b.x - b2.x, dy = b.y - b2.y, d = Math.hypot(dx, dy), minD = b.r + b2.r;
      if (d < minD && d > 0.01) {
        const nx = dx / d, ny = dy / d, ov = (minD - d) * 0.5;
        b.x += nx * ov; b.y += ny * ov; b2.x -= nx * ov; b2.y -= ny * ov;
        const dv = (b.vx - b2.vx) * nx + (b.vy - b2.vy) * ny;
        if (dv < 0) { b.vx -= dv * nx * 0.8; b.vy -= dv * ny * 0.8; b2.vx += dv * nx * 0.8; b2.vy += dv * ny * 0.8; b.hits++; b2.hits++; }
      }
    }
    pegs.forEach(p => {
      const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy);
      if (d < b.r + p.r && d > 0.001) {
        p.hit = 1; b.hits++; vibro('hit'); playSnd('hit', Math.min(8, Math.floor(b.hits / 4)));
        addShockwave(p.x, p.y, p.type === 'G' ? '#ffd700' : (p.type === 'P' ? '#ff33ff' : (p.type === 'B' ? '#ff3b6b' : '#00f0ff')), 22);
        if (b.hits > 0 && b.hits % 10 === 0) {
          floatTexts.push({ x: b.x, y: b.y - 14, txt: '🔥 COMBO x' + b.hits, life: 0.85, col: '#00f0ff' });
        }
        if (p.type === 'G') {
          const bn = 450 * (b.gold ? 2 : 1); rScore += bn; totScore += bn;
          addSparks(p.x, p.y, '#ffd700'); floatTexts.push({ x: p.x, y: p.y - 6, txt: '+' + bn, life: 0.85, col: '#ffea00' }); updUI();
        } else if (p.type === 'P') { b.gold = true; addSparks(p.x, p.y, '#ff33ff'); }
        else if (p.type === 'B') { const bn = 4500; rScore += bn; totScore += bn; shake = 7; p.type = 'N'; addSparks(p.x, p.y, '#ff3b6b'); floatTexts.push({ x: p.x, y: p.y - 10, txt: '💥 +' + bn, life: 1, col: '#ff3b6b' }); updUI(); }
        const ang = Math.atan2(dy, dx), spd = Math.max(1.9, Math.hypot(b.vx, b.vy) * 0.65);
        b.vx = Math.cos(ang) * spd + (Math.random() - 0.5) * 0.55; b.vy = Math.sin(ang) * spd;
        b.x = p.x + Math.cos(ang) * (b.r + p.r + 0.5); b.y = p.y + Math.sin(ang) * (b.r + p.r + 0.5);
      }
    });

    if (b.hits >= b.maxHits || b.age > 1100) {
      const ovBn = 1500 * (b.gold ? 2 : 1);
      rScore += ovBn; totScore += ovBn; shake = 5;
      addSparks(b.x, b.y, '#ff1744'); addSparks(b.x, b.y, '#ffea00');
      addShockwave(b.x, b.y, '#ffea00', 38);
      floatTexts.push({ x: b.x, y: b.y - 8, txt: '💥 ПЕРЕГРЕВ! +' + ovBn, life: 1, col: '#ffea00' });
      updUI(); balls.splice(i, 1); checkRoundEnd(); continue;
    }

    if (save.trail === 'pickme') {
      if (Math.random() < 0.45) sparks.push({ x: b.x + (Math.random() - 0.5) * 14, y: b.y + (Math.random() - 0.5) * 14, vx: (Math.random() - 0.5) * 1.2, vy: -0.5 - Math.random(), life: 0.9, col: Math.random() < 0.5 ? '#ffffff' : '#ffb6e6' });
      b.trail.forEach((pt, idx) => {
        const k = (idx + 1) / b.trail.length;
        ctx.fillStyle = 'rgba(255, 130, 205, ' + (k * 0.42) + ')';
        ctx.beginPath(); ctx.arc(pt.x + Math.sin(idx) * 2.5, pt.y, b.r * (0.6 + k * 0.75), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255, 225, 245, ' + (k * 0.55) + ')';
        ctx.beginPath(); ctx.arc(pt.x - Math.cos(idx) * 2, pt.y, b.r * k * 0.65, 0, Math.PI * 2); ctx.fill();
      });
    } else if (save.trail === 'supernova') {
      if (Math.random() < 0.55) sparks.push({ x: b.x + (Math.random() - 0.5) * 16, y: b.y + (Math.random() - 0.5) * 16, vx: (Math.random() - 0.5) * 1.8, vy: (Math.random() - 0.5) * 1.8, life: 1, col: Math.random() < 0.5 ? '#00f0ff' : '#ffd700' });
      b.trail.forEach((pt, idx) => {
        const k = (idx + 1) / b.trail.length, rad = b.r * (0.4 + k * 0.95);
        const sg = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, rad);
        sg.addColorStop(0, 'rgba(255, 250, 210, ' + (k * 0.85) + ')');
        sg.addColorStop(0.45, 'rgba(224, 64, 251, ' + (k * 0.6) + ')');
        sg.addColorStop(1, 'rgba(0, 240, 255, 0)');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2); ctx.fill();
        if (idx % 6 === 0) {
          ctx.strokeStyle = 'rgba(0, 240, 255, ' + (k * 0.5) + ')'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(pt.x, pt.y, rad + 3, 0, Math.PI * 2); ctx.stroke();
        }
      });
    } else if (save.trail !== 'none') {
      b.trail.forEach((pt, idx) => {
        const al = (idx + 1) / b.trail.length * 0.6;
        const cols = {
          smoke: 'rgba(180,190,210,' + al + ')',
          neon: 'rgba(0,240,255,' + al + ')',
          fire: 'rgba(255,110,0,' + al + ')',
          rainbow: 'hsla(' + ((Date.now() / 4 + idx * 35) % 360) + ',100%,60%,' + al + ')'
        };
        ctx.fillStyle = cols[save.trail] || cols.neon;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, b.r * ((idx + 1) / b.trail.length), 0, Math.PI * 2); ctx.fill();
      });
    }

    const heat = Math.min(1, b.hits / b.maxHits);
    const grad = ctx.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, b.r);
    if (b.gold) { grad.addColorStop(0, '#fff9c4'); grad.addColorStop(0.5, '#ffea00'); grad.addColorStop(1, '#ff8f00'); }
    else { grad.addColorStop(0, '#b3e5fc'); grad.addColorStop(0.5, '#00b0ff'); grad.addColorStop(1, '#304ffe'); }
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fillStyle = grad; ctx.fill();
    if (heat > 0.25) {
      ctx.fillStyle = 'rgba(255, 20, 60, ' + (heat * 0.72) + ')';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = heat > 0.75 ? '#ff5277' : 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5; ctx.stroke();

    if (b.y > slotTop + 26) {
      let idx = Math.max(0, Math.min(slots.length - 1, Math.floor((b.x - marginX) / sw)));
      let gained = slots.at(idx) * slotMults.at(idx) * (b.gold ? 2 : 1);
      if (!questDone && idx === questSlot) {
        questDone = true; gained += questBonus; sniperHits++; playSnd('win');
        floatTexts.push({ x: cv.width / 2, y: slotTop - 44, txt: '◎ МИШЕНЬ! +' + questBonus + ' (' + sniperHits + '/' + sniperNeed + ')', life: 1.2, col: '#00ff88' });
        if (sniperHits >= sniperNeed) { sniperHits = 0; missionRewardPending = true; floatTexts.push({ x: cv.width / 2, y: slotTop - 64, txt: '👑 МИССИЯ ВЫПОЛНЕНА!', life: 1.4, col: '#ffd700' }); }
      }
      rScore = Math.max(0, rScore + gained); totScore = Math.max(0, totScore + gained); slotFlash.splice(idx, 1, 1); vibro('slot'); playSnd('slot');
      if (Math.abs(gained) >= 5000) { shake = 6; addShockwave(marginX + idx * sw + sw / 2, slotTop + 20, '#ffea00', 34); }
      if (!bonusEn1 && rScore >= rGoal * 3) { bonusEn1 = true; en++; floatTexts.push({ x: cv.width / 2, y: slotTop - 26, txt: 'ДОП. ЦЕЛЬ 1: +1 ⚡!', life: 1.1, col: '#00f0ff' }); }
      if (!bonusEn2 && rScore >= rGoal * 10) { bonusEn2 = true; en += 2; floatTexts.push({ x: cv.width / 2, y: slotTop - 26, txt: 'ДОП. ЦЕЛЬ 2: +2 ⚡!', life: 1.1, col: '#ffea00' }); }
      floatTexts.push({ x: marginX + idx * sw + sw / 2, y: slotTop - 6, txt: (gained >= 0 ? '+' : '') + gained.toLocaleString('ru-RU'), life: 1, col: gained < 0 ? '#ff3b6b' : (b.gold ? '#ffea00' : '#fff') });
      updUI();

      if (slotPortals.at(idx) > 0) {
        slotPortals.splice(idx, 1, slotPortals.at(idx) - 1);
        b.y = 48; b.x = Math.max(66, Math.min(314, b.x + (Math.random() - 0.5) * 40));
        b.vy = 1.4; b.age = 0; b.trail = new Array();
        addSparks(b.x, b.y, '#00f0ff');
        floatTexts.push({ x: marginX + idx * sw + sw / 2, y: slotTop - 24, txt: '🌀 ПОРТАЛ!', life: 1, col: '#00f0ff' });
      } else {
        balls.splice(i, 1); checkRoundEnd();
      }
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
