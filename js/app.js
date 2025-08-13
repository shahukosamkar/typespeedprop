import { WpmChart } from './chart.js';
import { ClickSound } from './sounds.js';
import { getLeaderboard, saveScore } from './leaderboard.js';

const WORDS_API = 'https://api.wordnik.com/v4/words.json/randomWords?limit=200&api_key=a2a73e7b926c924fad7001ca3111acd55af2ffabf50eb4ae5';

// Simple, common, child-friendly vocabulary pool
const SIMPLE_WORDS = (
  'the be to of and a in that have I it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us cat dog school home game play house car tree water food book story world city friend happy easy simple quick fast slow small big light dark fun learn read write code type keyboard letter sound click test start stop try again share save best score speed words minute second focus error line chart graph theme color sky sun moon star space earth sea river beach mountain road bike run walk jump sleep dream laugh smile music song photo video phone computer mouse screen window door table chair ball park family child kids teacher class room pencil paper note list task goal idea help kind nice talk speak think open close left right above under near far early late today night today tomorrow yes no true false start end begin finish'
).split(' ');
const SIMPLE_SET = new Set(SIMPLE_WORDS);

const els = {
  landing: document.getElementById('landing'),
  startBtn: document.getElementById('startBtn'),
  // sound controls removed
  themeToggle: document.getElementById('themeToggle'),
  themeIcon: document.getElementById('themeIcon'),
  durationBtns: [...document.querySelectorAll('.duration-btn')],
  modeWordsBtn: document.getElementById('modeWordsBtn'),
  modeParagraphBtn: document.getElementById('modeParagraphBtn'),
  paragraphInputWrap: document.getElementById('paragraphInputWrap'),
  customParagraph: document.getElementById('customParagraph'),
  randomParagraphBtn: document.getElementById('randomParagraphBtn'),
  clearParagraphBtn: document.getElementById('clearParagraphBtn'),
  test: document.getElementById('test'),
  timeLeft: document.getElementById('timeLeft'),
  timerBar: document.getElementById('timerBar'),
  wpmLive: document.getElementById('wpmLive'),
  accuracyLive: document.getElementById('accuracyLive'),
  paragraph: document.getElementById('paragraph'),
  hiddenInput: document.getElementById('hiddenInput'),
  tryAgainMid: document.getElementById('tryAgainMid'),
  soundToggleMid: document.getElementById('soundToggleMid'),
  finish: document.getElementById('finish'),
  finalWPM: document.getElementById('finalWPM'),
  finalAccuracy: document.getElementById('finalAccuracy'),
  finalErrors: document.getElementById('finalErrors'),
  tryAgain: document.getElementById('tryAgain'),
  shareBtn: document.getElementById('shareBtn'),
  saveLeaderboard: document.getElementById('saveLeaderboard'),
  textWrapper: document.getElementById('textWrapper'),
};

// Chart and sound
const chart = new WpmChart(document.getElementById('wpmChart'));
const clickSound = new ClickSound(['/public/button-9.mp3', '/public/click.wav']);

// State
let words = [];
let started = false;
let finished = false;
let totalDuration = 60; // seconds
let timer = totalDuration;
let intervalId = null;
let mode = 'words'; // 'words' | 'paragraph'

let currentIndex = 0; // char index overall
let errorCount = 0;
let typedCount = 0;
let correctCount = 0;
let lastSecondTypedChars = 0;

// Theme
function loadTheme() {
  const saved = localStorage.getItem('theme') || 'light';
  if (saved === 'dark') document.documentElement.classList.add('dark');
  els.themeIcon.textContent = document.documentElement.classList.contains('dark') ? '☀️' : '🌙';
  chart.setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
}

