'use strict';

// ─── Body parts ───────────────────────────────────────────────────────────────
const PARTS = [
  { id:'ears',  label:'Ears',  explore:'These are my ears! I can hear everything with them!',     quiz:'Can you find my ears?' },
  { id:'eyes',  label:'Eyes',  explore:'These are my eyes! I see the whole world with them!',     quiz:'Can you find my eyes?' },
  { id:'nose',  label:'Nose',  explore:'This is my nose!',                                        quiz:'Can you touch my nose?' },
  { id:'mouth', label:'Mouth', explore:'This is my mouth! I use it to smile and talk!',           quiz:'Can you find my mouth?' },
  { id:'tummy', label:'Tummy', explore:'This is my tummy! My robot heart lives right here!',      quiz:'Can you find my tummy?' },
  { id:'hands', label:'Hands', explore:'These are my hands! I love to wave hello!',               quiz:'Can you find my hands?' },
  { id:'feet',  label:'Feet',  explore:'These are my feet! I dance and walk with them!',          quiz:'Can you find my feet?' },
];

// ─── State ────────────────────────────────────────────────────────────────────
let mode         = 'explore';
let busy         = false;
let quizQueue    = [];
let currentPart  = null;
let quizScore    = 0;
let audioCtx     = null;
let voices       = [];

// ─── Web Audio ────────────────────────────────────────────────────────────────
function getCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function tone(freq, dur, type = 'sine', vol = 0.22) {
  try {
    const ctx  = getCtx();
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.start(); osc.stop(ctx.currentTime + dur + 0.02);
  } catch (_) {}
}

const sfx = {
  touch()   { tone(523, 0.18); },
  success() { [523,659,784,1047].forEach((f,i) => setTimeout(() => tone(f,0.18), i*110)); },
  wrong()   { tone(330,0.12); setTimeout(() => tone(275,0.22), 150); },
  cheer()   { [523,587,659,784,880,988,1047].forEach((f,i) => setTimeout(() => tone(f,0.2,'sine',0.18), i*85)); },
};

// ─── Web Speech ───────────────────────────────────────────────────────────────
const syn = window.speechSynthesis;
function loadVoices() { voices = syn.getVoices(); }
syn.onvoiceschanged = loadVoices;
setTimeout(loadVoices, 300);

function speak(text) {
  return new Promise(resolve => {
    if (!syn) { resolve(); return; }
    syn.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.88; u.pitch = 1.18; u.volume = 1;
    const pick = voices.find(v => v.lang.startsWith('en') && /samantha|hazel|kate|zira|female/i.test(v.name))
              || voices.find(v => v.lang.startsWith('en'))
              || voices[0];
    if (pick) u.voice = pick;
    u.onend = resolve; u.onerror = resolve;
    setTimeout(resolve, 9000);
    syn.speak(u);
  });
}

// ─── Screens ──────────────────────────────────────────────────────────────────
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

// ─── Label bubble ─────────────────────────────────────────────────────────────
let bubbleTimer;
function showBubble(text) {
  clearTimeout(bubbleTimer);
  const b = document.getElementById('label-bubble');
  document.getElementById('bubble-text').textContent = text;
  b.classList.remove('hidden','pop');
  void b.offsetWidth;
  b.classList.add('pop');
  bubbleTimer = setTimeout(() => b.classList.add('hidden'), 3400);
}

// ─── Particles ────────────────────────────────────────────────────────────────
const COLORS = ['#FF6B6B','#F7DC6F','#4ECDC4','#A29BFE','#FD79A8','#00CEC9','#55EFC4'];

function burst(groupEl) {
  if (!groupEl) return;
  const r  = groupEl.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top  + r.height / 2;
  const container = document.getElementById('particles');
  for (let i = 0; i < 16; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const angle = (i / 16) * 2 * Math.PI;
    const dist  = 52 + Math.random() * 62;
    p.style.cssText = `left:${cx}px;top:${cy}px;background:${COLORS[i % COLORS.length]};`;
    p.style.setProperty('--tx', `${Math.cos(angle)*dist}px`);
    p.style.setProperty('--ty', `${Math.sin(angle)*dist}px`);
    container.appendChild(p);
    setTimeout(() => p.remove(), 780);
  }
}

function confetti() {
  const container = document.getElementById('particles');
  for (let i = 0; i < 40; i++) {
    setTimeout(() => {
      const p = document.createElement('div');
      p.className = 'confetti';
      const w = 8 + Math.random() * 9;
      p.style.cssText = `
        left:${Math.random()*100}vw;
        background:${COLORS[Math.floor(Math.random()*COLORS.length)]};
        width:${w}px; height:${w}px;
        border-radius:${Math.random()>.5?'50%':'3px'};
        animation-duration:${1.1+Math.random()*1.3}s;
        animation-delay:${Math.random()*0.5}s;
      `;
      container.appendChild(p);
      setTimeout(() => p.remove(), 3200);
    }, i * 45);
  }
}