function toggleTheme() {
  document.documentElement.classList.toggle('dark');
  const isDark = document.documentElement.classList.contains('dark');
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
  els.themeIcon.textContent = isDark ? '☀️' : '🌙';
  chart.setTheme(isDark ? 'dark' : 'light');
  // Refresh lined background color
  if (els.paragraph.textContent) {
    const lh = parseFloat(getComputedStyle(els.textWrapper).lineHeight) || 36;
    const color = getComputedStyle(document.documentElement).getPropertyValue('--line-color');
    const svg = encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='2' height='${lh}' viewBox='0 0 2 ${lh}'><line x1='0' y1='${lh-1}' x2='2' y2='${lh-1}' stroke='${color}' stroke-width='1'/></svg>`);
    els.textWrapper.style.backgroundImage = `url("data:image/svg+xml,${svg}")`;
    els.textWrapper.style.backgroundSize = `auto ${lh}px`;
  }
}

function getTargetWordCount() {
  // Keep paragraphs compact; roughly 2 words per second
  return Math.max(30, Math.min(120, totalDuration * 2));
}

// Words
async function fetchWords() {
  try {
    const res = await fetch(WORDS_API);
    if (!res.ok) throw new Error('Failed');
    const data = await res.json();
    const raw = data.map((w) => w.word).filter(Boolean);
    const need = Math.max(120, getTargetWordCount());
    const normalized = raw
      .map((w) => String(w).toLowerCase())
      .filter((w) => /^[a-z]+$/.test(w) && w.length <= 8 && SIMPLE_SET.has(w));
    const pool = [...normalized];
    while (pool.length < need) {
      pool.push(SIMPLE_WORDS[(Math.random() * SIMPLE_WORDS.length) | 0]);
    }
    return pool.slice(0, Math.max(need, pool.length));
  } catch (_) {
    // Fallback list
    return [...SIMPLE_WORDS];
  }
}

async function fetchRandomParagraph() {
  // we stitch a paragraph from random words, sentence-cased and punctuated
  const wordsList = await fetchWords();
  const totalWords = getTargetWordCount();
  const picked = [];
  for (let i = 0; i < totalWords; i++) {
    picked.push(wordsList[(Math.random() * wordsList.length) | 0]);
  }
  // Build sentences of random length 8-16 words
  const sentences = [];
  let idx = 0;
  while (idx < picked.length) {
    const len = Math.min(picked.length - idx, 8 + ((Math.random() * 9) | 0));
    const slice = picked.slice(idx, idx + len);
    idx += len;
    if (slice.length === 0) break;
    slice[0] = slice[0].charAt(0).toUpperCase() + slice[0].slice(1);
    sentences.push(slice.join(' ') + '.');
  }
  return sentences.join(' ');
}

function renderParagraph(text) {
  els.paragraph.innerHTML = '';
  const frag = document.createDocumentFragment();
  const chars = text.split('');
  chars.forEach((ch, i) => {
    const span = document.createElement('span');
    span.textContent = ch;
    span.className = 'word-char';
    if (i === 0) span.classList.add('current');
    frag.appendChild(span);
  });
  els.paragraph.appendChild(frag);

  // Generate lined background to mimic ruled paper
  requestAnimationFrame(() => {
    const lh = parseFloat(getComputedStyle(els.textWrapper).lineHeight) || 36;
    const color = getComputedStyle(document.documentElement).getPropertyValue('--line-color') || (document.documentElement.classList.contains('dark') ? 'rgba(148,163,184,0.25)' : 'rgba(100,116,139,0.25)');
    const svg = encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='2' height='${lh}' viewBox='0 0 2 ${lh}'><line x1='0' y1='${lh-1}' x2='2' y2='${lh-1}' stroke='${color}' stroke-width='1'/></svg>`);
    els.textWrapper.style.backgroundImage = `url("data:image/svg+xml,${svg}")`;
    els.textWrapper.style.backgroundSize = `auto ${lh}px`;
  });
}

function updateCaret(prevIndex, newIndex) {
  const prev = els.paragraph.children[prevIndex];
  if (prev) prev.classList.remove('current');
  const cur = els.paragraph.children[newIndex];
  if (cur) cur.classList.add('current');
}

function computeWpm(charsTyped, secondsElapsed) {
  if (secondsElapsed <= 0) return 0;
  const wordsTyped = charsTyped / 5;
  return Math.round((wordsTyped / secondsElapsed) * 60);
}

function updateLiveStats() {
  const elapsed = totalDuration - timer;
  const wpm = computeWpm(correctCount, elapsed || 1);
  const accuracy = typedCount === 0 ? 100 : Math.max(0, Math.round((correctCount / typedCount) * 100));
  els.wpmLive.textContent = String(wpm);
  els.accuracyLive.textContent = `${accuracy}%`;
}

function tick() {
  timer -= 1;
  els.timeLeft.textContent = String(timer);
  if (els.timerBar) {
    const pct = Math.max(0, (timer / totalDuration) * 100);
    els.timerBar.style.width = pct + '%';
  }

  // push WPM for this second
  const wpm = computeWpm(correctCount, totalDuration - timer || 1);
  chart.push(wpm);
  lastSecondTypedChars = 0;

  if (timer <= 0) {
    finishTest();
  }
}

function startTimer() {
  if (intervalId) return;
  intervalId = setInterval(tick, 1000);
}

function resetState() {
  started = false;
  finished = false;
  timer = totalDuration;
  currentIndex = 0;
  errorCount = 0;
  typedCount = 0;
  correctCount = 0;
  lastSecondTypedChars = 0;
  els.timeLeft.textContent = String(totalDuration);
  els.wpmLive.textContent = '0';
  els.accuracyLive.textContent = '100%';
  if (intervalId) clearInterval(intervalId);
  intervalId = null;
  chart.reset();
}

async function initTest() {
  resetState();
  let paragraphText = '';
  if (mode === 'paragraph') {
    const custom = (els.customParagraph.value || '').trim();
    paragraphText = custom || 'Solar flares form around sunspots. Energy bursts from the sun\'s surface and rushes into space.';
  } else {
    words = await fetchWords();
    const count = getTargetWordCount();
    paragraphText = words.slice(0, count).join(' ');
  }
  els.hiddenInput.value = '';
  renderParagraph(paragraphText);
}

function show(section) {
  els.landing.classList.toggle('hidden', section !== 'landing');
  els.test.classList.toggle('hidden', section !== 'test');
  els.finish.classList.toggle('hidden', section !== 'finish');
}

function startTestFlow() {
  show('test');
  initTest().then(() => {
    els.hiddenInput.focus();
  });
}

function finishTest() {
  if (finished) return;
  finished = true;
  if (intervalId) clearInterval(intervalId);
  intervalId = null;

  const finalWpm = computeWpm(correctCount, totalDuration);
  const finalAccuracy = typedCount === 0 ? 0 : Math.max(0, Math.round((correctCount / typedCount) * 100));
  els.finalWPM.textContent = String(finalWpm);
  els.finalAccuracy.textContent = `${finalAccuracy}%`;
  els.finalErrors.textContent = String(errorCount);
  show('finish');
}

function handleInput(e) {
  if (finished) return;
  const value = e.target.value;
  if (!started && value.length > 0) {
    started = true;
    startTimer();
  }

  // Compare against target chars
  const targetChars = els.paragraph.textContent;
  const spans = els.paragraph.children;
  const len = Math.min(value.length, targetChars.length);
  typedCount = value.length;
  correctCount = 0;
  errorCount = 0;

  for (let i = 0; i < spans.length; i++) {
    const span = spans[i];
    span.classList.remove('correct', 'incorrect');
  }

  for (let i = 0; i < len; i++) {
    const expected = targetChars[i];
    const got = value[i];
    if (got === expected) {
      spans[i].classList.add('correct');
      correctCount++;
    } else {
      spans[i].classList.add('incorrect');
      errorCount++;
    }
  }

  currentIndex = Math.min(value.length, spans.length - 1);
  updateCaret(currentIndex - 1, currentIndex);
  updateLiveStats();
}

function handleKeydown(ev) {
  if (finished) return;
  // sound disabled by request
}