// ─── SVG element animations ───────────────────────────────────────────────────
function popEl(el) {
  if (!el) return;
  el.classList.remove('part-pop'); void el.offsetWidth;
  el.classList.add('part-pop');
  setTimeout(() => el.classList.remove('part-pop'), 500);
}

function shakeEl(el) {
  if (!el) return;
  el.classList.remove('part-shake'); void el.offsetWidth;
  el.classList.add('part-shake');
  setTimeout(() => el.classList.remove('part-shake'), 500);
}

// ─── Eye blink ────────────────────────────────────────────────────────────────
function blink() {
  ['g-eye-left','g-eye-right'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('eye-blink');
    setTimeout(() => el.classList.remove('eye-blink'), 260);
  });
}

function scheduleBlink() {
  setTimeout(() => { blink(); scheduleBlink(); }, 3200 + Math.random() * 3000);
}

// ─── Quiz ─────────────────────────────────────────────────────────────────────
function updateStars() {
  document.getElementById('stars').textContent = '⭐'.repeat(quizScore);
}

function nextQuestion() {
  if (quizQueue.length === 0) { endQuiz(); return; }
  currentPart = quizQueue.shift();
  document.getElementById('quiz-question').textContent = currentPart.quiz;
  speak(currentPart.quiz);
}

async function endQuiz() {
  currentPart = null;
  confetti();
  sfx.cheer();
  showBubble('🎉 Amazing! All done!');
  await speak(`Amazing! You found all ${PARTS.length} of my body parts! You are so clever!`);
  stopQuiz();
}

function startQuiz() {
  quizQueue = [...PARTS].sort(() => Math.random() - 0.5);
  quizScore = 0; currentPart = null; busy = false;
  mode = 'quiz';
  document.getElementById('mode-badge').textContent = '⭐ Quiz Time!';
  document.getElementById('quiz-panel').classList.remove('hidden');
  document.getElementById('score-area').classList.remove('hidden');
  updateStars();
  nextQuestion();
}

function stopQuiz() {
  mode = 'explore';
  currentPart = null;
  document.getElementById('mode-badge').textContent = '🔍 Explore';
  document.getElementById('quiz-panel').classList.add('hidden');
  document.getElementById('score-area').classList.add('hidden');
}

// ─── Tap handler ──────────────────────────────────────────────────────────────
function onTap(partId, groupEl) {
  if (mode === 'explore') {
    if (busy) return;
    const part = PARTS.find(p => p.id === partId);
    if (!part) return;
    busy = true;
    sfx.touch();
    showBubble(part.label);
    burst(groupEl);
    popEl(groupEl);
    speak(part.explore).then(() => { busy = false; });

  } else if (mode === 'quiz') {
    if (!currentPart || busy) return;
    if (partId === currentPart.id) {
      busy = true;
      sfx.success();
      burst(groupEl);
      popEl(groupEl);
      quizScore++;
      updateStars();
      showBubble('🎉 ' + currentPart.label + '!');
      speak("Well done! That's right!").then(() => {
        busy = false;
        setTimeout(nextQuestion, 350);
      });
    } else {
      sfx.wrong();
      shakeEl(groupEl);
      speak('Oops! Try again!');
    }
  }
}

// ─── Boot ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {

  // Wire up hotspots
  document.querySelectorAll('.hs').forEach(hs => {
    const partId = hs.dataset.part;
    function handler(e) { e.preventDefault(); e.stopPropagation(); onTap(partId, hs); }
    hs.addEventListener('click', handler);
    hs.addEventListener('touchstart', handler, { passive: false });
  });

  // Explore button
  document.getElementById('btn-explore').addEventListener('click', () => {
    mode = 'explore';
    document.getElementById('mode-badge').textContent = '🔍 Explore';
    showScreen('game');
    speak('Tap any part of my body to find out what it is called!');
  });

  // Quiz button
  document.getElementById('btn-quiz').addEventListener('click', () => {
    showScreen('game');
    setTimeout(startQuiz, 400);
  });

  // Quit
  document.getElementById('btn-quit').addEventListener('click', () => {
    syn.cancel(); stopQuiz(); busy = false;
    showScreen('splash');
    setTimeout(initSplash, 400);
  });

  // Idle animations
  scheduleBlink();

  // Service worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  initSplash();
});

async function initSplash() {
  const btns = document.getElementById('splash-buttons');
  btns.classList.add('hidden');
  await speak('Hi there! I am Pixel! Tap different parts of my body to find out what they are called!');
  btns.classList.remove('hidden');
}