function shareResults() {
  const wpm = els.finalWPM.textContent;
  const acc = els.finalAccuracy.textContent;
  const url = location.href;
  const text = `I just scored ${wpm} WPM at ${acc} accuracy on TypeSpeed! ${url}`;
  navigator.clipboard.writeText(text).then(() => {
    alert('Results copied to clipboard!');
  });
}

async function saveToLeaderboard() {
  const nameKey = 'username';
  let username = localStorage.getItem(nameKey);
  if (!username) {
    username = prompt('Enter a username to appear on the leaderboard:')?.trim();
    if (!username) return;
    localStorage.setItem(nameKey, username);
  }
  const wpm = Number(els.finalWPM.textContent) || 0;
  await saveScore(username, wpm);
  alert('Saved! We keep only your best WPM.');
}

function bindEvents() {
  els.startBtn.addEventListener('click', startTestFlow);
  els.durationBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      els.durationBtns.forEach((b) => {
        const active = b === btn;
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
        if (active) {
          b.classList.add('bg-accent', 'text-white');
          b.classList.remove('border', 'border-slate-200', 'dark:border-slate-700');
        } else {
          b.classList.remove('bg-accent', 'text-white');
          b.classList.add('border', 'border-slate-200', 'dark:border-slate-700');
        }
      });
      totalDuration = Number(btn.dataset.duration) || 60;
      chart.setMaxPoints(totalDuration);
      resetState();
    });
  });

  // Mode toggles
  els.modeWordsBtn.addEventListener('click', () => {
    mode = 'words';
    els.modeWordsBtn.classList.add('bg-accent','text-white');
    els.modeWordsBtn.setAttribute('aria-pressed','true');
    els.modeParagraphBtn.classList.remove('bg-accent','text-white');
    els.modeParagraphBtn.classList.add('border','border-slate-200','dark:border-slate-700');
    els.modeParagraphBtn.setAttribute('aria-pressed','false');
    els.paragraphInputWrap.classList.add('hidden');
    resetState();
  });
  els.modeParagraphBtn.addEventListener('click', () => {
    mode = 'paragraph';
    els.modeParagraphBtn.classList.add('bg-accent','text-white');
    els.modeParagraphBtn.setAttribute('aria-pressed','true');
    els.modeWordsBtn.classList.remove('bg-accent','text-white');
    els.modeWordsBtn.classList.add('border','border-slate-200','dark:border-slate-700');
    els.modeWordsBtn.setAttribute('aria-pressed','false');
    els.paragraphInputWrap.classList.remove('hidden');
    resetState();
  });

  if (els.randomParagraphBtn) {
    els.randomParagraphBtn.addEventListener('click', async () => {
      els.randomParagraphBtn.disabled = true;
      els.randomParagraphBtn.textContent = 'Generating...';
      try {
        const para = await fetchRandomParagraph();
        els.customParagraph.value = para;
      } finally {
        els.randomParagraphBtn.disabled = false;
        els.randomParagraphBtn.textContent = 'Random Paragraph';
      }
    });
  }
  if (els.clearParagraphBtn) {
    els.clearParagraphBtn.addEventListener('click', () => {
      els.customParagraph.value = '';
      els.customParagraph.focus();
    });
  }
  els.tryAgainMid.addEventListener('click', () => initTest());
  els.tryAgain.addEventListener('click', () => {
    show('test');
    initTest();
    els.hiddenInput.focus();
  });
  els.shareBtn.addEventListener('click', shareResults);
  els.saveLeaderboard.addEventListener('click', saveToLeaderboard);
  els.textWrapper.addEventListener('click', () => els.hiddenInput.focus());
  // sound UI removed
  // mid sound toggle removed
  els.themeToggle.addEventListener('click', toggleTheme);
  els.hiddenInput.addEventListener('input', handleInput);
  els.hiddenInput.addEventListener('keydown', handleKeydown);
  // Fallback: clicks on body or first keypress will unlock audio contexts (mobile/iOS)
  const unlock = async () => { try { await clickSound.ensureActive(); } catch(_){}; window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });
}

async function bootstrap() {
  loadTheme();
  bindEvents();
  await clickSound.init();
}

bootstrap();


