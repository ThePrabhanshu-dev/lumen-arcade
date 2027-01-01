/* Lumen Arcade · Bharat Games runtime. Built into each generated game bundle. */
(() => {
  'use strict';

  const DATA = window.__DESI_DATA__ || { games: [], content: {} };
  const meta = document.querySelector('meta[name="lumen-desi-game"]');
  const slug = meta ? meta.getAttribute('content') : '';
  const game = DATA.games.find((entry) => entry.slug === slug) || DATA.games[0];
  if (!game) return;

  const content = DATA.content || {};
  const P = game.palette || ['#0c1524', '#ffc857', '#55d6c2'];
  const $ = (selector, root = document) => root.querySelector(selector);
  const app = $('#app');
  const stage = $('#stage');
  const overlay = $('#overlay');
  const statusEl = $('#status');
  const scoreEl = $('#score');
  const timerEl = $('#timer');
  const timerLabelEl = $('#timerLabel');
  const pauseBtn = $('#pauseBtn');
  const muteBtn = $('#muteBtn');
  const helpBtn = $('#helpBtn');
  const levelBtn = $('#levelBtn');
  const textSizeBtn = $('#textSizeBtn');
  const contrastBtn = $('#contrastBtn');
  const restartBtn = $('#restartBtn');

  let engine = null;
  let running = false;
  let paused = false;
  let over = false;
  let score = 0;
  let timeLeft = 0;
  let lastFrame = 0;
  let muted = false;
  let audioContext = null;
  let lastPostedScore = -1;
  let messageTimer = 0;
  const keys = new Set();

  const storageKey = 'lumen:desi:' + game.slug + ':best';
  const prefsKey = 'lumen:desi:prefs';
  const prefs = { text: 1, contrast: false, level: 1 };
  const LEVEL_NAMES = ['Easy', 'Normal', 'Hard'];
  const LEVEL_ENGINES = ['tiger-goats', 'mancala', 'morris'];
  let best = 0;
  try {
    best = Number(window.localStorage.getItem(storageKey) || 0) || 0;
  } catch {
    best = 0;
  }
  try {
    const saved = JSON.parse(window.localStorage.getItem(prefsKey) || '{}');
    if (saved && [1, 2, 3].includes(saved.text)) prefs.text = saved.text;
    prefs.contrast = Boolean(saved && saved.contrast);
    if (saved && [0, 1, 2].includes(saved.level)) prefs.level = saved.level;
  } catch {
    /* ignore */
  }

  function applyPrefs() {
    const root = document.documentElement;
    if (!root) return;
    root.classList.toggle('desi-text-large', prefs.text === 2);
    root.classList.toggle('desi-text-xlarge', prefs.text === 3);
    root.classList.toggle('desi-contrast', prefs.contrast);
    if (textSizeBtn) {
      const pct = prefs.text === 3 ? 130 : prefs.text === 2 ? 115 : 100;
      const label = `Text ${pct}%`;
      textSizeBtn.textContent = label;
      textSizeBtn.setAttribute('aria-label', `${label}. Change text size`);
    }
    if (contrastBtn) {
      const label = prefs.contrast ? 'High contrast on' : 'High contrast';
      contrastBtn.textContent = label;
      contrastBtn.setAttribute('aria-pressed', String(prefs.contrast));
      contrastBtn.setAttribute('aria-label', `${label}. Colourblind-safe colours`);
    }
    if (levelBtn) {
      const showLevel = LEVEL_ENGINES.includes(game.engine);
      levelBtn.hidden = !showLevel;
      const levelName = LEVEL_NAMES[prefs.level] || 'Normal';
      levelBtn.textContent = `Level: ${levelName}`;
      levelBtn.setAttribute('aria-label', `Computer difficulty: ${levelName}. Change difficulty`);
    }
    if (engine && typeof engine.render === 'function') {
      try {
        engine.render();
      } catch {
        /* ignore */
      }
    }
  }

  function savePrefs() {
    try {
      window.localStorage.setItem(prefsKey, JSON.stringify(prefs));
    } catch {
      /* ignore */
    }
    applyPrefs();
  }

  const CONTRAST_PAINT = {
    '#0b1b22': '#000000',
    '#0b1f2e': '#000000',
    '#0c1524': '#000000',
    '#0c1c2e': '#000000',
    '#0f3040': '#000000',
    '#120d1b': '#000000',
    '#128080': '#000000',
    '#152f45': '#000000',
    '#163a33': '#000000',
    '#1a1226': '#000000',
    '#1b1009': '#000000',
    '#231630': '#000000',
    '#29213a': '#000000',
    '#2a1a0d': '#000000',
    '#2a1f4a': '#4fc3ff',
    '#3a1622': '#000000',
    '#3a2414': '#000000',
    '#3a6ea5': '#000000',
    '#3c2414': '#000000',
    '#47203c': '#000000',
    '#55d6c2': '#4fc3ff',
    '#5a3200': '#000000',
    '#6b4226': '#ffb000',
    '#7a4a0b': '#ffffff',
    '#8b1e2d': '#000000',
    '#8b5a1e': '#ffffff',
    '#8b7cc9': '#ffffff',
    '#a8683a': '#ffb000',
    '#b9202f': '#ffb000',
    '#b98a4d': '#ffffff',
    '#c99a5b': '#ffffff',
    '#d9ceff': '#000000',
    '#e45b4e': '#ffb000',
    '#e88b55': '#000000',
    '#f2dfbd': '#000000',
    '#f4c46a': '#000000',
    '#f4d58d': '#ffd400',
    '#f5f0e6': '#ffd400',
    '#f7ead0': '#ffffff',
    '#ffc857': '#ffd400',
    '#ffe7c2': '#000000',
    '#ffe8db': '#ffffff',
    '#fff3df': '#ffffff',
    '#fff6c8': '#ffd400',
    '#fff8ea': '#ffffff',
  };

  const CONTRAST_RGBA = {
    'rgba(0,0,0,0.22)': '#000000',
    'rgba(0,0,0,0.25)': '#000000',
    'rgba(122,82,42,0.4)': '#ffffff',
    'rgba(185,32,47,0.55)': '#ffb000',
    'rgba(228,91,78,0.9)': '#ffb000',
    'rgba(255,200,87,0.08)': '#000000',
    'rgba(255,200,87,0.15)': 'rgba(79,195,255,0.35)',
    'rgba(255,200,87,0.25)': '#ffd400',
    'rgba(255,200,87,0.8)': '#ffd400',
    'rgba(255,200,87,0.95)': '#ffd400',
    'rgba(255,232,190,0.25)': '#ffffff',
    'rgba(255,232,190,0.85)': '#ffffff',
    'rgba(255,238,210,0.07)': '#000000',
    'rgba(255,238,210,0.16)': '#ffffff',
    'rgba(255,238,210,0.4)': '#ffffff',
    'rgba(255,238,210,0.55)': '#ffffff',
    'rgba(255,244,214,0.08)': '#000000',
    'rgba(255,244,214,0.2)': '#ffffff',
    'rgba(255,244,214,0.95)': '#ffffff',
    'rgba(255,248,234,0.75)': '#ffd400',
    'rgba(255,255,255,0.5)': '#ffffff',
    'rgba(60,35,10,0.55)': '#000000',
    'rgba(8,17,31,0.72)': '#000000',
    'rgba(8,17,31,0.6)': '#000000',
    'rgba(8,17,31,0.65)': '#000000',
    'rgba(85,214,194,0.4)': '#4fc3ff',
  };

  function contrastPaint(value) {
    if (!prefs.contrast || typeof value !== 'string') return value;
    const key = value.replace(/\s+/g, '').toLowerCase();
    if (CONTRAST_PAINT[key]) return CONTRAST_PAINT[key];
    if (CONTRAST_RGBA[key]) return CONTRAST_RGBA[key];
    if (key.startsWith('rgba(255,214,127,')) return '#ffffff';
    const rgb = key.match(/^rgba?\((\d+),(\d+),(\d+)/);
    if (rgb) {
      const lum = 0.2126 * Number(rgb[1]) + 0.7152 * Number(rgb[2]) + 0.0722 * Number(rgb[3]);
      return lum > 150 ? '#ffffff' : '#000000';
    }
    return value;
  }

  function getDesiContext(canvas) {
    const raw = canvas.getContext('2d');
    if (!raw) return raw;
    const wrapGradient = (gradient) => {
      if (!gradient || typeof gradient.addColorStop !== 'function') return gradient;
      const addColorStop = gradient.addColorStop.bind(gradient);
      gradient.addColorStop = (offset, color) => addColorStop(offset, contrastPaint(color));
      return gradient;
    };
    return new Proxy(raw, {
      get(target, prop) {
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
          return (...args) => wrapGradient(target[prop](...args));
        }
        const value = Reflect.get(target, prop);
        return typeof value === 'function' ? value.bind(target) : value;
      },
      set(target, prop, value) {
        if (prop === 'fillStyle' || prop === 'strokeStyle') {
          target[prop] = contrastPaint(value);
          return true;
        }
        target[prop] = value;
        return true;
      },
    });
  }

  const num = (name, fallback) => {
    const value = game.params ? game.params[name] : undefined;
    return typeof value === 'number' ? value : fallback;
  };
  const text = (name, fallback) => {
    const value = game.params ? game.params[name] : undefined;
    return typeof value === 'string' ? value : fallback;
  };
  const esc = (value) =>
    String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const randomInt = (low, high) => low + Math.floor(Math.random() * (high - low + 1));
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const shuffle = (list) => {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  const pickMany = (list, count) => shuffle(list).slice(0, count);

  function post(type, payload = {}) {
    if (window.parent === window) return;
    try {
      window.parent.postMessage({ v: 1, type, payload }, '*');
    } catch {
      /* ignore */
    }
  }

  function tone(freq, duration = 0.08, type = 'sine', volume = 0.04) {
    if (muted) return;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      if (!audioContext) audioContext = new Ctor();
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = volume;
      gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);
      osc.connect(gain).connect(audioContext.destination);
      osc.start();
      osc.stop(audioContext.currentTime + duration);
    } catch {
      /* ignore */
    }
  }

  function say(message) {
    if (statusEl) statusEl.textContent = message;
    if (window.clearTimeout) window.clearTimeout(messageTimer);
  }

  function flash(message) {
    say(message);
    tone(220, 0.06, 'sine', 0.025);
  }

  function formatScore(value) {
    return Math.round(value).toLocaleString('en-IN');
  }

  function setScore(value) {
    score = Math.max(0, Math.round(value));
    if (scoreEl) scoreEl.textContent = formatScore(score);
    if (score !== lastPostedScore && score > 0) {
      lastPostedScore = score;
      post('score', { score });
    }
  }

  function setScoreSilent(value) {
    score = Math.max(0, Math.round(value));
    if (scoreEl) scoreEl.textContent = formatScore(score);
  }

  function updateTimer() {
    if (!timerEl) return;
    if (timeLeft > 0) {
      const seconds = Math.ceil(timeLeft);
      timerEl.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    } else {
      timerEl.textContent = '\u221e';
    }
  }

  function describeTime() {
    if (timerLabelEl) timerLabelEl.textContent = 'Time';
  }

  let focusBeforeOverlay = null;

  function overlayCard(kicker, title, body, buttons, bodyIsHtml = false) {
    if (overlay.classList.contains('hidden')) focusBeforeOverlay = document.activeElement;
    overlay.dataset.mode = '';
    overlay.innerHTML = `<div class="overlay-card" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <p class="kicker">${esc(kicker)}</p>
      <h2>${esc(title)}</h2>
      ${bodyIsHtml ? body : `<p class="overlay-text">${esc(body)}</p>`}
      <div class="overlay-actions">${buttons
        .map(
          (button, index) =>
            `<button type="button" class="btn ${button.primary ? 'btn-primary' : 'btn-ghost'}" data-overlay-action="${index}">${esc(button.label)}</button>`,
        )
        .join('')}</div>
    </div>`;
    overlay.classList.remove('hidden');
    overlay.querySelectorAll('[data-overlay-action]').forEach((node) => {
      node.addEventListener('click', () => {
        const index = Number(node.getAttribute('data-overlay-action'));
        const button = buttons[index];
        if (button && button.action) button.action();
      });
    });
    const focusTarget = overlay.querySelector('.btn-primary') || overlay.querySelector('button');
    if (focusTarget && typeof focusTarget.focus === 'function') {
      focusTarget.focus({ preventScroll: true });
    }
  }

  function hideOverlay() {
    const hadFocus = overlay.contains(document.activeElement);
    overlay.dataset.mode = '';
    overlay.classList.add('hidden');
    overlay.innerHTML = '';
    if (hadFocus) {
      const target =
        focusBeforeOverlay &&
        focusBeforeOverlay !== document.body &&
        document.contains(focusBeforeOverlay)
          ? focusBeforeOverlay
          : stage;
      if (target && typeof target.focus === 'function') target.focus({ preventScroll: true });
    }
  }

  let helpReturn = null;

  function showStartOverlay() {
    overlayCard(
      'Bharat Games',
      game.title,
      `${game.subtitle}. ${game.howTo} Keyboard: P pauses, M mutes.`,
      [
        { label: 'Start game', primary: true, action: startRun },
        { label: 'How to play', action: showHelp },
      ],
    );
  }

  function showHelp() {
    const help = game.help || {};
    const fields = [
      ['Goal', help.goal || game.howTo],
      [
        'Controls',
        help.controls ||
          'Tap or click the active area. Use the Pause button to stop the timer and the arrow keys where the game asks for them.',
      ],
      ['Scoring', help.scoring || 'Good moves add points. Your best score is kept on this device.'],
      [
        'Game over',
        help.ending ||
          'The round ends when the timer reaches zero, when your lives run out, or when the game reaches its end.',
      ],
    ];
    const wasRunning = running && !paused && !over;
    if (wasRunning) {
      paused = true;
      if (pauseBtn) pauseBtn.textContent = 'Resume';
      post('pause', {});
    }
    helpReturn = wasRunning ? 'play' : 'start';
    const body = `<div class="help-grid">${fields
      .map(([heading, text]) => `<section><h3>${esc(heading)}</h3><p>${esc(text)}</p></section>`)
      .join('')}</div>`;
    overlayCard(
      'How to play',
      game.title,
      body,
      [{ label: wasRunning ? 'Back to game' : 'Back', primary: true, action: closeHelp }],
      true,
    );
    overlay.dataset.mode = 'help';
  }

  function closeHelp() {
    overlay.dataset.mode = '';
    if (helpReturn === 'play') {
      resumeGame();
    } else if (helpReturn === 'start') {
      showStartOverlay();
    } else {
      hideOverlay();
    }
  }

  function startRun() {
    hideOverlay();
    over = false;
    paused = false;
    running = true;
    timeLeft = game.seconds > 0 ? game.seconds : 0;
    lastPostedScore = -1;
    setScoreSilent(0);
    updateTimer();
    if (pauseBtn) pauseBtn.textContent = 'Pause';
    post('resume', {});
    tone(520, 0.07, 'triangle', 0.035);
    if (engine) {
      engine.reset();
      if (typeof engine.start === 'function') engine.start();
    }
    say(game.howTo.split('. ')[0] + '.');
  }

  function finish(finalScore, message, won = false) {
    if (over) return;
    over = true;
    running = false;
    paused = false;
    if (engine && typeof engine.stop === 'function') engine.stop();
    const rounded = Math.max(0, Math.round(finalScore));
    setScore(rounded);
    const isBest = rounded > best;
    if (isBest) {
      best = rounded;
      try {
        window.localStorage.setItem(storageKey, String(best));
      } catch {
        /* ignore */
      }
    }
    post('gameOver', { score: rounded });
    tone(won ? 740 : 180, 0.2, won ? 'triangle' : 'sawtooth', 0.04);
    overlayCard(
      won ? 'Round complete' : 'Game over',
      won ? (isBest ? 'New personal best!' : 'Well played!') : message || 'Try once more.',
      `${message ? message + ' ' : ''}Score ${formatScore(rounded)}. Your best is ${formatScore(best)}.`,
      [{ label: 'Play again', primary: true, action: startRun }],
    );
  }

  function pauseGame() {
    if (!running || over || paused) return;
    paused = true;
    if (pauseBtn) pauseBtn.textContent = 'Resume';
    post('pause', {});
    overlayCard('Paused', 'Take a breath.', 'The timer and the game are frozen.', [
      {
        label: 'Resume',
        primary: true,
        action: () => {
          paused = false;
          hideOverlay();
          if (pauseBtn) pauseBtn.textContent = 'Pause';
          post('resume', {});
          tone(440, 0.06, 'sine', 0.03);
        },
      },
    ]);
  }

  function resumeGame() {
    if (!paused) return;
    paused = false;
    hideOverlay();
    if (pauseBtn) pauseBtn.textContent = 'Pause';
    post('resume', {});
  }

  pauseBtn.addEventListener('click', () => {
    if (over) {
      startRun();
      return;
    }
    if (paused) resumeGame();
    else pauseGame();
  });
  restartBtn.addEventListener('click', startRun);
  if (helpBtn) helpBtn.addEventListener('click', showHelp);
  function toggleMute() {
    muted = !muted;
    muteBtn.textContent = muted ? 'Sound off' : 'Sound on';
    muteBtn.setAttribute('aria-pressed', String(muted));
    if (!muted) tone(520, 0.05, 'sine', 0.03);
  }
  muteBtn.addEventListener('click', toggleMute);
  if (textSizeBtn) {
    textSizeBtn.addEventListener('click', () => {
      prefs.text = prefs.text >= 3 ? 1 : prefs.text + 1;
      savePrefs();
    });
  }
  if (contrastBtn) {
    contrastBtn.addEventListener('click', () => {
      prefs.contrast = !prefs.contrast;
      savePrefs();
    });
  }
  if (levelBtn) {
    levelBtn.addEventListener('click', () => {
      prefs.level = (prefs.level + 1) % LEVEL_NAMES.length;
      savePrefs();
      say(`Computer difficulty set to ${LEVEL_NAMES[prefs.level]}.`);
    });
  }
  document.addEventListener('keydown', (event) => {
    keys.add(event.code);
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) {
      if (running && !paused && !over) event.preventDefault();
    }
    if (event.repeat) return;
    if (!overlay.classList.contains('hidden')) {
      if (event.key === 'Escape' && overlay.dataset.mode === 'help') {
        closeHelp();
        return;
      }
      if (event.key === 'Escape' && paused) {
        resumeGame();
        return;
      }
      if (event.key === 'Tab') {
        const focusable = Array.from(overlay.querySelectorAll('button:not(:disabled)'));
        if (focusable.length > 0) {
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
      }
    }
    if (event.code === 'KeyM') {
      toggleMute();
      return;
    }
    if (event.code === 'KeyP' && running && !over) {
      if (paused) resumeGame();
      else pauseGame();
      return;
    }
    if (running && !paused && !over && engine && typeof engine.onKey === 'function') {
      engine.onKey(event);
    }
  });
  document.addEventListener('keyup', (event) => keys.delete(event.code));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseGame();
  });
  window.addEventListener('blur', () => pauseGame());

  function hashString(value) {
    let hash = 2166136261;
    for (let i = 0; i < value.length; i += 1) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function seeded(seed) {
    let state = seed >>> 0 || 1;
    return () => {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return (state >>> 0) / 4294967296;
    };
  }

  function createEngine() {
    switch (game.engine) {
      case 'tiger-goats':
        return createTigerGoats();
      case 'mancala':
        return createMancala();
      case 'snakes':
        return createSnakes();
      case 'morris':
        return createMorris();
      case 'race':
        return createRace();
      case 'flick':
        return createFlick();
      case 'street':
        return createStreet();
      case 'word':
        return createWord();
      case 'quiz':
        return createQuiz();
      case 'festival':
        return createFestival();
      case 'memory':
        return createMemory();
      case 'numbers':
        return createNumbers();
      default:
        return null;
    }
  }

  function createTigerGoats() {
    const N = 5;
    const tigerCount = num('tigers', 3);
    const goatCount = num('goats', 15);
    const need = num('need', 5);
    const tigerStart = tigerCount === 4 ? [0, 4, 20, 24] : [0, 2, 4];
    const adj = Array.from({ length: 25 }, () => new Set());
    const edges = [];
    const rc = (i) => [Math.floor(i / N), i % N];
    const at = (r, c) => r * N + c;
    const link = (a, b) => {
      if (adj[a].has(b)) return;
      adj[a].add(b);
      adj[b].add(a);
      edges.push([a, b]);
    };
    for (let r = 0; r < N; r += 1) {
      for (let c = 0; c < N; c += 1) {
        const i = at(r, c);
        if (c < N - 1) link(i, at(r, c + 1));
        if (r < N - 1) link(i, at(r + 1, c));
        if (r < N - 1 && c < N - 1) link(i, at(r + 1, c + 1));
        if (r < N - 1 && c > 0) link(i, at(r + 1, c - 1));
      }
    }
    let state;
    const pos = (i) => `row ${rc(i)[0] + 1}, column ${rc(i)[1] + 1}`;

    const reset = () => {
      state = {
        tigers: new Set(tigerStart),
        goats: new Set(),
        placeLeft: goatCount,
        captured: 0,
        turn: 'goat',
        selected: null,
        aiTimer: 0,
        last: '',
      };
      render();
    };

    const capturesFor = () => {
      const options = [];
      for (const tiger of state.tigers) {
        for (const mid of adj[tiger]) {
          if (!state.goats.has(mid)) continue;
          const [tr, tc] = rc(tiger);
          const [mr, mc] = rc(mid);
          const lr = mr + (mr - tr);
          const lc = mc + (mc - tc);
          if (lr < 0 || lr >= N || lc < 0 || lc >= N) continue;
          const land = at(lr, lc);
          if (state.goats.has(land) || state.tigers.has(land)) continue;
          if (!adj[mid].has(land)) continue;
          options.push({ tiger, mid, land });
        }
      }
      return options;
    };

    const tigerMoves = () => {
      const moves = [];
      for (const tiger of state.tigers) {
        for (const target of adj[tiger]) {
          if (!state.goats.has(target) && !state.tigers.has(target)) moves.push({ tiger, target });
        }
      }
      return moves;
    };

    const winScore = () => 500 + Math.max(0, goatCount - state.captured) * 20;

    const afterGoat = () => {
      if (state.captured >= need) {
        finish(
          Math.max(0, goatCount - state.captured) * 10,
          'The tigers caught ' + need + ' goats.',
          false,
        );
        return;
      }
      if (capturesFor().length === 0 && tigerMoves().length === 0) {
        finish(winScore(), 'Every tiger is trapped. Your goats win!', true);
        return;
      }
      state.turn = 'tiger';
      state.aiTimer = 0.45;
      state.selected = null;
      render();
    };

    const runAI = () => {
      const caps = capturesFor();
      const aiLevel = prefs.level;
      if (caps.length > 0) {
        let move = pick(caps);
        if (aiLevel === 0) {
          const quiet = tigerMoves();
          if (quiet.length > 0 && Math.random() >= 0.5) {
            move = pick(quiet);
            state.tigers.delete(move.tiger);
            state.tigers.add(move.target);
            state.last = `Tiger moved to ${pos(move.target)}.`;
            state.turn = 'goat';
            state.aiTimer = 0;
            render();
            return;
          }
          move = pick(caps);
        } else if (aiLevel === 2 && caps.length > 1) {
          let bestValue = -Infinity;
          for (const option of caps) {
            const nextGoats = new Set(state.goats);
            nextGoats.delete(option.mid);
            const nextTigers = new Set(state.tigers);
            nextTigers.delete(option.tiger);
            nextTigers.add(option.land);
            let followUps = 0;
            for (const tiger of nextTigers) {
              for (const mid of adj[tiger]) {
                if (!nextGoats.has(mid)) continue;
                const [tr, tc] = rc(tiger);
                const [mr, mc] = rc(mid);
                const lr = mr + (mr - tr);
                const lc = mc + (mc - tc);
                if (lr < 0 || lr >= N || lc < 0 || lc >= N) continue;
                const land = at(lr, lc);
                if (nextGoats.has(land) || nextTigers.has(land)) continue;
                if (adj[mid].has(land)) followUps += 1;
              }
            }
            const trapped = [...nextTigers].filter((tiger) =>
              adj[tiger].every((n) => nextGoats.has(n) || nextTigers.has(n)),
            ).length;
            const value = followUps * 3 - trapped * 4 + Math.random() * 0.2;
            if (value > bestValue) {
              bestValue = value;
              move = option;
            }
          }
        }
        state.goats.delete(move.mid);
        state.tigers.delete(move.tiger);
        state.tigers.add(move.land);
        state.captured += 1;
        state.last = `Tiger jumped to ${pos(move.land)} and caught a goat.`;
        setScore((goatCount - state.captured) * 20);
        tone(140, 0.1, 'sawtooth', 0.03);
        if (state.captured >= need) {
          finish(
            Math.max(0, goatCount - state.captured) * 10,
            'The tigers caught ' + need + ' goats.',
            false,
          );
          return;
        }
      } else {
        const moves = tigerMoves();
        if (moves.length === 0) {
          finish(winScore(), 'Every tiger is trapped. Your goats win!', true);
          return;
        }
        let bestMove = moves[0];
        if (aiLevel === 0) {
          bestMove = pick(moves);
        } else {
          let bestValue = -1;
          for (const move of moves) {
            let value = Math.random();
            for (const neighbor of adj[move.target]) if (state.goats.has(neighbor)) value += 2;
            if (adj[move.target].has(state.selected == null ? -1 : state.selected)) value += 0.1;
            if (aiLevel === 2) {
              const escape = adj[move.target].filter(
                (n) => !state.goats.has(n) && (!state.tigers.has(n) || n === move.tiger),
              ).length;
              value += escape * 0.7;
            }
            if (value > bestValue) {
              bestValue = value;
              bestMove = move;
            }
          }
        }
        state.tigers.delete(bestMove.tiger);
        state.tigers.add(bestMove.target);
        state.last = `Tiger moved to ${pos(bestMove.target)}.`;
      }
      state.turn = 'goat';
      state.aiTimer = 0;
      if (state.placeLeft === 0 && capturesFor().length === 0 && tigerMoves().length === 0) {
        finish(winScore(), 'Every tiger is trapped. Your goats win!', true);
        return;
      }
      render();
    };

    const clickPoint = (i) => {
      if (state.turn !== 'goat') return;
      if (state.placeLeft > 0) {
        if (state.goats.has(i) || state.tigers.has(i)) {
          flash('That point is occupied. Choose an empty point.');
          return;
        }
        state.goats.add(i);
        state.placeLeft -= 1;
        state.last = `Goat placed at ${pos(i)}.`;
        setScore((goatCount - state.captured) * 20);
        tone(420, 0.05, 'triangle', 0.025);
        afterGoat();
        return;
      }
      if (state.goats.has(i)) {
        state.selected = state.selected === i ? null : i;
        state.last =
          state.selected == null ? 'Goat selection cleared.' : `Selected goat at ${pos(i)}.`;
        render();
        return;
      }
      if (
        state.selected != null &&
        !state.goats.has(i) &&
        !state.tigers.has(i) &&
        adj[state.selected].has(i)
      ) {
        state.goats.delete(state.selected);
        state.goats.add(i);
        state.last = `Goat moved to ${pos(i)}.`;
        state.selected = null;
        tone(480, 0.05, 'triangle', 0.025);
        afterGoat();
        return;
      }
      flash('Tap one of your goats, then a neighbouring empty point.');
    };

    const render = () => {
      const hint =
        state.turn === 'tiger'
          ? 'Tiger is thinking…'
          : state.placeLeft > 0
            ? `Place a goat on an empty point. ${state.placeLeft} goats left to place.`
            : state.selected != null
              ? 'Now tap a neighbouring empty point.'
              : 'Tap one of your goats, then a neighbouring empty point.';
      const lines = edges
        .map(([a, b]) => {
          const [ar, ac] = rc(a);
          const [br, bc] = rc(b);
          return `<line x1="${10 + ac * 20}" y1="${10 + ar * 20}" x2="${10 + bc * 20}" y2="${10 + br * 20}" />`;
        })
        .join('');
      const points = [];
      for (let i = 0; i < 25; i += 1) {
        const tiger = state.tigers.has(i);
        const goat = state.goats.has(i);
        const selected = state.selected === i;
        const cls = `tg-point${tiger ? ' is-tiger' : ''}${goat ? ' is-goat' : ''}${selected ? ' is-selected' : ''}`;
        const label = `${pos(i)}: ${tiger ? 'tiger' : goat ? 'goat' : 'empty'}`;
        points.push(
          `<button type="button" class="${cls}" data-point="${i}" aria-label="${label}" aria-pressed="${selected}"><span aria-hidden="true">${tiger ? 'T' : goat ? 'G' : ''}</span></button>`,
        );
      }
      stage.innerHTML = `<div class="tg-layout">
        <div class="tg-board" role="group" aria-label="Tiger and goat board">
          <svg viewBox="0 0 100 100" aria-hidden="true" preserveAspectRatio="none"><g>${lines}</g></svg>
          <div class="tg-grid">${points.join('')}</div>
        </div>
        <div class="side-panel">
          <p class="hint">${esc(hint)}</p>
          <p class="mini">Tigers caught: <strong>${state.captured} of ${need}</strong></p>
          <p class="mini">Goats on board: <strong>${state.goats.size}</strong></p>
          <p class="mini">${esc(state.last)}</p>
        </div>
      </div>`;
      stage.querySelectorAll('[data-point]').forEach((node) => {
        node.addEventListener('click', () => clickPoint(Number(node.getAttribute('data-point'))));
      });
    };

    return {
      reset,
      render,
      tick(dt) {
        if (state.turn !== 'tiger') return;
        state.aiTimer -= dt;
        if (state.aiTimer <= 0) runAI();
      },
    };
  }

  function createMancala() {
    const pits = num('pits', 7);
    const seeds = num('seeds', 4);
    const total = pits * 2;
    const opposite = (i) => total - 1 - i;
    let state;

    const sumPlayer = (board) => board.slice(0, pits).reduce((a, b) => a + b, 0);
    const sumAI = (board) => board.slice(pits).reduce((a, b) => a + b, 0);
    const playerScore = () => sumPlayer(state.board) + state.capturedPlayer * 2;
    const aiScore = () => sumAI(state.board) + state.capturedAI * 2;

    const applyMove = (board, start) => {
      const stones = board[start];
      if (!stones) return null;
      const next = board.slice();
      next[start] = 0;
      let last = start;
      let cursor = start;
      for (let n = 0; n < stones; n += 1) {
        cursor = (cursor + 1) % total;
        next[cursor] += 1;
        last = cursor;
      }
      let captured = 0;
      let owner = null;
      const inPlayerRow = last < pits;
      const moverIsPlayer = start < pits;
      if (inPlayerRow === moverIsPlayer && next[last] === 1) {
        const other = opposite(last);
        if (next[other] > 0) {
          captured = next[other];
          next[other] = 0;
          owner = moverIsPlayer ? 'player' : 'ai';
        }
      }
      return { board: next, last, captured, owner };
    };

    const movesFor = (player) => {
      const moves = [];
      for (let i = 0; i < pits; i += 1) {
        const index = player ? i : pits + i;
        if (state.board[index] > 0) moves.push(index);
      }
      return moves;
    };

    const updateScore = () => setScore(playerScore());

    const checkEnd = () => {
      if (movesFor(true).length === 0) {
        finish(playerScore(), 'Your row is empty. The computer wins this round.', false);
        return true;
      }
      if (movesFor(false).length === 0) {
        finish(playerScore() + 200, 'The computer has no move left. You win!', true);
        return true;
      }
      return false;
    };

    const aiTurn = () => {
      const moves = movesFor(false);
      if (moves.length === 0) {
        checkEnd();
        return;
      }
      let bestMove = moves[0];
      if (prefs.level === 0) {
        bestMove = pick(moves);
      } else {
        let bestValue = -Infinity;
        for (const index of moves) {
          const result = applyMove(state.board, index);
          if (!result) continue;
          let value = sumAI(result.board) + sumPlayer(result.board) * -0.15;
          if (result.owner === 'ai') value += result.captured * 2;
          if (result.owner === 'player') value -= result.captured * 2;
          if (prefs.level === 2) {
            let bestReply = 0;
            for (let i = 0; i < pits; i += 1) {
              if (result.board[i] <= 0) continue;
              const reply = applyMove(result.board, i);
              if (!reply) continue;
              const replyValue =
                (reply.owner === 'player' ? reply.captured * 2 : 0) + sumPlayer(reply.board) * 0.1;
              if (replyValue > bestReply) bestReply = replyValue;
            }
            value -= bestReply * 1.6;
          }
          value += Math.random() * 0.05;
          if (value > bestValue) {
            bestValue = value;
            bestMove = index;
          }
        }
      }
      const result = applyMove(state.board, bestMove);
      if (!result) return;
      state.board = result.board;
      if (result.owner === 'ai') {
        state.capturedAI += result.captured;
        state.last = `Computer captured ${result.captured} stone${result.captured === 1 ? '' : 's'}.`;
        tone(150, 0.08, 'sawtooth', 0.025);
      } else {
        state.last = 'Computer sowed its stones.';
      }
      state.turn = 'player';
      updateScore();
      if (!checkEnd()) render();
    };

    const reset = () => {
      state = {
        board: Array(total).fill(seeds),
        turn: 'player',
        capturedPlayer: 0,
        capturedAI: 0,
        aiTimer: 0,
        last: 'Tap a pit in your bottom row.',
      };
      render();
    };

    const playerMove = (index) => {
      if (state.turn !== 'player' || index >= pits || state.board[index] <= 0) return;
      const result = applyMove(state.board, index);
      if (!result) return;
      state.board = result.board;
      if (result.owner === 'player') {
        state.capturedPlayer += result.captured;
        state.last = `You captured ${result.captured} stone${result.captured === 1 ? '' : 's'}!`;
        tone(620, 0.1, 'triangle', 0.035);
      } else {
        state.last = `You sowed pit ${index + 1}.`;
        tone(420, 0.05, 'triangle', 0.025);
      }
      state.turn = 'ai';
      state.aiTimer = 0.55;
      updateScore();
      if (!checkEnd()) render();
    };

    const render = () => {
      const top = [];
      for (let i = total - 1; i >= pits; i -= 1) {
        top.push(
          `<div class="pit pit-ai"><span class="stones" aria-hidden="true">${'●'.repeat(Math.min(state.board[i], 8))}</span><strong>${state.board[i]}</strong></div>`,
        );
      }
      const bottom = [];
      for (let i = 0; i < pits; i += 1) {
        const disabled = state.turn !== 'player' || state.board[i] === 0;
        bottom.push(
          `<button type="button" class="pit pit-player" data-pit="${i}" aria-label="Your pit ${i + 1}, ${state.board[i]} stones" ${disabled ? 'disabled' : ''}><span class="stones" aria-hidden="true">${'●'.repeat(Math.min(state.board[i], 8))}</span><strong>${state.board[i]}</strong></button>`,
        );
      }
      stage.innerHTML = `<div class="mancala-wrap">
        <div class="mancala-row mancala-row-top" style="grid-template-columns:repeat(${pits},minmax(0,1fr))">${top.join('')}</div>
        <div class="mancala-row mancala-row-bottom" style="grid-template-columns:repeat(${pits},minmax(0,1fr))">${bottom.join('')}</div>
        <p class="hint">${state.turn === 'ai' ? 'Computer is sowing…' : 'Tap one of your pits in the bottom row.'}</p>
        <p class="mini">You ${playerScore()} · Computer ${aiScore()} · Captured by you: ${state.capturedPlayer}</p>
        <p class="mini">${esc(state.last)}</p>
      </div>`;
      stage.querySelectorAll('[data-pit]').forEach((node) => {
        node.addEventListener('click', () => playerMove(Number(node.getAttribute('data-pit'))));
      });
    };

    return {
      reset,
      render,
      tick(dt) {
        if (state.turn !== 'ai') return;
        state.aiTimer -= dt;
        if (state.aiTimer <= 0) aiTurn();
      },
      onTimeUp() {
        const win = playerScore() >= aiScore();
        finish(
          playerScore() + (win ? 150 : 0),
          win ? 'Time is up, but you finished ahead!' : 'Time is up. The computer finished ahead.',
          win,
        );
      },
    };
  }

  function createSnakes() {
    const size = num('size', 8);
    const goal = size * size - 1;
    const rng = seeded(hashString(game.slug));
    const ladders = new Map();
    const snakes = new Map();
    const used = new Set([0, goal, goal - 1]);
    let guard = 0;
    while (ladders.size < 4 && guard < 600) {
      guard += 1;
      const start = 2 + Math.floor(rng() * Math.max(1, goal - 8));
      const end = start + 3 + Math.floor(rng() * 5);
      if (end >= goal || used.has(start) || used.has(end)) continue;
      used.add(start);
      used.add(end);
      ladders.set(start, end);
    }
    guard = 0;
    while (snakes.size < 5 && guard < 800) {
      guard += 1;
      const start = 7 + Math.floor(rng() * Math.max(1, goal - 10));
      const end = start - (3 + Math.floor(rng() * 5));
      if (start >= goal - 1 || end < 1 || used.has(start) || used.has(end)) continue;
      used.add(start);
      used.add(end);
      snakes.set(start, end);
    }
    let state;

    const slide = (position) => {
      if (ladders.has(position)) return { position: ladders.get(position), kind: 'ladder' };
      if (snakes.has(position)) return { position: snakes.get(position), kind: 'snake' };
      return { position, kind: null };
    };

    const updateScore = () => setScore(state.player * 10 + (state.player === goal ? 500 : 0));

    const reset = () => {
      state = {
        player: 0,
        ai: 0,
        turn: 'player',
        die: 0,
        aiTimer: 0,
        last: 'Press Roll to start.',
      };
      render();
    };

    const moveToken = (who, roll) => {
      const current = state[who];
      const target = current + roll <= goal ? current + roll : current;
      const slid = slide(target);
      state[who] = slid.position;
      state.die = roll;
      const whoLabel = who === 'player' ? 'You' : 'Computer';
      if (slid.kind === 'ladder')
        state.last = `${whoLabel} rolled ${roll} and climbed a ladder to ${slid.position}.`;
      else if (slid.kind === 'snake')
        state.last = `${whoLabel} rolled ${roll} and slid down a snake to ${slid.position}.`;
      else state.last = `${whoLabel} rolled ${roll} and moved to ${target}.`;
      updateScore();
      tone(slid.kind === 'snake' ? 150 : 520, 0.08, 'triangle', 0.03);
      if (state[who] === goal) {
        if (who === 'player')
          finish(state.player * 10 + 500, 'You reached the final square first!', true);
        else finish(state.player * 10, 'The computer reached the final square first.', false);
        return true;
      }
      return false;
    };

    const rollPlayer = () => {
      if (state.turn !== 'player') return;
      const roll = randomInt(1, 6);
      if (moveToken('player', roll)) return;
      state.turn = 'ai';
      state.aiTimer = 0.7;
      render();
    };

    const render = () => {
      const cells = [];
      for (let i = 0; i <= goal; i += 1) {
        const ladder = ladders.has(i);
        const snake = snakes.has(i);
        const here = [];
        if (state.player === i) here.push('<span class="token token-you">You</span>');
        if (state.ai === i) here.push('<span class="token token-ai">CPU</span>');
        cells.push(
          `<div class="sq${i % 2 === 0 ? ' alt' : ''}${i === goal ? ' goal' : ''}"><span class="sq-num">${i === goal ? 'Goal' : i}</span>${ladder ? '<span class="sq-mark ladder" aria-label="Ladder starts here">↑</span>' : ''}${snake ? '<span class="sq-mark snake" aria-label="Snake starts here">↓</span>' : ''}<span class="sq-tokens">${here.join('')}</span></div>`,
        );
      }
      stage.innerHTML = `<div class="race-wrap">
        <div class="sq-board" style="grid-template-columns:repeat(${size},minmax(0,1fr))" role="group" aria-label="Snakes and ladders board">${cells.join('')}</div>
        <div class="race-controls">
          <button type="button" id="rollBtn" class="btn btn-primary" ${state.turn !== 'player' ? 'disabled' : ''}>Roll die</button>
          <span class="die" aria-hidden="true">${state.die || '–'}</span>
        </div>
        <p class="hint">${state.turn === 'ai' ? 'Computer is rolling…' : 'Press Roll or Space to roll the die.'}</p>
        <p class="mini">${esc(state.last)} · Ladders ↑ · Snakes ↓</p>
      </div>`;
      const button = $('#rollBtn');
      if (button) button.addEventListener('click', rollPlayer);
    };

    return {
      reset,
      render,
      tick(dt) {
        if (state.turn !== 'ai') return;
        state.aiTimer -= dt;
        if (state.aiTimer <= 0) {
          const roll = randomInt(1, 6);
          if (moveToken('ai', roll)) return;
          state.turn = 'player';
          render();
        }
      },
      onKey(event) {
        if (event.code === 'Space' || event.code === 'Enter') rollPlayer();
      },
    };
  }

  function createRace() {
    const track = num('track', 30);
    let state;

    const updateScore = () => setScore(state.player * 8 + (state.player === track ? 500 : 0));

    const reset = () => {
      state = {
        player: 0,
        ai: 0,
        turn: 'player',
        die: 0,
        aiTimer: 0,
        last: 'Press Roll to begin the race.',
      };
      render();
    };

    const moveToken = (who, roll) => {
      const current = state[who];
      const target = current + roll <= track ? current + roll : current;
      state.die = roll;
      state[who] = target;
      const whoLabel = who === 'player' ? 'You' : 'Computer';
      let msg = `${whoLabel} rolled ${roll} and moved to ${target}.`;
      if (target < track) {
        if (who === 'player' && state.ai === target) {
          state.ai = Math.max(0, state.ai - 4);
          msg = `You landed on the computer and sent it back to ${state.ai}!`;
          tone(660, 0.1, 'triangle', 0.035);
        } else if (who === 'ai' && state.player === target) {
          state.player = Math.max(0, state.player - 4);
          msg = `The computer landed on you and sent you back to ${state.player}.`;
          tone(150, 0.1, 'sawtooth', 0.03);
        } else {
          tone(420, 0.05, 'triangle', 0.025);
        }
      }
      state.last = msg;
      updateScore();
      if (state[who] === track) {
        if (who === 'player') finish(state.player * 8 + 500, 'You reached home first!', true);
        else finish(state.player * 8, 'The computer reached home first.', false);
        return true;
      }
      return false;
    };

    const rollPlayer = () => {
      if (state.turn !== 'player') return;
      if (moveToken('player', randomInt(1, 6))) return;
      state.turn = 'ai';
      state.aiTimer = 0.7;
      render();
    };

    const render = () => {
      const cells = [];
      for (let i = 0; i <= track; i += 1) {
        const here = [];
        if (state.player === i) here.push('<span class="token token-you">You</span>');
        if (state.ai === i) here.push('<span class="token token-ai">CPU</span>');
        cells.push(
          `<div class="track-sq${i === track ? ' goal' : ''}"><span class="sq-num">${i === track ? 'Home' : i}</span><span class="sq-tokens">${here.join('')}</span></div>`,
        );
      }
      stage.innerHTML = `<div class="race-wrap">
        <div class="cross-emblem" aria-hidden="true"><span></span><span></span><span></span><span></span><b>✦</b></div>
        <div class="track-strip">${cells.join('')}</div>
        <div class="race-controls">
          <button type="button" id="rollBtn" class="btn btn-primary" ${state.turn !== 'player' ? 'disabled' : ''}>Roll die</button>
          <span class="die" aria-hidden="true">${state.die || '–'}</span>
        </div>
        <p class="hint">${state.turn === 'ai' ? 'Computer is rolling…' : 'Press Roll or Space to roll the die.'}</p>
        <p class="mini">${esc(state.last)}</p>
      </div>`;
      const button = $('#rollBtn');
      if (button) button.addEventListener('click', rollPlayer);
    };

    return {
      reset,
      render,
      tick(dt) {
        if (state.turn !== 'ai') return;
        state.aiTimer -= dt;
        if (state.aiTimer <= 0) {
          if (moveToken('ai', randomInt(1, 6))) return;
          state.turn = 'player';
          render();
        }
      },
      onKey(event) {
        if (event.code === 'Space' || event.code === 'Enter') rollPlayer();
      },
    };
  }

  function createMorris() {
    const piecesEach = num('pieces', 9);
    const coords = [
      [0, 0],
      [3, 0],
      [6, 0],
      [6, 3],
      [6, 6],
      [3, 6],
      [0, 6],
      [0, 3],
      [1, 1],
      [3, 1],
      [5, 1],
      [5, 3],
      [5, 5],
      [3, 5],
      [1, 5],
      [1, 3],
      [2, 2],
      [3, 2],
      [4, 2],
      [4, 3],
      [4, 4],
      [3, 4],
      [2, 4],
      [2, 3],
    ];
    const adj = Array.from({ length: 24 }, () => []);
    const edges = [];
    const link = (a, b) => {
      if (adj[a].includes(b)) return;
      adj[a].push(b);
      adj[b].push(a);
      edges.push([a, b]);
    };
    for (let ring = 0; ring < 3; ring += 1) {
      const start = ring * 8;
      for (let i = 0; i < 8; i += 1) link(start + i, start + ((i + 1) % 8));
    }
    link(1, 9);
    link(9, 17);
    link(3, 11);
    link(11, 19);
    link(5, 13);
    link(13, 21);
    link(7, 15);
    link(15, 23);
    const mills = [];
    for (let ring = 0; ring < 3; ring += 1) {
      const s = ring * 8;
      mills.push(
        [s, s + 1, s + 2],
        [s + 2, s + 3, s + 4],
        [s + 4, s + 5, s + 6],
        [s + 6, s + 7, s],
      );
    }
    mills.push([1, 9, 17], [3, 11, 19], [5, 13, 21], [7, 15, 23]);
    let state;

    const countOf = (who) => state.board.filter((v) => v === who).length;
    const inMill = (board, i, who) =>
      mills.some((line) => line.includes(i) && line.every((p) => board[p] === who));
    const formsMill = (board, i, who) => inMill(board, i, who);

    const legalMoves = (who, fromFlying) => {
      const moves = [];
      for (let i = 0; i < 24; i += 1) {
        if (state.board[i] !== who) continue;
        if (fromFlying) {
          for (let j = 0; j < 24; j += 1) if (state.board[j] === 0) moves.push({ from: i, to: j });
        } else {
          for (const j of adj[i]) if (state.board[j] === 0) moves.push({ from: i, to: j });
        }
      }
      return moves;
    };

    const canRemove = (board, i, who) => {
      if (board[i] !== who) return false;
      if (!inMill(board, i, who)) return true;
      for (let j = 0; j < 24; j += 1) if (board[j] === who && !inMill(board, j, who)) return false;
      return true;
    };

    const scoreNow = () => countOf(1) * 10 + (state.removing ? 0 : 0);

    const placementDone = () => state.toPlaceP === 0 && state.toPlaceAI === 0;

    const checkWinAfterAI = () => {
      if (!placementDone()) return false;
      if (countOf(1) < 3) {
        finish(countOf(1) * 10, 'The computer has taken you down to two pieces.', false);
        return true;
      }
      const pMoves = legalMoves(1, countOf(1) === 3);
      if (pMoves.length === 0) {
        finish(countOf(1) * 10, 'You have no legal move left.', false);
        return true;
      }
      return false;
    };

    const checkWinAfterHuman = () => {
      if (!placementDone()) return false;
      if (countOf(2) < 3) {
        finish(500 + countOf(1) * 20, 'You reduced the computer to two pieces. You win!', true);
        return true;
      }
      const aMoves = legalMoves(2, countOf(2) === 3);
      if (aMoves.length === 0) {
        finish(500 + countOf(1) * 20, 'The computer has no legal move. You win!', true);
        return true;
      }
      if (state.noCapture >= 80) {
        finish(200 + countOf(1) * 10, 'Eighty quiet moves. The game is a draw.', false);
        return true;
      }
      return false;
    };

    const endHumanAction = (captured) => {
      if (captured) state.noCapture = 0;
      else state.noCapture += 1;
      state.removing = false;
      state.selected = null;
      state.turn = 'ai';
      state.aiTimer = 0.5;
      setScore(scoreNow());
      if (!checkWinAfterHuman()) render();
    };

    const aiTurn = () => {
      const aiCount = countOf(2);
      const board = state.board;
      let captured = false;
      if (state.toPlaceAI > 0) {
        let bestPoint = -1;
        if (prefs.level === 0) {
          const empty = [];
          for (let i = 0; i < 24; i += 1) if (board[i] === 0) empty.push(i);
          bestPoint = pick(empty);
        } else {
          let bestValue = -Infinity;
          for (let i = 0; i < 24; i += 1) {
            if (board[i] !== 0) continue;
            board[i] = 2;
            const mill = formsMill(board, i, 2);
            board[i] = 0;
            let value = mill ? 100 : 0;
            for (const n of adj[i]) if (board[n] === 2) value += 2;
            if (i === 12 || i === 3 || i === 5 || i === 19 || i === 21) value += 1;
            if (prefs.level === 2) {
              for (const n of adj[i]) if (board[n] === 1) value += 1.5;
            }
            value += Math.random();
            if (value > bestValue) {
              bestValue = value;
              bestPoint = i;
            }
          }
        }
        board[bestPoint] = 2;
        state.toPlaceAI -= 1;
        if (formsMill(board, bestPoint, 2)) {
          const targets = [];
          for (let i = 0; i < 24; i += 1) if (canRemove(board, i, 1)) targets.push(i);
          if (targets.length > 0) {
            let target = targets[0];
            let targetValue = Infinity;
            for (const i of targets) {
              const value = adj[i].filter((n) => board[n] === 1).length + Math.random();
              if (value < targetValue) {
                targetValue = value;
                target = i;
              }
            }
            board[target] = 0;
            captured = true;
            state.last = 'Computer formed a mill and removed one of your pieces.';
          }
        } else {
          state.last = 'Computer placed a piece.';
        }
      } else {
        const flying = aiCount === 3;
        const moves = legalMoves(2, flying);
        if (moves.length === 0) {
          finish(500 + countOf(1) * 20, 'The computer has no legal move. You win!', true);
          return;
        }
        let bestMove = moves[0];
        if (prefs.level === 0) {
          bestMove = pick(moves);
        } else {
          let bestValue = -Infinity;
          for (const move of moves) {
            board[move.from] = 0;
            board[move.to] = 2;
            const mill = formsMill(board, move.to, 2);
            board[move.to] = 0;
            board[move.from] = 2;
            let value = mill ? 100 : 0;
            for (const n of adj[move.to]) if (board[n] === 2) value += 2;
            for (const n of adj[move.to]) if (board[n] === 1) value += 0.5;
            if (prefs.level === 2) {
              for (const n of adj[move.to]) if (board[n] === 1) value += 1;
              const exits = adj[move.to].filter((n) => board[n] === 0 || n === move.from).length;
              value += exits * 0.4;
            }
            value += Math.random();
            if (value > bestValue) {
              bestValue = value;
              bestMove = move;
            }
          }
        }
        board[bestMove.from] = 0;
        board[bestMove.to] = 2;
        if (formsMill(board, bestMove.to, 2)) {
          const targets = [];
          for (let i = 0; i < 24; i += 1) if (canRemove(board, i, 1)) targets.push(i);
          if (targets.length > 0) {
            let target = targets[Math.floor(Math.random() * targets.length)];
            if (prefs.level === 2) {
              let bestAllies = -1;
              for (const i of targets) {
                const allies = adj[i].filter((n) => board[n] === 1).length;
                if (allies > bestAllies) {
                  bestAllies = allies;
                  target = i;
                }
              }
            }
            board[target] = 0;
            captured = true;
            state.last = 'Computer formed a mill and removed one of your pieces.';
          }
        } else {
          state.last = 'Computer moved a piece.';
        }
      }
      if (captured) state.noCapture = 0;
      else state.noCapture += 1;
      state.turn = 'player';
      state.aiTimer = 0;
      setScore(scoreNow());
      if (checkWinAfterAI()) return;
      render();
    };

    const reset = () => {
      state = {
        board: Array(24).fill(0),
        toPlaceP: piecesEach,
        toPlaceAI: piecesEach,
        turn: 'player',
        selected: null,
        removing: false,
        aiTimer: 0,
        noCapture: 0,
        last: 'Place a piece on any empty point.',
      };
      render();
    };

    const clickPoint = (i) => {
      if (state.turn !== 'player') return;
      const board = state.board;
      if (state.removing) {
        if (canRemove(board, i, 2)) {
          const wasMill = inMill(board, i, 2);
          board[i] = 0;
          state.last = `You removed a computer piece${wasMill ? ' from a mill' : ''}.`;
          tone(640, 0.09, 'triangle', 0.035);
          endHumanAction(true);
        } else {
          flash(
            'Tap a dark piece outside a mill. If every dark piece is in a mill, any dark piece can go.',
          );
        }
        return;
      }
      if (state.toPlaceP > 0) {
        if (board[i] !== 0) {
          flash('That point is occupied.');
          return;
        }
        board[i] = 1;
        state.toPlaceP -= 1;
        state.last = 'You placed a piece.';
        tone(420, 0.05, 'triangle', 0.025);
        if (formsMill(board, i, 1)) {
          state.removing = true;
          state.last = 'Mill! Tap a dark piece to remove it.';
          setScore(scoreNow());
          render();
        } else {
          endHumanAction(false);
        }
        return;
      }
      if (board[i] === 1) {
        state.selected = state.selected === i ? null : i;
        state.last =
          state.selected == null
            ? 'Selection cleared.'
            : 'Selected a piece. Tap a neighbouring empty point.';
        render();
        return;
      }
      if (state.selected != null && board[i] === 0) {
        const flying = countOf(1) === 3;
        const legal = flying || adj[state.selected].includes(i);
        if (!legal) {
          flash('A piece can only move along a line to a neighbouring empty point.');
          return;
        }
        const from = state.selected;
        board[from] = 0;
        board[i] = 1;
        state.selected = null;
        state.last = 'You moved a piece.';
        tone(480, 0.05, 'triangle', 0.025);
        if (formsMill(board, i, 1)) {
          state.removing = true;
          state.last = 'Mill! Tap a dark piece to remove it.';
          setScore(scoreNow());
          render();
        } else {
          endHumanAction(false);
        }
        return;
      }
      flash('Tap one of your light pieces, then a neighbouring empty point.');
    };

    const render = () => {
      const lines = edges
        .map(([a, b]) => {
          const [ax, ay] = coords[a];
          const [bx, by] = coords[b];
          return `<line x1="${12 + ax * 12.67}" y1="${12 + ay * 12.67}" x2="${12 + bx * 12.67}" y2="${12 + by * 12.67}" />`;
        })
        .join('');
      const points = [];
      for (let i = 0; i < 24; i += 1) {
        const value = state.board[i];
        const selected = state.selected === i;
        const cls = `morris-point${value === 1 ? ' p1' : value === 2 ? ' p2' : ''}${selected ? ' selected' : ''}`;
        const label = `Point ${i + 1}: ${value === 1 ? 'your piece' : value === 2 ? 'computer piece' : 'empty'}`;
        points.push(
          `<button type="button" class="${cls}" style="left:${12 + coords[i][0] * 12.67}%;top:${12 + coords[i][1] * 12.67}%" data-mpoint="${i}" aria-label="${label}" aria-pressed="${selected}"></button>`,
        );
      }
      const hint =
        state.turn === 'ai'
          ? 'Computer is thinking…'
          : state.removing
            ? 'Mill! Tap a dark piece to remove it.'
            : state.toPlaceP > 0
              ? `Place a piece on an empty point. ${state.toPlaceP} left to place.`
              : state.selected != null
                ? 'Tap a neighbouring empty point, or tap another piece.'
                : 'Tap one of your pieces, then a neighbouring empty point.';
      stage.innerHTML = `<div class="morris-layout">
        <div class="morris-board" role="group" aria-label="Navakankari board">
          <svg viewBox="0 0 100 100" aria-hidden="true"><g>${lines}</g></svg>
          ${points.join('')}
        </div>
        <div class="side-panel">
          <p class="hint">${esc(hint)}</p>
          <p class="mini">Your pieces: <strong>${countOf(1)}</strong> · Computer: <strong>${countOf(2)}</strong></p>
          <p class="mini">To place: you ${state.toPlaceP}, computer ${state.toPlaceAI}</p>
          <p class="mini">${esc(state.last)}</p>
        </div>
      </div>`;
      stage.querySelectorAll('[data-mpoint]').forEach((node) => {
        node.addEventListener('click', () => clickPoint(Number(node.getAttribute('data-mpoint'))));
      });
    };

    return {
      reset,
      render,
      tick(dt) {
        if (state.turn !== 'ai') return;
        state.aiTimer -= dt;
        if (state.aiTimer <= 0) aiTurn();
      },
    };
  }

  function createFlick() {
    const mode = text('mode', 'carrom');
    const style = text('style', 'ring');
    const W = 640;
    let canvas;
    let ctx;
    let hintEl;

    const pointerPos = (event) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / Math.max(1, rect.width)) * W,
        y: ((event.clientY - rect.top) / Math.max(1, rect.height)) * W,
      };
    };

    const setHint = (value) => {
      if (hintEl) hintEl.textContent = value;
    };

    const drawAim = (origin, aim, color) => {
      if (!aim) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(aim.x, aim.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(aim.x, aim.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    function setupCarrom() {
      const shotsTotal = num('shots', 6);
      const coinCount = num('coins', 9);
      const min = 48;
      const max = W - 48;
      const pockets = [
        { x: 72, y: 72 },
        { x: W - 72, y: 72 },
        { x: 72, y: W - 72 },
        { x: W - 72, y: W - 72 },
      ];
      const pocketRadius = 25;
      let balls = [];
      let striker;
      let shots;
      let moving;
      let pointerDown;
      let aim;
      let message;

      const reset = () => {
        balls = [];
        striker = {
          x: 320,
          y: 548,
          vx: 0,
          vy: 0,
          r: 19,
          type: 'striker',
          color: '#f7ead0',
          pocketed: false,
        };
        balls.push(striker);
        const offsets = [
          [0, 0],
          [0, -44],
          [38, -22],
          [38, 22],
          [0, 44],
          [-38, 22],
          [-38, -22],
          [0, -86],
          [74, -43],
          [74, 43],
          [0, 86],
          [-74, 43],
          [-74, -43],
        ];
        for (let i = 0; i < coinCount; i += 1) {
          const [dx, dy] = offsets[i % offsets.length];
          const type = i === 0 ? 'red' : i % 2 === 0 ? 'black' : 'white';
          balls.push({
            x: 320 + dx,
            y: 310 + dy,
            vx: 0,
            vy: 0,
            r: 15,
            type,
            color: type === 'red' ? '#e45b4e' : type === 'black' ? '#1c2a44' : '#f4d58d',
            pocketed: false,
          });
        }
        shots = shotsTotal;
        moving = false;
        pointerDown = false;
        aim = null;
        message = 'Drag from the striker toward a coin, then release.';
      };

      const endShot = () => {
        moving = false;
        for (const ball of balls) {
          ball.vx = 0;
          ball.vy = 0;
        }
        if (striker.pocketed) {
          striker.pocketed = false;
          striker.x = 320;
          striker.y = 548;
        }
        const remaining = balls.filter((b) => b.type !== 'striker' && !b.pocketed).length;
        if (remaining === 0) {
          finish(score + 200 + shots * 30, 'Table cleared! Every coin is pocketed.', true);
          return;
        }
        if (shots <= 0) {
          finish(
            score + remaining * 10,
            'No shots left. ' +
              remaining +
              ' coin' +
              (remaining === 1 ? '' : 's') +
              ' stayed on the board.',
            false,
          );
          return;
        }
        render();
      };

      const shoot = () => {
        if (!aim || moving || shots <= 0) return;
        const dx = aim.x - striker.x;
        const dy = aim.y - striker.y;
        const len = Math.hypot(dx, dy);
        pointerDown = false;
        if (len < 10) {
          aim = null;
          render();
          return;
        }
        const speed = clamp(len * 0.05, 4.5, 27);
        striker.vx = (dx / len) * speed;
        striker.vy = (dy / len) * speed;
        shots -= 1;
        moving = true;
        aim = null;
        message = 'Coins are moving…';
        tone(280, 0.05, 'triangle', 0.03);
        render();
      };

      const onDown = (event) => {
        if (moving || shots <= 0) return;
        aim = pointerPos(event);
        pointerDown = true;
        render();
      };
      const onMove = (event) => {
        if (!pointerDown) return;
        aim = pointerPos(event);
        render();
      };
      const onUp = () => {
        if (pointerDown) shoot();
      };

      const step = (dt) => {
        const steps = 3;
        const factor = (dt * 60) / steps;
        for (let s = 0; s < steps; s += 1) {
          for (const ball of balls) {
            if (ball.pocketed) continue;
            ball.x += ball.vx * factor;
            ball.y += ball.vy * factor;
            ball.vx *= Math.pow(0.982, factor);
            ball.vy *= Math.pow(0.982, factor);
            if (ball.x < min + ball.r) {
              ball.x = min + ball.r;
              ball.vx = Math.abs(ball.vx) * 0.8;
            }
            if (ball.x > max - ball.r) {
              ball.x = max - ball.r;
              ball.vx = -Math.abs(ball.vx) * 0.8;
            }
            if (ball.y < min + ball.r) {
              ball.y = min + ball.r;
              ball.vy = Math.abs(ball.vy) * 0.8;
            }
            if (ball.y > max - ball.r) {
              ball.y = max - ball.r;
              ball.vy = -Math.abs(ball.vy) * 0.8;
            }
            for (const pocket of pockets) {
              if (Math.hypot(ball.x - pocket.x, ball.y - pocket.y) < pocketRadius * 0.85) {
                ball.pocketed = true;
                ball.vx = 0;
                ball.vy = 0;
                if (ball.type === 'striker') {
                  message = 'Striker pocketed! It returns to the line.';
                  tone(150, 0.1, 'sawtooth', 0.03);
                } else {
                  const gain = ball.type === 'red' ? 150 : 100;
                  setScore(score + gain);
                  message = ball.type === 'red' ? 'Red coin pocketed! +150' : 'Coin pocketed! +100';
                  tone(700, 0.09, 'triangle', 0.035);
                }
                break;
              }
            }
          }
          for (let i = 0; i < balls.length; i += 1) {
            for (let j = i + 1; j < balls.length; j += 1) {
              const a = balls[i];
              const b = balls[j];
              if (a.pocketed || b.pocketed) continue;
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const dist = Math.hypot(dx, dy) || 0.001;
              const overlap = a.r + b.r - dist;
              if (overlap <= 0) continue;
              const nx = dx / dist;
              const ny = dy / dist;
              const ma = a.type === 'striker' ? 1.6 : 1;
              const mb = b.type === 'striker' ? 1.6 : 1;
              a.x -= nx * overlap * (mb / (ma + mb));
              a.y -= ny * overlap * (mb / (ma + mb));
              b.x += nx * overlap * (ma / (ma + mb));
              b.y += ny * overlap * (ma / (ma + mb));
              const rvx = b.vx - a.vx;
              const rvy = b.vy - a.vy;
              const vn = rvx * nx + rvy * ny;
              if (vn > 0) continue;
              const impulse = (-(1 + 0.92) * vn) / (1 / ma + 1 / mb);
              a.vx -= (impulse * nx) / ma;
              a.vy -= (impulse * ny) / ma;
              b.vx += (impulse * nx) / mb;
              b.vy += (impulse * ny) / mb;
            }
          }
        }
        const slow = balls.every((ball) => ball.pocketed || Math.hypot(ball.vx, ball.vy) < 0.16);
        if (slow) endShot();
      };

      const render = () => {
        ctx.clearRect(0, 0, W, W);
        const grad = ctx.createLinearGradient(0, 0, W, W);
        grad.addColorStop(0, '#3a2414');
        grad.addColorStop(1, '#1b1009');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, W);
        ctx.fillStyle = '#c99a5b';
        ctx.fillRect(26, 26, W - 52, W - 52);
        ctx.fillStyle = '#f2dfbd';
        ctx.fillRect(46, 46, W - 92, W - 92);
        ctx.strokeStyle = '#b98a4d';
        ctx.lineWidth = 3;
        ctx.strokeRect(46, 46, W - 92, W - 92);
        for (const pocket of pockets) {
          ctx.fillStyle = '#2a1a0d';
          ctx.beginPath();
          ctx.arc(pocket.x, pocket.y, pocketRadius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(122, 82, 42, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(90, 548);
        ctx.lineTo(550, 548);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(320, 330, 110, 0, Math.PI * 2);
        ctx.stroke();
        for (const ball of balls) {
          if (ball.pocketed) continue;
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.beginPath();
          ctx.arc(ball.x + 3, ball.y + 5, ball.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = ball.color;
          ctx.beginPath();
          ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = ball.type === 'striker' ? '#8b1e2d' : 'rgba(60,35,10,0.55)';
          ctx.lineWidth = ball.type === 'striker' ? 4 : 2;
          ctx.stroke();
          if (ball.type === 'red') {
            ctx.fillStyle = '#ffe7c2';
            ctx.beginPath();
            ctx.arc(ball.x, ball.y, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        drawAim(striker, aim, 'rgba(228, 91, 78, 0.9)');
        setHint(message + ' Shots left: ' + shots + '.');
      };

      reset();
      canvas.addEventListener('pointerdown', onDown);
      canvas.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      return {
        reset() {
          reset();
          render();
        },
        render,
        tick(dt) {
          if (moving) step(dt);
          else render();
        },
        stop() {
          moving = false;
        },
        cleanup() {
          window.removeEventListener('pointerup', onUp);
        },
        onKey(event) {
          if (moving || shots <= 0) return;
          if (event.code === 'Space') {
            if (!aim) aim = { x: striker.x, y: striker.y - 160 };
            shoot();
            return;
          }
          const keys = {
            ArrowLeft: [-18, 0],
            ArrowRight: [18, 0],
            ArrowUp: [0, -18],
            ArrowDown: [0, 18],
          };
          const delta = keys[event.code];
          if (!delta) return;
          const base = aim || { x: striker.x, y: striker.y - 160 };
          aim = { x: clamp(base.x + delta[0], 0, W), y: clamp(base.y + delta[1], 0, W) };
          render();
        },
      };
    }

    function setupMarbles() {
      const targetCount = num('targets', 9);
      const shotsTotal = num('shots', 5);
      const cx = 320;
      const cy = 300;
      const ringR = 132;
      const home = { x: 320, y: 560 };
      let targets;
      let playerBall;
      let shots;
      let moving;
      let pointerDown;
      let aim;
      let message;

      const reset = () => {
        targets = [];
        const rings = [
          { r: 0, n: 1, offset: 0 },
          { r: 58, n: 6, offset: 0 },
          { r: 104, n: 7, offset: 0.4 },
        ];
        for (const ring of rings) {
          for (let i = 0; i < ring.n; i += 1) {
            const angle = (i / ring.n) * Math.PI * 2 + ring.offset;
            targets.push({
              x: cx + Math.cos(angle) * ring.r,
              y: cy + Math.sin(angle) * ring.r,
              vx: 0,
              vy: 0,
              r: 14,
              scored: false,
              color: i % 2 === 0 ? '#55d6c2' : '#ffc857',
            });
          }
        }
        targets = targets.slice(0, targetCount);
        playerBall = { x: home.x, y: home.y, vx: 0, vy: 0, r: 16 };
        shots = shotsTotal;
        moving = false;
        pointerDown = false;
        aim = null;
        message = 'Drag from your marble toward a target and release.';
      };

      const endShot = () => {
        moving = false;
        playerBall.vx = 0;
        playerBall.vy = 0;
        playerBall.x = home.x;
        playerBall.y = home.y;
        for (const target of targets) {
          target.vx = 0;
          target.vy = 0;
        }
        const left = targets.filter((t) => !t.scored).length;
        if (left === 0) {
          finish(score + shots * 40, 'Ring cleared! Every marble is out.', true);
          return;
        }
        if (shots <= 0) {
          finish(
            score + left * 10,
            'No shots left. ' + left + ' marble' + (left === 1 ? '' : 's') + ' stay in the ring.',
            false,
          );
          return;
        }
        render();
      };

      const shoot = () => {
        if (!aim || moving || shots <= 0) return;
        const dx = aim.x - home.x;
        const dy = aim.y - home.y;
        const len = Math.hypot(dx, dy);
        pointerDown = false;
        if (len < 10) {
          aim = null;
          render();
          return;
        }
        const speed = clamp(len * 0.06, 5, 31);
        playerBall.vx = (dx / len) * speed;
        playerBall.vy = (dy / len) * speed;
        shots -= 1;
        moving = true;
        aim = null;
        message = 'Marble is rolling…';
        tone(300, 0.05, 'triangle', 0.03);
        render();
      };

      const onDown = (event) => {
        if (moving || shots <= 0) return;
        aim = pointerPos(event);
        pointerDown = true;
        render();
      };
      const onMove = (event) => {
        if (!pointerDown) return;
        aim = pointerPos(event);
        render();
      };
      const onUp = () => {
        if (pointerDown) shoot();
      };

      const collide = (a, b, ma, mb) => {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const overlap = a.r + b.r - dist;
        if (overlap <= 0) return false;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * overlap * (mb / (ma + mb));
        a.y -= ny * overlap * (mb / (ma + mb));
        b.x += nx * overlap * (ma / (ma + mb));
        b.y += ny * overlap * (ma / (ma + mb));
        const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vn > 0) return true;
        const impulse = (-(1 + 0.92) * vn) / (1 / ma + 1 / mb);
        a.vx -= (impulse * nx) / ma;
        a.vy -= (impulse * ny) / ma;
        b.vx += (impulse * nx) / mb;
        b.vy += (impulse * ny) / mb;
        return true;
      };

      const step = (dt) => {
        const steps = 3;
        const factor = (dt * 60) / steps;
        for (let s = 0; s < steps; s += 1) {
          playerBall.x += playerBall.vx * factor;
          playerBall.y += playerBall.vy * factor;
          playerBall.vx *= Math.pow(0.978, factor);
          playerBall.vy *= Math.pow(0.978, factor);
          for (const target of targets) {
            if (target.scored) continue;
            target.x += target.vx * factor;
            target.y += target.vy * factor;
            target.vx *= Math.pow(0.972, factor);
            target.vy *= Math.pow(0.972, factor);
          }
          for (const target of targets) {
            if (target.scored) continue;
            collide(playerBall, target, 1.6, 1);
          }
          for (let i = 0; i < targets.length; i += 1) {
            for (let j = i + 1; j < targets.length; j += 1) {
              if (targets[i].scored || targets[j].scored) continue;
              collide(targets[i], targets[j], 1, 1);
            }
          }
          for (const target of targets) {
            if (target.scored) continue;
            if (Math.hypot(target.x - cx, target.y - cy) > ringR + target.r * 0.3) {
              target.scored = true;
              target.vx = 0;
              target.vy = 0;
              setScore(score + 100);
              message = 'Marble knocked out of the ring! +100';
              tone(720, 0.08, 'triangle', 0.035);
            }
          }
          if (
            playerBall.x < 20 ||
            playerBall.x > W - 20 ||
            playerBall.y < 20 ||
            playerBall.y > W - 20
          ) {
            playerBall.vx = 0;
            playerBall.vy = 0;
          }
        }
        if (targets.every((t) => t.scored)) {
          finish(score + 250 + shots * 30, 'Ring cleared! Every marble is out.', true);
          return;
        }
        const slowPlayer = Math.hypot(playerBall.vx, playerBall.vy) < 0.16;
        const slowTargets = targets.every((t) => t.scored || Math.hypot(t.vx, t.vy) < 0.16);
        if (slowPlayer && slowTargets) endShot();
      };

      const render = () => {
        ctx.clearRect(0, 0, W, W);
        const grad = ctx.createLinearGradient(0, 0, 0, W);
        grad.addColorStop(0, '#29213a');
        grad.addColorStop(1, '#120d1b');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, W);
        ctx.fillStyle = 'rgba(255, 200, 87, 0.08)';
        ctx.beginPath();
        ctx.arc(cx, cy, ringR + 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 232, 190, 0.85)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 232, 190, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 52, 0, Math.PI * 2);
        ctx.stroke();
        for (const target of targets) {
          if (target.scored) continue;
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          ctx.beginPath();
          ctx.arc(target.x + 3, target.y + 4, target.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = target.color;
          ctx.beginPath();
          ctx.arc(target.x, target.y, target.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.5)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(target.x - 5, target.y - 5);
          ctx.lineTo(target.x + 5, target.y + 5);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.arc(playerBall.x + 3, playerBall.y + 4, playerBall.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e45b4e';
        ctx.beginPath();
        ctx.arc(playerBall.x, playerBall.y, playerBall.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff3df';
        ctx.lineWidth = 3;
        ctx.stroke();
        drawAim(playerBall, aim, 'rgba(255, 200, 87, 0.95)');
        setHint(message + ' Shots left: ' + shots + '.');
      };

      reset();
      canvas.addEventListener('pointerdown', onDown);
      canvas.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      return {
        reset() {
          reset();
          render();
        },
        render,
        tick(dt) {
          if (moving) step(dt);
          else render();
        },
        stop() {
          moving = false;
        },
        cleanup() {
          window.removeEventListener('pointerup', onUp);
        },
        onKey(event) {
          if (moving || shots <= 0) return;
          if (event.code === 'Space') {
            if (!aim) aim = { x: home.x, y: home.y - 260 };
            shoot();
            return;
          }
          const keys = {
            ArrowLeft: [-18, 0],
            ArrowRight: [18, 0],
            ArrowUp: [0, -18],
            ArrowDown: [0, 18],
          };
          const delta = keys[event.code];
          if (!delta) return;
          const base = aim || { x: home.x, y: home.y - 260 };
          aim = { x: clamp(base.x + delta[0], 0, W), y: clamp(base.y + delta[1], 0, W) };
          render();
        },
      };
    }

    function setupAim() {
      const targetCount = num('targets', 5);
      const shotsTotal = num('shots', 5);
      const launch = { x: 320, y: 560 };
      let targets;
      let shots;
      let projectiles;
      let pointerDown;
      let aim;
      let message;

      const reset = () => {
        targets = [];
        if (style === 'ring') {
          const pegs = [
            [190, 290],
            [300, 250],
            [410, 250],
            [255, 360],
            [385, 360],
          ];
          for (let i = 0; i < targetCount; i += 1) {
            const [x, y] = pegs[i % pegs.length];
            targets.push({ x, y, r: 22, hit: false });
          }
        } else {
          const rows = [
            [320, 410, 0],
            [272, 364, 1],
            [368, 364, 1],
            [224, 318, 2],
            [320, 318, 2],
            [416, 318, 2],
            [272, 272, 3],
            [368, 272, 3],
            [320, 226, 3],
          ];
          for (let i = 0; i < targetCount; i += 1) {
            const [x, y] = rows[i % rows.length];
            targets.push({ x, y, r: 29, hit: false });
          }
        }
        shots = shotsTotal;
        projectiles = [];
        pointerDown = false;
        aim = null;
        message =
          style === 'ring'
            ? 'Drag from the launcher toward a peg, then release.'
            : 'Drag from the launcher toward the stack, then release.';
      };

      const allHit = () => targets.every((t) => t.hit);
      const afterThrow = () => {
        if (allHit()) {
          finish(score + shots * 30 + 100, 'Every target is down!', true);
          return true;
        }
        if (shots <= 0 && projectiles.length === 0) {
          const left = targets.filter((t) => !t.hit).length;
          finish(
            score + left * 5,
            'No throws left. ' + left + ' target' + (left === 1 ? '' : 's') + ' stayed up.',
            false,
          );
          return true;
        }
        return false;
      };

      const release = () => {
        if (!aim || shots <= 0) return;
        const dx = aim.x - launch.x;
        const dy = aim.y - launch.y;
        const len = Math.hypot(dx, dy);
        pointerDown = false;
        if (len < 12) {
          aim = null;
          render();
          return;
        }
        shots -= 1;
        if (style === 'ring') {
          let closest = null;
          let best = 44;
          for (const target of targets) {
            if (target.hit) continue;
            const dist = Math.hypot(aim.x - target.x, aim.y - target.y);
            if (dist < best) {
              best = dist;
              closest = target;
            }
          }
          if (closest) {
            closest.hit = true;
            setScore(score + 100);
            message = 'Ring landed on a peg! +100';
            tone(720, 0.09, 'triangle', 0.035);
          } else {
            message = 'The ring missed every peg.';
            tone(180, 0.08, 'sine', 0.03);
          }
          aim = null;
          afterThrow();
          render();
        } else {
          const flight = 0.8;
          projectiles.push({
            x: launch.x,
            y: launch.y,
            vx: dx / flight,
            vy: dy / flight - 80 * flight,
            r: 15,
            landing: aim,
            age: 0,
          });
          message = 'The ball is in the air…';
          aim = null;
          tone(280, 0.05, 'triangle', 0.03);
          render();
        }
      };

      const onDown = (event) => {
        if (shots <= 0 || projectiles.length > 0) return;
        aim = pointerPos(event);
        pointerDown = true;
        render();
      };
      const onMove = (event) => {
        if (!pointerDown) return;
        aim = pointerPos(event);
        render();
      };
      const onUp = () => {
        if (pointerDown) release();
      };

      const step = (dt) => {
        for (const ball of projectiles) {
          ball.age += dt;
          ball.vy += 160 * dt;
          ball.x += ball.vx * dt;
          ball.y += ball.vy * dt;
          for (const target of targets) {
            if (target.hit) continue;
            if (Math.hypot(ball.x - target.x, ball.y - target.y) < ball.r + target.r) {
              target.hit = true;
              setScore(score + (style === 'ring' ? 100 : 120));
              message = style === 'coconut' ? 'Coconut knocked down! +120' : 'Target hit! +100';
              tone(700, 0.09, 'triangle', 0.035);
            }
          }
        }
        projectiles = projectiles.filter(
          (ball) => ball.age < 1.4 && ball.y < W + 80 && ball.x > -120 && ball.x < W + 120,
        );
        if (projectiles.length === 0 && pointerDown === false) {
          const ended = afterThrow();
          if (!ended) {
            message =
              shots > 0 ? 'Drag from the launcher and release to throw again.' : 'No throws left.';
            render();
          }
        }
      };

      const render = () => {
        ctx.clearRect(0, 0, W, W);
        const grad = ctx.createLinearGradient(0, 0, W, W);
        grad.addColorStop(0, '#0f3040');
        grad.addColorStop(0.6, '#128080');
        grad.addColorStop(1, '#0b1f2e');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, W);
        ctx.fillStyle = 'rgba(255, 244, 214, 0.08)';
        ctx.beginPath();
        ctx.arc(320, 320, 240, 0, Math.PI * 2);
        ctx.fill();
        if (style === 'ring') {
          for (const target of targets) {
            ctx.fillStyle = target.hit ? 'rgba(255, 200, 87, 0.25)' : '#ffc857';
            ctx.beginPath();
            ctx.arc(target.x, target.y, target.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#7a4a0b';
            ctx.lineWidth = 4;
            ctx.stroke();
            ctx.fillStyle = target.hit ? '#e45b4e' : '#3a2414';
            ctx.beginPath();
            ctx.arc(target.x, target.y, target.r * 0.42, 0, Math.PI * 2);
            ctx.fill();
            if (target.hit) {
              ctx.strokeStyle = 'rgba(255, 244, 214, 0.95)';
              ctx.lineWidth = 7;
              ctx.beginPath();
              ctx.arc(target.x, target.y, target.r * 0.8, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
        } else {
          for (const target of targets) {
            if (target.hit) continue;
            ctx.fillStyle = '#6b4226';
            ctx.beginPath();
            ctx.arc(target.x, target.y + 3, target.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#a8683a';
            ctx.beginPath();
            ctx.arc(target.x, target.y, target.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#3c2414';
            ctx.beginPath();
            ctx.arc(target.x - 7, target.y - 7, 4, 0, Math.PI * 2);
            ctx.arc(target.x + 7, target.y - 7, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.fillStyle = 'rgba(255, 244, 214, 0.2)';
        ctx.beginPath();
        ctx.arc(launch.x, launch.y, 28, 0, Math.PI * 2);
        ctx.fill();
        for (const ball of projectiles) {
          ctx.fillStyle = style === 'ring' ? '#e45b4e' : '#f4d58d';
          ctx.beginPath();
          ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#3a2414';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        drawAim(launch, aim, 'rgba(255, 200, 87, 0.95)');
        setHint(message + ' Throws left: ' + shots + '.');
      };

      reset();
      canvas.addEventListener('pointerdown', onDown);
      canvas.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      return {
        reset() {
          reset();
          render();
        },
        render,
        tick(dt) {
          if (projectiles.length > 0) step(dt);
        },
        stop() {
          projectiles = [];
        },
        cleanup() {
          window.removeEventListener('pointerup', onUp);
        },
        onKey(event) {
          if (shots <= 0 || projectiles.length > 0) return;
          if (event.code === 'Space') {
            if (!aim) aim = style === 'ring' ? { x: 300, y: 250 } : { x: 320, y: 410 };
            release();
            return;
          }
          const keys = {
            ArrowLeft: [-18, 0],
            ArrowRight: [18, 0],
            ArrowUp: [0, -18],
            ArrowDown: [0, 18],
          };
          const delta = keys[event.code];
          if (!delta) return;
          const base = aim || (style === 'ring' ? { x: 300, y: 250 } : { x: 320, y: 410 });
          aim = { x: clamp(base.x + delta[0], 0, W), y: clamp(base.y + delta[1], 0, W) };
          render();
        },
      };
    }

    let current = null;

    return {
      reset() {
        if (current && current.cleanup) current.cleanup();
        stage.innerHTML = `<div class="canvas-wrap"><canvas id="gameCanvas" width="640" height="640" aria-label="${esc(game.title)} play field"></canvas></div><p class="hint" id="flickHint"></p>`;
        canvas = $('#gameCanvas');
        ctx = getDesiContext(canvas);
        hintEl = $('#flickHint');
        canvas.style.touchAction = 'none';
        if (mode === 'carrom') current = setupCarrom();
        else if (mode === 'marbles') current = setupMarbles();
        else current = setupAim();
        current.reset();
      },
      render() {
        if (current) current.render();
      },
      tick(dt) {
        if (current) current.tick(dt);
      },
      onKey(event) {
        if (current && current.onKey) current.onKey(event);
      },
      stop() {
        if (current && current.stop) current.stop();
      },
    };
  }

  function createStreetRaid() {
    let canvas;
    let ctx;
    let hint;
    let state;
    const W = 640;
    const H = 560;
    let handler;

    const pointerPos = (event) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / Math.max(1, rect.width)) * W,
        y: ((event.clientY - rect.top) / Math.max(1, rect.height)) * H,
      };
    };

    const freshTokens = () => {
      const spots = [
        [110, 380],
        [220, 300],
        [330, 360],
        [440, 290],
        [540, 380],
        [170, 230],
        [470, 220],
        [320, 190],
      ];
      return spots.map(([x, y]) => ({ x, y, taken: false }));
    };

    const freshDefenders = () => [
      { x: 130, y: 330, dir: 1, speed: 70 },
      { x: 500, y: 250, dir: -1, speed: 86 },
      { x: 320, y: 160, dir: 1, speed: 64 },
    ];

    const resetRaid = (message) => {
      state.x = 320;
      state.tx = 320;
      state.y = 508;
      state.breath = 100;
      state.raidPoints = 0;
      state.tokens = freshTokens();
      state.defenders = freshDefenders();
      state.message = message;
      setScore(state.banked);
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#3a1622');
      grad.addColorStop(0.5, '#152f45');
      grad.addColorStop(1, '#0c1c2e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255, 238, 210, 0.4)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(30, 86);
      ctx.lineTo(W - 30, 86);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255, 238, 210, 0.07)';
      ctx.fillRect(30, 86, W - 60, H - 140);
      ctx.fillStyle = 'rgba(255, 238, 210, 0.55)';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillText('RIVAL HALF', 42, 70);
      ctx.fillText('YOUR LINE', 42, H - 26);
      for (const token of state.tokens) {
        if (token.taken) continue;
        ctx.fillStyle = '#ffc857';
        ctx.beginPath();
        for (let i = 0; i < 10; i += 1) {
          const angle = (i * Math.PI) / 5 - Math.PI / 2;
          const radius = i % 2 === 0 ? 14 : 6;
          const px = token.x + Math.cos(angle) * radius;
          const py = token.y + Math.sin(angle) * radius;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }
      for (const defender of state.defenders) {
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.arc(defender.x + 3, defender.y + 4, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e45b4e';
        ctx.beginPath();
        ctx.arc(defender.x, defender.y, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffe8db';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = '#fff8ea';
        ctx.font = '700 18px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('D', defender.x, defender.y + 6);
        ctx.textAlign = 'start';
      }
      ctx.fillStyle =
        state.invulnerable > 0 && Math.floor(state.invulnerable * 10) % 2 === 0
          ? 'rgba(85,214,194,0.4)'
          : '#55d6c2';
      ctx.beginPath();
      ctx.arc(state.x, state.y, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff8ea';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = '#0c1524';
      ctx.font = '800 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('R', state.x, state.y + 6);
      ctx.textAlign = 'start';
      ctx.fillStyle = 'rgba(8, 17, 31, 0.72)';
      ctx.fillRect(36, 22, 230, 22);
      ctx.fillStyle = state.breath < 30 ? '#e45b4e' : '#ffc857';
      ctx.fillRect(39, 25, 224 * (state.breath / 100), 16);
      ctx.fillStyle = '#fff8ea';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.fillText('BREATH (kabaddi chant)', 280, 39);
      if (hint)
        hint.textContent =
          state.message + ' Banked: ' + state.banked + ' · This raid: ' + state.raidPoints;
    };

    const onDown = (event) => {
      const pos = pointerPos(event);
      state.pointerHold = true;
      state.tx = clamp(pos.x, 60, W - 60);
    };
    const onMove = (event) => {
      if (!state.pointerHold) return;
      state.tx = clamp(pointerPos(event).x, 60, W - 60);
    };
    const onUp = () => {
      state.pointerHold = false;
    };

    const reset = () => {
      if (handler) handler();
      stage.innerHTML = `<div class="canvas-wrap"><canvas id="gameCanvas" width="640" height="560" aria-label="Kabaddi raid field"></canvas></div><p class="hint" id="hint"></p>`;
      canvas = $('#gameCanvas');
      ctx = getDesiContext(canvas);
      hint = $('#hint');
      canvas.style.touchAction = 'none';
      state = {
        x: 320,
        tx: 320,
        y: 508,
        breath: 100,
        tokens: freshTokens(),
        defenders: freshDefenders(),
        lives: 3,
        banked: 0,
        raidPoints: 0,
        invulnerable: 0,
        pointerHold: false,
        message: 'Hold anywhere or hold Space to raid.',
      };
      setScore(0);
      canvas.addEventListener('pointerdown', onDown);
      canvas.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
      handler = () => {
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        handler = null;
      };
      draw();
    };

    return {
      reset,
      cleanup() {
        if (handler) handler();
      },
      tick(dt) {
        for (const defender of state.defenders) {
          defender.x += defender.dir * defender.speed * dt;
          if (defender.x < 74) {
            defender.x = 74;
            defender.dir = 1;
          }
          if (defender.x > W - 74) {
            defender.x = W - 74;
            defender.dir = -1;
          }
        }
        if (keys.has('ArrowLeft')) state.tx = clamp(state.tx - 260 * dt, 60, W - 60);
        if (keys.has('ArrowRight')) state.tx = clamp(state.tx + 260 * dt, 60, W - 60);
        const advancing = state.pointerHold || keys.has('Space');
        state.x += (state.tx - state.x) * Math.min(1, dt * 9);
        if (state.invulnerable > 0) state.invulnerable -= dt;
        if (advancing) {
          state.y -= 158 * dt;
          state.breath -= 8.5 * dt;
          if (state.y < 92) state.y = 92;
        } else {
          state.y += 196 * dt;
          state.breath = Math.min(100, state.breath + 10 * dt);
        }
        if (state.breath <= 0) {
          state.breath = 0;
          state.y += 120 * dt;
        }
        for (const token of state.tokens) {
          if (token.taken) continue;
          if (Math.hypot(state.x - token.x, state.y - token.y) < 26) {
            token.taken = true;
            state.raidPoints += 50;
            setScore(state.banked + state.raidPoints);
            state.message = 'Raid point grabbed! +50';
            tone(680, 0.06, 'triangle', 0.03);
          }
        }
        if (state.invulnerable <= 0) {
          for (const defender of state.defenders) {
            if (Math.hypot(state.x - defender.x, state.y - defender.y) < 44) {
              state.lives -= 1;
              tone(130, 0.18, 'sawtooth', 0.035);
              if (state.lives <= 0) {
                finish(state.banked, 'The defenders caught you three times.', false);
                return;
              }
              resetRaid('Caught! Raid points lost. ' + state.lives + ' lives left.');
              state.invulnerable = 1.4;
              break;
            }
          }
        }
        if (state.y >= 507) {
          state.y = 508;
          if (state.raidPoints > 0) {
            state.banked += state.raidPoints;
            state.message = 'Raid banked! +' + state.raidPoints;
            tone(760, 0.12, 'triangle', 0.04);
          } else {
            state.message = 'New raid. Hold to go forward.';
          }
          resetRaid(state.message);
        }
        draw();
      },
      onTimeUp() {
        finish(
          state.banked + state.raidPoints,
          'Time is up. Final raid points are counted.',
          state.banked + state.raidPoints >= 150,
        );
      },
      stop() {
        state.pointerHold = false;
      },
    };
  }

  function createStreetChase() {
    let canvas;
    let ctx;
    let hint;
    let state;
    const W = 640;
    const H = 520;
    const lanes = [110, 250, 390, 530];
    let handler;

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#163a33');
      grad.addColorStop(1, '#0b1b22');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255, 238, 210, 0.16)';
      ctx.lineWidth = 3;
      for (const x of lanes) {
        ctx.beginPath();
        ctx.moveTo(x, 24);
        ctx.lineTo(x, H - 24);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255, 200, 87, 0.15)';
      ctx.fillRect(0, H - 90, W, 90);
      ctx.fillStyle = '#55d6c2';
      ctx.beginPath();
      ctx.arc(state.playerX, 150, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff8ea';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = '#e45b4e';
      ctx.beginPath();
      ctx.arc(state.chaserX, state.chaserY, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0c1524';
      ctx.font = '800 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('YOU', state.playerX, 156);
      ctx.fillText('TAG', state.chaserX, state.chaserY + 6);
      ctx.textAlign = 'start';
      ctx.fillStyle = 'rgba(8,17,31,0.65)';
      ctx.fillRect(20, 20, 220, 30);
      ctx.fillStyle = '#fff8ea';
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.fillText('Lives: ' + state.lives + ' · Dodges: ' + state.dodges, 32, 40);
      if (hint) hint.textContent = state.message;
    };

    const switchLane = (delta) => {
      state.lane = clamp(state.lane + delta, 0, lanes.length - 1);
      state.message = 'Switched lane. Keep moving!';
      tone(420, 0.04, 'triangle', 0.025);
    };

    const onDown = (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) / Math.max(1, rect.width);
      switchLane(x < 0.5 ? -1 : 1);
    };

    const reset = () => {
      if (handler) handler();
      stage.innerHTML = `<div class="canvas-wrap"><canvas id="gameCanvas" width="640" height="520" aria-label="Kho Kho chase lane"></canvas></div><p class="hint" id="hint"></p>`;
      canvas = $('#gameCanvas');
      ctx = getDesiContext(canvas);
      hint = $('#hint');
      canvas.style.touchAction = 'none';
      state = {
        lane: 1,
        playerX: lanes[1],
        chaserLane: 2,
        chaserX: lanes[2],
        chaserY: 450,
        lives: 3,
        dodges: 0,
        message: 'Tap the left or right side, or use the arrow keys, to switch lanes.',
      };
      setScore(0);
      canvas.addEventListener('pointerdown', onDown);
      handler = () => canvas.removeEventListener('pointerdown', onDown);
      draw();
    };

    return {
      reset,
      tick(dt) {
        state.playerX += (lanes[state.lane] - state.playerX) * Math.min(1, dt * 12);
        const chaseSpeed = 66 + num('chaser', 1) * 8;
        state.chaserY -= chaseSpeed * dt;
        state.chaserLane += clamp(state.lane - state.chaserLane, -0.85 * dt, 0.85 * dt);
        state.chaserX +=
          (lanes[Math.round(clamp(state.chaserLane, 0, lanes.length - 1))] - state.chaserX) *
          Math.min(1, dt * 4);
        if (state.chaserY <= 176) {
          if (Math.abs(state.chaserX - state.playerX) < 52) {
            state.lives -= 1;
            tone(130, 0.18, 'sawtooth', 0.035);
            if (state.lives <= 0) {
              finish(score, 'The chaser tagged you three times.', false);
              return;
            }
            state.message = 'Tagged! ' + state.lives + ' lives left. The chaser resets.';
            state.chaserY = 450;
            state.chaserLane = randomInt(0, lanes.length - 1);
          } else {
            state.dodges += 1;
            setScore(score + 25);
            state.message = 'Dodge complete! +25';
            tone(700, 0.08, 'triangle', 0.035);
            state.chaserY = 450;
            state.chaserLane = randomInt(0, lanes.length - 1);
          }
        }
        draw();
      },
      onKey(event) {
        if (event.code === 'ArrowLeft' || event.code === 'KeyA') switchLane(-1);
        if (event.code === 'ArrowRight' || event.code === 'KeyD') switchLane(1);
      },
      onTimeUp() {
        finish(score + 30, 'You survived the chase. +30 bonus.', state.lives > 0);
      },
    };
  }

  function createStreetLagori() {
    let state;
    let hint;

    const nextRound = () => {
      state.phase = 'aim';
      state.power = 0.2;
      state.direction = 1;
      state.stones = Array(7).fill(false);
      state.message = 'Stop the power bar in the gold zone, then rebuild all seven stones.';
    };

    const reset = () => {
      stage.innerHTML = `<div class="street-wrap"><div id="lagoriBoard" class="pad-board"></div><p class="hint" id="hint"></p></div>`;
      hint = $('#hint');
      state = {
        phase: 'aim',
        power: 0.2,
        direction: 1,
        stones: Array(7).fill(false),
        lives: 3,
        gatherLeft: 0,
        rounds: 0,
        message: 'Stop the power bar in the gold zone to knock the stack.',
      };
      setScore(0);
      render();
    };

    const throwBall = () => {
      if (state.phase !== 'aim') return;
      if (state.power >= 0.42 && state.power <= 0.58) {
        state.phase = 'gather';
        state.stones = Array(7).fill(false);
        state.gatherLeft = 4.6;
        state.message = 'Stack down! Tap all seven stones to rebuild it.';
        tone(660, 0.1, 'triangle', 0.035);
      } else {
        state.lives -= 1;
        tone(150, 0.12, 'sawtooth', 0.03);
        if (state.lives <= 0) {
          finish(score, 'Three missed throws. The stack stays up.', false);
          return;
        }
        state.message = 'The ball missed the stack. ' + state.lives + ' lives left.';
        nextRound();
      }
      render();
    };

    const rebuild = (index) => {
      if (state.phase !== 'gather' || state.stones[index]) return;
      state.stones[index] = true;
      tone(460 + index * 35, 0.05, 'triangle', 0.03);
      if (state.stones.every(Boolean)) {
        const bonus = Math.round(state.gatherLeft * 35);
        setScore(score + 150 + bonus);
        state.rounds += 1;
        state.message = 'Stack rebuilt! +' + (150 + bonus);
        nextRound();
      }
      render();
    };

    const render = () => {
      let board = '';
      if (state.phase === 'aim') {
        board = `<div class="aim-bar" aria-hidden="true"><span class="zone" style="left:42%;width:16%"></span><span class="needle" style="left:${Math.round(state.power * 100)}%"></span></div>
          <button type="button" class="btn btn-primary" id="lagoriBtn">Throw ball</button>`;
      } else {
        const stones = state.stones
          .map(
            (done, i) =>
              `<button type="button" class="stone-btn${done ? ' is-done' : ''}" data-stone="${i}" ${done ? 'disabled' : ''} aria-label="Stone ${i + 1}${done ? ' rebuilt' : ''}">${done ? '✓' : i + 1}</button>`,
          )
          .join('');
        board = `<p class="mini">Rebuild time: <strong id="gatherClock">${Math.max(0, state.gatherLeft).toFixed(1)}s</strong></p><div class="stone-grid">${stones}</div>`;
      }
      stage.innerHTML = `<div class="street-wrap"><div id="lagoriBoard" class="pad-board">${board}</div><p class="hint" id="hint"></p><p class="mini">Lives: ${state.lives} · Stacks rebuilt: ${state.rounds}</p></div>`;
      hint = $('#hint');
      hint.textContent = state.message;
      const throwBtn = $('#lagoriBtn');
      if (throwBtn) throwBtn.addEventListener('click', throwBall);
      stage
        .querySelectorAll('[data-stone]')
        .forEach((node) =>
          node.addEventListener('click', () => rebuild(Number(node.getAttribute('data-stone')))),
        );
    };

    return {
      reset,
      tick(dt) {
        if (state.phase === 'aim') {
          state.power += state.direction * dt * 0.85;
          if (state.power >= 1) {
            state.power = 1;
            state.direction = -1;
          }
          if (state.power <= 0) {
            state.power = 0;
            state.direction = 1;
          }
          const needle = $('.needle');
          if (needle) needle.style.left = Math.round(state.power * 100) + '%';
        } else {
          state.gatherLeft -= dt;
          if (state.gatherLeft <= 0) {
            state.lives -= 1;
            tone(150, 0.12, 'sawtooth', 0.03);
            if (state.lives <= 0) {
              finish(score, 'The defenders got the stack before you rebuilt it.', false);
              return;
            }
            state.message =
              'Too slow! The defenders cleared the stones. ' + state.lives + ' lives left.';
            nextRound();
            render();
          } else {
            const clock = $('#gatherClock');
            if (clock) clock.textContent = Math.max(0, state.gatherLeft).toFixed(1) + 's';
          }
        }
      },
      onKey(event) {
        if (event.code === 'Space') throwBall();
      },
      onTimeUp() {
        finish(
          score,
          'Time is up. You rebuilt ' +
            state.rounds +
            ' stack' +
            (state.rounds === 1 ? '' : 's') +
            '.',
          state.rounds > 0,
        );
      },
    };
  }

  function createStreetGilli() {
    let state;
    let hint;

    const hit = () => {
      if (state.hitsLeft <= 0) return;
      const off = Math.abs(state.marker - 0.5);
      if (off <= state.zone) {
        const points = Math.round(45 + (1 - off / state.zone) * 120);
        setScore(score + points);
        state.message = 'Clean hit! The gilli flies ' + points + ' paces.';
        tone(720, 0.09, 'triangle', 0.04);
      } else {
        state.message = 'Missed the sweet spot.';
        tone(160, 0.08, 'sine', 0.03);
      }
      state.hitsLeft -= 1;
      state.zone = Math.max(0.07, state.zone - 0.014);
      if (state.hitsLeft <= 0) {
        finish(score, 'Five hits done. ' + state.message, score >= 250);
        return;
      }
      render();
    };

    const render = () => {
      stage.innerHTML = `<div class="street-wrap"><div class="street-card">
        <div class="big-symbol" aria-hidden="true">⋀</div>
        <div class="aim-bar" aria-hidden="true"><span class="zone" style="left:${50 - state.zone * 100}%;width:${state.zone * 200}%"></span><span class="needle" style="left:${Math.round(state.marker * 100)}%"></span></div>
        <p class="mini">Hits left: ${state.hitsLeft} · Sweet spot: ${(state.zone * 200).toFixed(0)}%</p>
        <button type="button" class="btn btn-primary" id="gilliBtn">Hit the gilli</button>
        <p class="hint" id="hint"></p>
      </div></div>`;
      hint = $('#hint');
      hint.textContent = state.message;
      $('#gilliBtn').addEventListener('click', hit);
    };

    const reset = () => {
      state = {
        marker: 0.5,
        direction: 1,
        zone: 0.16,
        hitsLeft: 5,
        speed: 1.2,
        message: 'Tap Hit or press Space when the marker is in the gold zone.',
      };
      setScore(0);
      render();
    };

    return {
      reset,
      tick(dt) {
        state.marker += state.direction * dt * state.speed;
        if (state.marker >= 1) {
          state.marker = 1;
          state.direction = -1;
        }
        if (state.marker <= 0) {
          state.marker = 0;
          state.direction = 1;
        }
        const needle = $('.needle');
        if (needle) needle.style.left = Math.round(state.marker * 100) + '%';
      },
      onKey(event) {
        if (event.code === 'Space') hit();
      },
      onTimeUp() {
        finish(score, 'Time is up. Five swings are over.', score >= 250);
      },
    };
  }

  function createStreetHop() {
    const count = num('size', 9);
    let state;

    const nextCall = () => {
      let next = randomInt(1, count);
      if (next === state.call && count > 1) next = (next % count) + 1;
      state.call = next;
      state.message = 'Hop to square ' + next + '!';
    };

    const tap = (value) => {
      if (state.done) return;
      if (value === state.call) {
        setScore(score + 10);
        state.correct += 1;
        tone(460 + Math.min(value, 12) * 28, 0.05, 'triangle', 0.03);
        nextCall();
        render();
      } else {
        state.lives -= 1;
        tone(150, 0.12, 'sawtooth', 0.03);
        if (state.lives <= 0) {
          state.done = true;
          finish(score, 'Three wrong squares. Your hopping run ends.', false);
          return;
        }
        state.message = 'Wrong square! Tap ' + state.call + '. ' + state.lives + ' lives left.';
        render();
      }
    };

    const render = () => {
      const cells = [];
      for (let i = 1; i <= count; i += 1) {
        cells.push(
          `<button type="button" class="hop-sq${i === state.call ? ' is-target' : ''}" data-hop="${i}" aria-label="Square ${i}">${i}</button>`,
        );
      }
      stage.innerHTML = `<div class="street-wrap"><div class="hop-board">${cells.join('')}</div><p class="hint">${esc(state.message)}</p><p class="mini">Lives: ${state.lives} · Squares hopped: ${state.correct}</p></div>`;
      stage
        .querySelectorAll('[data-hop]')
        .forEach((node) =>
          node.addEventListener('click', () => tap(Number(node.getAttribute('data-hop')))),
        );
    };

    const reset = () => {
      state = { call: 1, lives: 3, correct: 0, message: '', done: false };
      setScore(0);
      nextCall();
      render();
    };

    return {
      reset,
      tick() {},
      onTimeUp() {
        finish(score, 'Time is up. You hopped ' + state.correct + ' squares.', state.correct >= 8);
      },
    };
  }

  function createStreetSpin() {
    let state;

    const whip = () => {
      if (state.done) return;
      const off = Math.abs(state.marker - 0.5);
      if (off <= state.zone) {
        const gain = Math.round(80 + (1 - off / state.zone) * 80);
        setScore(score + gain);
        state.spin = Math.min(100, state.spin + 20);
        state.level += 1;
        state.zone = Math.max(0.075, state.zone - 0.006);
        state.message = 'Good whip! +' + gain + ' · Spin ' + Math.round(state.spin) + '%';
        tone(640, 0.07, 'triangle', 0.035);
      } else {
        state.spin = Math.max(0, state.spin - 22);
        state.misses += 1;
        state.message = 'Missed the sweet spot. ' + (3 - state.misses) + ' misses left.';
        tone(160, 0.1, 'sawtooth', 0.03);
        if (state.misses >= 3) {
          state.done = true;
          finish(score, 'Three missed whips. The top topples over.', false);
          return;
        }
      }
      render();
    };

    const render = () => {
      stage.innerHTML = `<div class="street-wrap"><div class="street-card">
        <div class="spin-top" aria-hidden="true">✦</div>
        <div class="aim-bar" aria-hidden="true"><span class="zone" style="left:${50 - state.zone * 100}%;width:${state.zone * 200}%"></span><span class="needle" style="left:${Math.round(state.marker * 100)}%"></span></div>
        <div class="meter"><span style="width:${Math.round(state.spin)}%"></span></div>
        <p class="mini">Spin: ${Math.round(state.spin)}% · Misses: ${state.misses}/3</p>
        <button type="button" class="btn btn-primary" id="whipBtn">Whip the top</button>
        <p class="hint">${esc(state.message)}</p>
      </div></div>`;
      $('#whipBtn').addEventListener('click', whip);
    };

    const reset = () => {
      state = {
        marker: 0.5,
        direction: 1,
        zone: 0.16,
        spin: 100,
        misses: 0,
        level: 0,
        speed: 1.15,
        message: 'Press Whip or Space when the marker is in the gold zone.',
        done: false,
      };
      setScore(0);
      render();
    };

    return {
      reset,
      tick(dt) {
        if (state.done) return;
        state.marker += state.direction * dt * state.speed;
        if (state.marker >= 1) {
          state.marker = 1;
          state.direction = -1;
        }
        if (state.marker <= 0) {
          state.marker = 0;
          state.direction = 1;
        }
        state.spin = Math.max(0, state.spin - 9 * dt);
        const needle = $('.needle');
        if (needle) needle.style.left = Math.round(state.marker * 100) + '%';
        const meter = $('.meter span');
        if (meter) meter.style.width = Math.round(state.spin) + '%';
        if (state.spin <= 0) {
          state.done = true;
          finish(score, 'The top stopped spinning.', false);
        }
      },
      onKey(event) {
        if (event.code === 'Space') whip();
      },
      onTimeUp() {
        finish(score, 'Time is up. The top stayed up for the whole round.', score >= 200);
      },
    };
  }

  function createStreetTug() {
    let state;

    const pull = (side) => {
      if (state.done || state.phase !== 'play') return;
      const gain = state.lastSide === side ? 0.012 : 0.075;
      state.lastSide = side;
      state.rope = clamp(state.rope + gain, 0, 1);
      tone(side === 'left' ? 360 : 420, 0.04, 'triangle', 0.025);
      if (state.rope >= 1) {
        state.roundsP += 1;
        setScore(state.roundsP * 100);
        tone(720, 0.12, 'triangle', 0.04);
        if (state.roundsP >= 3) {
          state.done = true;
          finish(state.roundsP * 100 + 200, 'You won the tug of war!', true);
          return;
        }
        state.rope = 0.5;
        state.lastSide = null;
        state.message = 'Pull won! Next pull begins.';
      }
      render();
    };

    const render = () => {
      stage.innerHTML = `<div class="street-wrap"><div class="street-card">
        <div class="tug-track" aria-hidden="true"><span class="tug-flag" style="left:${Math.round(state.rope * 100)}%"></span><span class="tug-mid"></span></div>
        <p class="mini">You ${state.roundsP} · Rival ${state.roundsA} · First to 3</p>
        <div class="two-buttons">
          <button type="button" class="btn btn-primary" id="pullLeft">Pull left</button>
          <button type="button" class="btn btn-primary" id="pullRight">Pull right</button>
        </div>
        <p class="hint">${esc(state.message)}</p>
      </div></div>`;
      $('#pullLeft').addEventListener('click', () => pull('left'));
      $('#pullRight').addEventListener('click', () => pull('right'));
    };

    const reset = () => {
      state = {
        rope: 0.5,
        lastSide: null,
        roundsP: 0,
        roundsA: 0,
        phase: 'play',
        done: false,
        message: 'Alternate Pull left and Pull right. Do not press the same side twice.',
      };
      setScore(0);
      render();
    };

    return {
      reset,
      tick(dt) {
        if (state.done) return;
        state.rope = clamp(
          state.rope - (0.032 + (state.roundsP + state.roundsA) * 0.006) * dt,
          0,
          1,
        );
        const flag = $('.tug-flag');
        if (flag) flag.style.left = Math.round(state.rope * 100) + '%';
        if (state.rope <= 0) {
          state.roundsA += 1;
          tone(150, 0.12, 'sawtooth', 0.03);
          if (state.roundsA >= 3) {
            state.done = true;
            finish(state.roundsP * 100, 'The rival team won three pulls.', false);
            return;
          }
          state.rope = 0.5;
          state.lastSide = null;
          state.message = 'The rival won that pull. Alternate quickly!';
          render();
        }
      },
      onKey(event) {
        if (event.code === 'ArrowLeft' || event.code === 'KeyA') pull('left');
        if (event.code === 'ArrowRight' || event.code === 'KeyD') pull('right');
      },
      onTimeUp() {
        finish(
          state.roundsP * 100,
          'Time is up. You won ' + state.roundsP + ' pull' + (state.roundsP === 1 ? '' : 's') + '.',
          state.roundsP > state.roundsA,
        );
      },
    };
  }

  function createStreetSprint() {
    let state;
    const rivalBase = num('rival', 0.82);

    const stepSide = (side) => {
      if (state.done) return;
      const gain = state.lastSide === side ? 0.004 : 0.034;
      state.lastSide = side;
      state.progress = clamp(state.progress + gain, 0, 1);
      tone(side === 'left' ? 380 : 440, 0.035, 'triangle', 0.022);
      if (state.progress >= 1) {
        state.roundsP += 1;
        setScore(state.roundsP * 80);
        tone(720, 0.12, 'triangle', 0.04);
        if (state.roundsP >= 2) {
          state.done = true;
          finish(state.roundsP * 80 + 150, 'You crossed the line first!', true);
          return;
        }
        state.progress = 0;
        state.rival = 0;
        state.lastSide = null;
        state.message = 'Race won! Next race begins.';
      }
      render();
    };

    const render = () => {
      stage.innerHTML = `<div class="street-wrap"><div class="street-card">
        <div class="lane-row"><span class="lane-label">You</span><div class="lane"><span class="runner runner-you" style="left:${Math.round(state.progress * 100)}%"></span></div></div>
        <div class="lane-row"><span class="lane-label">Rival</span><div class="lane"><span class="runner runner-rival" style="left:${Math.round(state.rival * 100)}%"></span></div></div>
        <p class="mini">You ${state.roundsP} · Rival ${state.roundsA} · First to 2</p>
        <div class="two-buttons">
          <button type="button" class="btn btn-primary" id="sprintLeft">Left step</button>
          <button type="button" class="btn btn-primary" id="sprintRight">Right step</button>
        </div>
        <p class="hint">${esc(state.message)}</p>
      </div></div>`;
      $('#sprintLeft').addEventListener('click', () => stepSide('left'));
      $('#sprintRight').addEventListener('click', () => stepSide('right'));
    };

    const reset = () => {
      state = {
        progress: 0,
        rival: 0,
        lastSide: null,
        roundsP: 0,
        roundsA: 0,
        done: false,
        message: 'Alternate Left step and Right step to move forward. First to two races wins.',
      };
      setScore(0);
      render();
    };

    return {
      reset,
      tick(dt) {
        if (state.done) return;
        state.rival = clamp(state.rival + rivalBase * 0.105 * dt, 0, 1);
        const rivalRunner = $('.runner-rival');
        if (rivalRunner) rivalRunner.style.left = Math.round(state.rival * 100) + '%';
        if (state.rival >= 1) {
          state.roundsA += 1;
          tone(150, 0.12, 'sawtooth', 0.03);
          if (state.roundsA >= 2) {
            state.done = true;
            finish(state.roundsP * 80, 'The rival crossed the line first.', false);
            return;
          }
          state.progress = 0;
          state.rival = 0;
          state.lastSide = null;
          state.message = 'The rival won that race. Move faster!';
          render();
        }
      },
      onKey(event) {
        if (event.code === 'ArrowLeft' || event.code === 'KeyA') stepSide('left');
        if (event.code === 'ArrowRight' || event.code === 'KeyD') stepSide('right');
      },
      onTimeUp() {
        finish(
          state.roundsP * 80,
          'Time is up. You won ' + state.roundsP + ' race' + (state.roundsP === 1 ? '' : 's') + '.',
          state.roundsP > state.roundsA,
        );
      },
    };
  }

  function createStreetKite() {
    let canvas;
    let ctx;
    let hint;
    let state;
    const W = 640;
    const H = 560;
    let handler;

    const pointerX = (event) => {
      const rect = canvas.getBoundingClientRect();
      return ((event.clientX - rect.left) / Math.max(1, rect.width)) * W;
    };
    const onDown = (event) => {
      state.pointerHold = true;
      state.targetX = clamp(pointerX(event), 64, W - 64);
    };
    const onMove = (event) => {
      if (state.pointerHold) state.targetX = clamp(pointerX(event), 64, W - 64);
    };
    const onUp = () => {
      state.pointerHold = false;
    };

    const freshSparks = () => {
      const spots = [
        [110, 180],
        [220, 110],
        [410, 130],
        [530, 220],
        [160, 340],
        [320, 270],
        [475, 340],
        [250, 420],
        [430, 430],
      ];
      return spots.map(([x, y]) => ({ x, y, taken: false }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#3a6ea5');
      grad.addColorStop(0.55, '#e88b55');
      grad.addColorStop(1, '#f4c46a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255, 248, 234, 0.75)';
      ctx.beginPath();
      ctx.arc(540, 86, 36, 0, Math.PI * 2);
      ctx.fill();
      for (const spark of state.sparks) {
        if (spark.taken) continue;
        ctx.fillStyle = '#fff6c8';
        ctx.beginPath();
        ctx.arc(spark.x, spark.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 200, 87, 0.8)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(spark.x, spark.y, 14, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const hazard of state.hazards) {
        ctx.strokeStyle = '#b9202f';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(hazard.x - hazard.w / 2, hazard.y);
        ctx.lineTo(hazard.x + hazard.w / 2, hazard.y);
        ctx.stroke();
        ctx.fillStyle = 'rgba(185, 32, 47, 0.55)';
        ctx.beginPath();
        ctx.moveTo(hazard.x + hazard.w / 2, hazard.y);
        ctx.lineTo(hazard.x + hazard.w / 2 - 24, hazard.y - 12);
        ctx.lineTo(hazard.x + hazard.w / 2 - 24, hazard.y + 12);
        ctx.closePath();
        ctx.fill();
      }
      const { x, y } = state.kite;
      const flicker = state.invulnerable > 0 && Math.floor(state.invulnerable * 12) % 2 === 0;
      ctx.globalAlpha = flicker ? 0.4 : 1;
      ctx.strokeStyle = '#3a2414';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y + 34);
      ctx.quadraticCurveTo(x - 34, y + 80, x + 18, y + 112);
      ctx.quadraticCurveTo(x - 14, y + 140, x + 24, y + 168);
      ctx.stroke();
      ctx.fillStyle = '#e45b4e';
      ctx.beginPath();
      ctx.moveTo(x, y - 40);
      ctx.lineTo(x + 36, y);
      ctx.lineTo(x, y + 40);
      ctx.lineTo(x - 36, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fff8ea';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y - 40);
      ctx.lineTo(x, y + 40);
      ctx.moveTo(x - 36, y);
      ctx.lineTo(x + 36, y);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(8,17,31,0.6)';
      ctx.fillRect(18, 18, 170, 30);
      ctx.fillStyle = '#fff8ea';
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.fillText('Lives: ' + state.lives, 30, 38);
      if (hint) hint.textContent = state.message;
    };

    const reset = () => {
      if (handler) handler();
      stage.innerHTML = `<div class="canvas-wrap"><canvas id="gameCanvas" width="640" height="560" aria-label="Kite flying sky"></canvas></div><p class="hint" id="hint"></p>`;
      canvas = $('#gameCanvas');
      ctx = getDesiContext(canvas);
      hint = $('#hint');
      canvas.style.touchAction = 'none';
      state = {
        kite: { x: 320, y: 250 },
        targetX: 320,
        pointerHold: false,
        sparks: freshSparks(),
        hazards: [
          { x: 140, y: 170, w: 120, speed: 90, dir: 1 },
          { x: 480, y: 300, w: 140, speed: 120, dir: -1 },
          { x: 250, y: 420, w: 100, speed: 80, dir: 1 },
        ],
        lives: 3,
        invulnerable: 0,
        message:
          'Drag to steer the kite. Hold to climb, release to glide. Collect glowing sparks and avoid red lines.',
      };
      setScore(0);
      canvas.addEventListener('pointerdown', onDown);
      canvas.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
      handler = () => {
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        handler = null;
      };
      draw();
    };

    return {
      reset,
      cleanup() {
        if (handler) handler();
      },
      tick(dt) {
        if (state.invulnerable > 0) state.invulnerable -= dt;
        if (keys.has('ArrowLeft')) state.targetX = clamp(state.targetX - 260 * dt, 64, W - 64);
        if (keys.has('ArrowRight')) state.targetX = clamp(state.targetX + 260 * dt, 64, W - 64);
        state.kite.x += (state.targetX - state.kite.x) * Math.min(1, dt * 7);
        const hold = state.pointerHold || keys.has('Space');
        state.kite.y += (hold ? -128 : 68) * dt;
        state.kite.y = clamp(state.kite.y, 70, H - 100);
        for (const hazard of state.hazards) {
          hazard.x += hazard.dir * hazard.speed * dt;
          if (hazard.x < 80) {
            hazard.x = 80;
            hazard.dir = 1;
          }
          if (hazard.x > W - 80) {
            hazard.x = W - 80;
            hazard.dir = -1;
          }
        }
        for (const spark of state.sparks) {
          if (spark.taken) continue;
          if (Math.hypot(state.kite.x - spark.x, state.kite.y - spark.y) < 32) {
            spark.taken = true;
            setScore(score + 50);
            state.message = 'Spark collected! +50';
            tone(680, 0.06, 'triangle', 0.03);
          }
        }
        if (state.sparks.every((spark) => spark.taken)) {
          state.sparks = freshSparks();
          state.message = 'Fresh sparks in the sky!';
        }
        if (state.invulnerable <= 0) {
          for (const hazard of state.hazards) {
            if (
              Math.abs(state.kite.x - hazard.x) < hazard.w / 2 + 22 &&
              Math.abs(state.kite.y - hazard.y) < 30
            ) {
              state.lives -= 1;
              state.invulnerable = 1.4;
              tone(130, 0.18, 'sawtooth', 0.035);
              if (state.lives <= 0) {
                finish(score, 'Your kite string was cut three times.', false);
                return;
              }
              state.message = 'String cut! ' + state.lives + ' lives left.';
              break;
            }
          }
        }
        draw();
      },
      onTimeUp() {
        finish(score, 'Time is up. The kite comes down after a good flight.', score >= 200);
      },
      stop() {
        state.pointerHold = false;
      },
    };
  }

  function createStreetChairs() {
    let state;

    const nextRound = () => {
      state.phase = 'music';
      state.stopAt = 1.2 + Math.random() * 1.8;
      state.window = 0;
      state.message = 'Music is playing. Wait for the music to stop, then tap Freeze!';
      render();
    };

    const freeze = () => {
      if (state.done) return;
      if (state.phase === 'freeze') {
        setScore(score + 100);
        state.rounds += 1;
        tone(700, 0.1, 'triangle', 0.04);
        if (state.rounds >= 5) {
          state.done = true;
          finish(score, 'You found a chair in all five rounds!', true);
          return;
        }
        nextRound();
      } else {
        state.lives -= 1;
        tone(150, 0.12, 'sawtooth', 0.03);
        if (state.lives <= 0) {
          state.done = true;
          finish(score, 'You tapped before the music stopped three times.', false);
          return;
        }
        state.message = 'Too early! The music was still playing. ' + state.lives + ' lives left.';
        nextRound();
      }
    };

    const render = () => {
      stage.innerHTML = `<div class="street-wrap"><div class="street-card">
        <div class="music-ring${state.phase === 'freeze' ? ' is-freeze' : ''}" aria-hidden="true">${state.phase === 'freeze' ? 'FREEZE!' : '♫'}</div>
        <div class="meter"><span style="width:${state.phase === 'freeze' ? Math.round((state.window / 0.95) * 100) : Math.round(Math.min(1, state.music / Math.max(0.1, state.stopAt)) * 100)}%"></span></div>
        <p class="mini">Chairs found: ${state.rounds} of 5 · Lives: ${state.lives}</p>
        <button type="button" class="btn btn-primary" id="freezeBtn">Freeze!</button>
        <p class="hint">${esc(state.message)}</p>
      </div></div>`;
      $('#freezeBtn').addEventListener('click', freeze);
    };

    const reset = () => {
      state = {
        phase: 'music',
        stopAt: 2,
        music: 0,
        window: 0,
        rounds: 0,
        lives: 3,
        done: false,
        message: '',
      };
      setScore(0);
      nextRound();
    };

    return {
      reset,
      tick(dt) {
        if (state.done) return;
        if (state.phase === 'music') {
          state.music += dt;
          const bar = $('.meter span');
          if (bar)
            bar.style.width =
              Math.round(Math.min(1, state.music / Math.max(0.1, state.stopAt)) * 100) + '%';
          if (state.music >= state.stopAt) {
            state.phase = 'freeze';
            state.window = 0.95;
            state.message = 'Music stopped! Tap Freeze now!';
            tone(520, 0.06, 'triangle', 0.03);
            render();
          }
        } else {
          state.window -= dt;
          const bar = $('.meter span');
          if (bar) bar.style.width = Math.round(Math.max(0, state.window / 0.95) * 100) + '%';
          if (state.window <= 0) {
            state.lives -= 1;
            tone(150, 0.12, 'sawtooth', 0.03);
            if (state.lives <= 0) {
              state.done = true;
              finish(score, 'You missed the music stop three times.', false);
              return;
            }
            state.message = 'Too slow! The music started again. ' + state.lives + ' lives left.';
            nextRound();
          }
        }
      },
      onKey(event) {
        if (event.code === 'Space') freeze();
      },
      onTimeUp() {
        finish(
          score,
          'Time is up. You found ' +
            state.rounds +
            ' chair' +
            (state.rounds === 1 ? '' : 's') +
            '.',
          state.rounds >= 3,
        );
      },
    };
  }

  function createStreet() {
    const variant = game.variant;
    let current = null;
    return {
      reset() {
        if (current && current.cleanup) current.cleanup();
        if (variant === 'raid') current = createStreetRaid();
        else if (variant === 'chase') current = createStreetChase();
        else if (variant === 'lagori') current = createStreetLagori();
        else if (variant === 'gilli') current = createStreetGilli();
        else if (variant === 'hop') current = createStreetHop();
        else if (variant === 'spin') current = createStreetSpin();
        else if (variant === 'tug') current = createStreetTug();
        else if (variant === 'kite') current = createStreetKite();
        else if (variant === 'chairs') current = createStreetChairs();
        else current = createStreetSprint();
        current.reset();
      },
      render() {
        if (current && current.render) current.render();
      },
      tick(dt) {
        if (current && current.tick) current.tick(dt);
      },
      onKey(event) {
        if (current && current.onKey) current.onKey(event);
      },
      onTimeUp() {
        if (current && current.onTimeUp) current.onTimeUp();
      },
      stop() {
        if (current && current.stop) current.stop();
      },
    };
  }

  function createWord() {
    const mode = game.variant;
    const langKey = text('lang', 'hi');
    const chainKey = text('chain', 'bharat');
    const language = (content.languages && content.languages[langKey]) || {
      name: 'Hindi',
      words: [],
    };
    const words = language.words;
    const pool = (content.chains && content.chains[chainKey]) || [];
    const lastLetter = (value) => {
      const letters = value.toLowerCase().replace(/[^a-z]/g, '');
      return letters ? letters[letters.length - 1] : 'a';
    };
    let state;

    const livesText = () => `Lives: ${state.lives} · Correct: ${state.correct}`;

    const newQuestion = () => {
      state.message = state.pendingMessage || '';
      state.pendingMessage = '';
      if (mode === 'language') {
        const target = pick(words);
        const others = pickMany(
          words.filter((w) => w.letter !== target.letter),
          3,
        );
        state.target = target;
        state.prompt = target.letter;
        state.promptSmall = 'Pick the word that begins with this letter.';
        state.options = shuffle([target, ...others]).map((w) => w.word);
        state.answer = target.word;
      } else if (mode === 'meaning') {
        const target = pick(words);
        state.target = target;
        state.prompt = target.word;
        state.promptSmall = target.roman + ' · What does it mean?';
        state.options = shuffle([
          target,
          ...pickMany(
            words.filter((w) => w.word !== target.word),
            3,
          ),
        ]).map((w) => w.meaning);
        state.answer = target.meaning;
      } else if (mode === 'spell') {
        const target = pick(words);
        state.target = target;
        state.prompt = target.roman;
        state.promptSmall = target.meaning + ' · Pick the matching word.';
        state.options = shuffle([
          target,
          ...pickMany(
            words.filter((w) => w.word !== target.word),
            3,
          ),
        ]).map((w) => w.word);
        state.answer = target.word;
      } else {
        if (!state.current) state.current = pick(pool);
        let letter = lastLetter(state.current);
        let valid = pool.filter(
          (w) =>
            w !== state.current &&
            lastLetter(w) !== '' &&
            w.toLowerCase().startsWith(letter) &&
            /^[a-z]/i.test(w),
        );
        if (valid.length === 0) {
          state.current = pick(pool);
          letter = lastLetter(state.current);
          valid = pool.filter(
            (w) => w !== state.current && w.toLowerCase().startsWith(letter) && /^[a-z]/i.test(w),
          );
          state.message = 'New chain started with ' + state.current + '.';
        }
        state.target = pick(valid);
        state.letter = letter;
        state.prompt = state.current;
        state.promptSmall = 'Pick a word that starts with “' + letter.toUpperCase() + '”.';
        const distractors = pickMany(
          pool.filter(
            (w) =>
              w !== state.current &&
              w !== state.target &&
              !(w.toLowerCase().startsWith(letter) && /^[a-z]/i.test(w)),
          ),
          3,
        );
        state.options = shuffle([state.target, ...distractors]);
        state.answer = state.target;
      }
    };

    const answer = (choice) => {
      if (state.done) return;
      if (choice === state.answer) {
        setScore(score + 100);
        state.correct += 1;
        tone(640, 0.07, 'triangle', 0.035);
        if (mode === 'language' || mode === 'spell' || mode === 'meaning') {
          state.pendingMessage = `Correct! ${state.target.word} (${state.target.roman}) means ${state.target.meaning}.`;
        } else {
          state.current = choice;
          state.pendingMessage = `Correct! ${choice} keeps the chain going.`;
        }
        newQuestion();
        render();
      } else {
        state.lives -= 1;
        tone(150, 0.12, 'sawtooth', 0.03);
        if (state.lives <= 0) {
          state.done = true;
          finish(score, 'Three wrong answers. Better luck next round.', false);
          return;
        }
        if (mode === 'chain') {
          state.pendingMessage = `Not quite. ${state.answer} was the word for “${state.letter.toUpperCase()}”.`;
          state.current = null;
        } else if (mode === 'language') {
          state.pendingMessage = `Not quite. ${state.target.word} (${state.target.roman}) means ${state.target.meaning}.`;
        } else if (mode === 'meaning') {
          state.pendingMessage = `Not quite. ${state.target.word} means ${state.target.meaning}.`;
        } else {
          state.pendingMessage = `Not quite. “${state.target.roman}” is written ${state.target.word}.`;
        }
        newQuestion();
        render();
      }
    };

    const render = () => {
      const choices = state.options
        .map(
          (option, index) =>
            `<button type="button" class="choice-btn" data-choice="${index}">${esc(option)}</button>`,
        )
        .join('');
      const kicker = mode === 'chain' ? 'Word chain' : language.name + ' · letters';
      stage.innerHTML = `<div class="word-wrap">
        <div class="word-card">
          <p class="kicker">${esc(kicker)}</p>
          <div class="word-prompt">${esc(state.prompt)}</div>
          <p class="mini">${esc(state.promptSmall)}</p>
          <div class="choice-grid">${choices}</div>
          <p class="hint">${esc(state.message)}</p>
          <p class="mini">${livesText()}</p>
        </div>
      </div>`;
      stage
        .querySelectorAll('[data-choice]')
        .forEach((node) =>
          node.addEventListener('click', () =>
            answer(state.options[Number(node.getAttribute('data-choice'))]),
          ),
        );
    };

    const reset = () => {
      state = {
        lives: 3,
        correct: 0,
        done: false,
        message: '',
        pendingMessage: '',
        current: null,
        options: [],
      };
      setScore(0);
      newQuestion();
      render();
    };

    return {
      reset,
      tick() {},
      onTimeUp() {
        finish(
          score,
          'Time is up. You answered ' + state.correct + ' correctly.',
          state.correct >= 4,
        );
      },
    };
  }

  function createQuiz() {
    const key = game.variant;
    const all = (content.quizzes && content.quizzes[key]) || [];
    let state;

    const current = () => state.questions[state.index];

    const answer = (choice) => {
      if (state.answered || state.done) return;
      const question = current();
      if (!question) return;
      state.answered = true;
      state.chosen = choice;
      if (choice === question.answer) {
        setScore(score + 100);
        state.correct += 1;
        state.message = question.note;
        tone(660, 0.08, 'triangle', 0.035);
      } else {
        state.lives -= 1;
        state.message = question.note;
        tone(150, 0.12, 'sawtooth', 0.03);
      }
      render();
    };

    const next = () => {
      if (!state.answered || state.done) return;
      if (state.lives <= 0) {
        state.done = true;
        finish(score, 'Three wrong answers. Good effort!', false);
        return;
      }
      state.index += 1;
      state.answered = false;
      state.chosen = -1;
      if (state.index >= state.questions.length) {
        state.done = true;
        finish(score + state.lives * 30, 'Quiz complete! Lives left add a bonus.', true);
        return;
      }
      state.message = '';
      tone(480, 0.05, 'triangle', 0.025);
      render();
    };

    const render = () => {
      const question = current();
      if (!question) return;
      const options = question.options
        .map((option, index) => {
          let cls = 'choice-btn';
          if (state.answered) {
            if (index === question.answer) cls += ' is-right';
            else if (index === state.chosen) cls += ' is-wrong';
          }
          return `<button type="button" class="${cls}" data-quiz="${index}" ${state.answered ? 'disabled' : ''}>${esc(option)}</button>`;
        })
        .join('');
      stage.innerHTML = `<div class="word-wrap">
        <div class="word-card">
          <p class="kicker">Question ${state.index + 1} of ${state.questions.length}</p>
          <h2 class="quiz-q">${esc(question.q)}</h2>
          <div class="choice-grid choice-grid-two">${options}</div>
          ${state.answered ? `<div class="quiz-feedback"><p>${esc(state.message)}</p><button type="button" class="btn btn-primary" id="nextQuestion">${state.lives <= 0 || state.index + 1 >= state.questions.length ? 'See result' : 'Next question'}</button></div>` : ''}
          <p class="mini">Lives: ${state.lives} · Correct: ${state.correct}</p>
        </div>
      </div>`;
      stage
        .querySelectorAll('[data-quiz]')
        .forEach((node) =>
          node.addEventListener('click', () => answer(Number(node.getAttribute('data-quiz')))),
        );
      const nextBtn = $('#nextQuestion');
      if (nextBtn) nextBtn.addEventListener('click', next);
    };

    const reset = () => {
      state = {
        questions: shuffle(all),
        index: 0,
        lives: 3,
        correct: 0,
        answered: false,
        chosen: -1,
        done: false,
        message: '',
      };
      setScore(0);
      render();
    };

    return {
      reset,
      tick() {},
      onKey(event) {
        if (state.answered && (event.code === 'Space' || event.code === 'Enter')) next();
        if (!state.answered && /^Digit[1-4]$/.test(event.code)) {
          const choice = Number(event.code.slice(-1)) - 1;
          if (choice >= 0 && choice < current().options.length) answer(choice);
        }
      },
      onTimeUp() {
        finish(
          score,
          'Time is up. You answered ' + state.correct + ' correctly.',
          state.correct >= 4,
        );
      },
    };
  }

  function createFestivalCatch() {
    let canvas;
    let ctx;
    let hint;
    let state;
    const W = 640;
    const H = 560;
    let handler;

    const onPointer = (event) => {
      const rect = canvas.getBoundingClientRect();
      state.targetX = clamp(
        ((event.clientX - rect.left) / Math.max(1, rect.width)) * W,
        54,
        W - 54,
      );
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#231630');
      grad.addColorStop(0.6, '#47203c');
      grad.addColorStop(1, '#1a1226');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 24; i += 1) {
        const x = 30 + ((i * 197) % (W - 60));
        const y = 40 + ((i * 89) % (H - 160));
        ctx.fillStyle = 'rgba(255, 214, 127, ' + (0.08 + (i % 3) * 0.05) + ')';
        ctx.beginPath();
        ctx.arc(x, y, 2 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
      for (const item of state.items) {
        if (item.good) {
          ctx.fillStyle = 'rgba(255, 200, 87, 0.25)';
          ctx.beginPath();
          ctx.arc(item.x, item.y, 30, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffc857';
          ctx.beginPath();
          ctx.arc(item.x, item.y, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fff6c8';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.fillStyle = '#5a3200';
          ctx.font = '800 18px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('✦', item.x, item.y + 6);
        } else {
          ctx.fillStyle = '#2a1f4a';
          ctx.beginPath();
          ctx.arc(item.x, item.y, 19, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#8b7cc9';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.fillStyle = '#d9ceff';
          ctx.font = '800 17px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('✕', item.x, item.y + 6);
        }
        ctx.textAlign = 'start';
      }
      ctx.fillStyle = '#f4d58d';
      ctx.beginPath();
      ctx.roundRect(state.basketX - 66, H - 84, 132, 36, 14);
      ctx.fill();
      ctx.strokeStyle = '#8b5a1e';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.fillStyle = '#5a3200';
      ctx.font = '800 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.label, state.basketX, H - 60);
      ctx.textAlign = 'start';
      ctx.fillStyle = 'rgba(8,17,31,0.6)';
      ctx.fillRect(18, 18, 150, 30);
      ctx.fillStyle = '#fff8ea';
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.fillText('Lives: ' + state.lives, 30, 38);
      if (hint) hint.textContent = state.message;
    };

    const reset = () => {
      if (handler) handler();
      stage.innerHTML = `<div class="canvas-wrap"><canvas id="gameCanvas" width="640" height="560" aria-label="${esc(game.title)} catching game"></canvas></div><p class="hint" id="hint"></p>`;
      canvas = $('#gameCanvas');
      ctx = getDesiContext(canvas);
      hint = $('#hint');
      canvas.style.touchAction = 'none';
      const good = text('good', 'diya');
      const bad = text('bad', 'wind');
      state = {
        basketX: 320,
        targetX: 320,
        items: [],
        spawnTimer: 0,
        lives: 3,
        message: `Catch ${good}. Avoid ${bad}.`,
        label: good.slice(0, 12),
        good,
        bad,
      };
      setScore(0);
      canvas.addEventListener('pointerdown', onPointer);
      canvas.addEventListener('pointermove', onPointer);
      handler = () => {
        canvas.removeEventListener('pointerdown', onPointer);
        canvas.removeEventListener('pointermove', onPointer);
      };
      draw();
    };

    return {
      reset,
      tick(dt) {
        if (keys.has('ArrowLeft')) state.targetX = clamp(state.targetX - 390 * dt, 54, W - 54);
        if (keys.has('ArrowRight')) state.targetX = clamp(state.targetX + 390 * dt, 54, W - 54);
        state.basketX += (state.targetX - state.basketX) * Math.min(1, dt * 12);
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          state.spawnTimer = 0.5 + Math.random() * 0.28;
          const good = Math.random() < 0.72;
          state.items.push({
            x: 70 + Math.random() * (W - 140),
            y: -24,
            speed: 125 + Math.random() * 105,
            good,
          });
        }
        for (const item of state.items) item.y += item.speed * dt;
        for (let i = state.items.length - 1; i >= 0; i -= 1) {
          const item = state.items[i];
          const inTray =
            item.y > H - 116 && item.y < H - 48 && Math.abs(item.x - state.basketX) < 66;
          if (inTray) {
            state.items.splice(i, 1);
            if (item.good) {
              setScore(score + 30);
              state.message = `Caught ${state.good}! +30`;
              tone(640, 0.06, 'triangle', 0.03);
            } else {
              state.lives -= 1;
              state.message = `${state.bad} slipped in! ${state.lives} lives left.`;
              tone(150, 0.12, 'sawtooth', 0.03);
              if (state.lives <= 0) {
                finish(score, `Three ${state.bad} catches. Try again.`, false);
                return;
              }
            }
          } else if (item.y > H + 34) {
            state.items.splice(i, 1);
          }
        }
        draw();
      },
      onTimeUp() {
        finish(score, 'Time is up. The festival tray is full.', score >= 150);
      },
    };
  }

  function createFestivalPattern() {
    const colors = [P[1], P[2], '#e45b4e', '#f5f0e6'];
    let state;

    const newPattern = (message) => {
      state.target = Array.from({ length: 9 }, () => pick(colors));
      state.current = Array.from({ length: 9 }, () => pick(colors));
      if (state.current.every((color, i) => color === state.target[i])) {
        state.current[0] = colors[(colors.indexOf(state.target[0]) + 1) % colors.length];
      }
      state.message = message || 'Tap a dot to change its colour and copy the small pattern.';
    };

    const tap = (index) => {
      if (state.done) return;
      const at = colors.indexOf(state.current[index]);
      state.current[index] = colors[(at + 1) % colors.length];
      tone(420 + at * 70, 0.04, 'sine', 0.022);
      if (state.current.every((color, i) => color === state.target[i])) {
        state.rounds += 1;
        setScore(score + 150);
        tone(720, 0.12, 'triangle', 0.04);
        if (state.rounds >= 3) {
          state.done = true;
          finish(score + Math.max(0, Math.round(timeLeft)) * 5, 'Three patterns complete!', true);
          return;
        }
        newPattern('Pattern complete! Here is the next one.');
      }
      render();
    };

    const render = () => {
      const preview = state.target
        .map((color) => `<span style="background:${color}"></span>`)
        .join('');
      const cells = state.current
        .map(
          (color, i) =>
            `<button type="button" class="pattern-cell" data-pattern="${i}" aria-label="Pattern dot ${i + 1}"><span style="background:${color}"></span></button>`,
        )
        .join('');
      stage.innerHTML = `<div class="street-wrap"><div class="festival-card">
        <p class="mini">Copy this pattern:</p>
        <div class="pattern-preview" aria-hidden="true">${preview}</div>
        <div class="pattern-grid">${cells}</div>
        <p class="hint">${esc(state.message)}</p>
        <p class="mini">Patterns complete: ${state.rounds} of 3</p>
      </div></div>`;
      stage
        .querySelectorAll('[data-pattern]')
        .forEach((node) =>
          node.addEventListener('click', () => tap(Number(node.getAttribute('data-pattern')))),
        );
    };

    const reset = () => {
      state = { target: [], current: [], rounds: 0, done: false, message: '' };
      setScore(0);
      newPattern();
      render();
    };

    return {
      reset,
      tick() {},
      onTimeUp() {
        finish(score, 'Time is up. Patterns complete: ' + state.rounds + '.', state.rounds > 0);
      },
    };
  }

  function createFestivalRhythm() {
    let state;

    const hit = () => {
      if (state.done) return;
      if (state.marker >= 0.8) {
        const gain = 100 + state.combo * 15;
        setScore(score + gain);
        state.combo += 1;
        state.speed = Math.min(2.1, state.speed + 0.05);
        state.marker = 0;
        state.message = `On beat! Combo ${state.combo} · +${gain}`;
        tone(620 + Math.min(state.combo, 8) * 35, 0.07, 'triangle', 0.035);
      } else {
        state.misses += 1;
        state.combo = 0;
        state.marker = 0;
        state.message = 'Early tap! Wait for the gold zone.';
        tone(150, 0.1, 'sawtooth', 0.03);
        if (state.misses >= 3) {
          state.done = true;
          finish(score, 'Three missed beats. The rhythm stops.', false);
          return;
        }
      }
      render();
    };

    const render = () => {
      stage.innerHTML = `<div class="street-wrap"><div class="street-card">
        <div class="beat-circle" aria-hidden="true">${state.combo > 0 ? '×' + state.combo : '♫'}</div>
        <div class="aim-bar" aria-hidden="true"><span class="zone" style="left:80%;width:20%"></span><span class="needle" style="left:${Math.round(state.marker * 100)}%"></span></div>
        <p class="mini">Misses: ${state.misses}/3 · Combo: ${state.combo}</p>
        <button type="button" class="btn btn-primary" id="beatBtn">Hit the beat</button>
        <p class="hint">${esc(state.message)}</p>
      </div></div>`;
      $('#beatBtn').addEventListener('click', hit);
    };

    const reset = () => {
      state = {
        marker: 0,
        speed: 0.85,
        combo: 0,
        misses: 0,
        done: false,
        message: 'Tap Hit or press Space when the marker reaches the gold zone.',
      };
      setScore(0);
      render();
    };

    return {
      reset,
      tick(dt) {
        if (state.done) return;
        state.marker += state.speed * dt;
        if (state.marker >= 1) {
          state.marker = 0;
          state.combo = 0;
          state.misses += 1;
          state.message = 'A beat passed! ' + state.misses + ' misses.';
          tone(150, 0.1, 'sawtooth', 0.025);
          if (state.misses >= 3) {
            state.done = true;
            finish(score, 'Three beats passed without a hit.', false);
            return;
          }
          render();
          return;
        }
        const needle = $('.needle');
        if (needle) needle.style.left = Math.round(state.marker * 100) + '%';
      },
      onKey(event) {
        if (event.code === 'Space') hit();
      },
      onTimeUp() {
        finish(score, 'Time is up. The beat goes on without you.', score >= 400);
      },
    };
  }

  function createFestivalPot() {
    let state;

    const strike = () => {
      if (state.done) return;
      const off = Math.abs(state.marker - 0.5);
      const half = state.zone / 2;
      if (off <= half) {
        const points = Math.round(100 + (1 - off / half) * 100);
        setScore(score + points);
        state.message = off < half * 0.35 ? `Sweet spot! +${points}` : `Good hit! +${points}`;
        tone(off < half * 0.35 ? 760 : 600, 0.1, 'triangle', 0.04);
      } else {
        state.message = 'Missed the gold zone.';
        tone(150, 0.1, 'sawtooth', 0.03);
      }
      state.attempts -= 1;
      state.zone = Math.max(0.08, state.zone - 0.012);
      if (state.attempts <= 0) {
        state.done = true;
        finish(score, 'Five attempts done.', score >= 300);
        return;
      }
      state.marker = 0;
      state.direction = 1;
      render();
    };

    const render = () => {
      stage.innerHTML = `<div class="street-wrap"><div class="street-card">
        <div class="pot-symbol" aria-hidden="true">✹</div>
        <div class="aim-bar" aria-hidden="true"><span class="zone" style="left:${50 - state.zone * 50}%;width:${state.zone * 100}%"></span><span class="needle" style="left:${Math.round(state.marker * 100)}%"></span></div>
        <p class="mini">Attempts left: ${state.attempts} · Gold zone: ${(state.zone * 100).toFixed(0)}%</p>
        <button type="button" class="btn btn-primary" id="potBtn">Stop!</button>
        <p class="hint">${esc(state.message)}</p>
      </div></div>`;
      $('#potBtn').addEventListener('click', strike);
    };

    const reset = () => {
      state = {
        marker: 0,
        direction: 1,
        zone: 0.2,
        attempts: 5,
        done: false,
        speed: 1.05,
        message: 'Press Stop or Space when the needle is in the gold zone.',
      };
      setScore(0);
      render();
    };

    return {
      reset,
      tick(dt) {
        if (state.done) return;
        state.marker += state.direction * state.speed * dt;
        if (state.marker >= 1) {
          state.marker = 1;
          state.direction = -1;
        }
        if (state.marker <= 0) {
          state.marker = 0;
          state.direction = 1;
        }
        const needle = $('.needle');
        if (needle) needle.style.left = Math.round(state.marker * 100) + '%';
      },
      onKey(event) {
        if (event.code === 'Space') strike();
      },
      onTimeUp() {
        finish(
          score,
          'Time is up. ' +
            state.attempts +
            ' attempt' +
            (state.attempts === 1 ? '' : 's') +
            ' left on the clock.',
          score >= 250,
        );
      },
    };
  }

  function createFestival() {
    const mode = game.variant;
    let current = null;
    return {
      reset() {
        if (current && current.cleanup) current.cleanup();
        if (mode === 'catch') current = createFestivalCatch();
        else if (mode === 'pattern') current = createFestivalPattern();
        else if (mode === 'rhythm') current = createFestivalRhythm();
        else current = createFestivalPot();
        current.reset();
      },
      render() {
        if (current && current.render) current.render();
      },
      tick(dt) {
        if (current && current.tick) current.tick(dt);
      },
      onKey(event) {
        if (current && current.onKey) current.onKey(event);
      },
      onTimeUp() {
        if (current && current.onTimeUp) current.onTimeUp();
      },
    };
  }

  function createMemory() {
    const key = game.variant;
    const pairs = (content.memories && content.memories[key]) || [];
    let state;

    const scoreNow = () => Math.max(0, state.matchedPairs * 100 - state.moves * 5);

    const flip = (index) => {
      if (state.lock || state.done) return;
      const card = state.cards[index];
      if (!card || card.matched || state.open.includes(index)) return;
      state.open.push(index);
      tone(420 + index * 12, 0.04, 'sine', 0.022);
      if (state.open.length === 1) {
        state.message = 'Now pick a second card.';
        render();
        return;
      }
      const [firstIndex, secondIndex] = state.open;
      const first = state.cards[firstIndex];
      const second = state.cards[secondIndex];
      state.moves += 1;
      if (first.label === second.label) {
        first.matched = true;
        second.matched = true;
        state.open = [];
        state.matchedPairs += 1;
        setScore(scoreNow());
        tone(660, 0.09, 'triangle', 0.035);
        state.message = `Match! ${first.label} and ${second.label} are a pair.`;
        if (state.matchedPairs === pairs.length) {
          state.done = true;
          finish(
            scoreNow() + Math.max(0, 220 - state.moves * 8),
            `All ${pairs.length} pairs matched in ${state.moves} moves!`,
            true,
          );
          return;
        }
      } else {
        state.lock = true;
        state.message = 'Not a pair. Remember where they are.';
        tone(160, 0.08, 'sine', 0.025);
        const thisState = state;
        window.setTimeout(() => {
          if (state !== thisState) return;
          state.open = [];
          state.lock = false;
          render();
        }, 720);
      }
      render();
    };

    const render = () => {
      const cards = state.cards
        .map((card, index) => {
          const open = state.open.includes(index) || card.matched;
          return `<button type="button" class="memory-card${open ? ' is-open' : ''}${card.matched ? ' is-matched' : ''}" data-card="${index}" aria-label="${open ? card.label : 'Hidden card ' + (index + 1)}">${open ? `<span class="memory-symbol" aria-hidden="true">${card.symbol}</span><strong>${esc(card.label)}</strong>` : '<span class="memory-back" aria-hidden="true">?</span>'}</button>`;
        })
        .join('');
      stage.innerHTML = `<div class="word-wrap"><div class="memory-card-wrap">
        <div class="memory-grid">${cards}</div>
        <p class="hint">${esc(state.message)}</p>
        <p class="mini">Moves: ${state.moves} · Pairs: ${state.matchedPairs} of ${pairs.length} · Best: ${formatScore(best)}</p>
      </div></div>`;
      stage
        .querySelectorAll('[data-card]')
        .forEach((node) =>
          node.addEventListener('click', () => flip(Number(node.getAttribute('data-card')))),
        );
    };

    const reset = () => {
      const deck = [];
      for (const item of pairs) {
        deck.push({ ...item });
        deck.push({ ...item });
      }
      state = {
        cards: shuffle(deck).map((item, i) => ({ ...item, id: i, matched: false })),
        open: [],
        lock: false,
        moves: 0,
        matchedPairs: 0,
        done: false,
        message: 'Tap two cards to find a pair.',
      };
      setScore(0);
      render();
    };

    return { reset, tick() {} };
  }

  function createNumbers() {
    const mode = game.variant;
    let state;

    const makeQuestion = () => {
      let prompt = '';
      let answer = 0;
      if (mode === 'shop') {
        const price = randomInt(12, 48);
        const count = randomInt(2, 6);
        const bag = randomInt(5, 20);
        prompt = `You buy ${count} mangoes at ₹${price} each and pay ₹${bag} for a cloth bag. What is the total?`;
        answer = price * count + bag;
      } else if (mode === 'count') {
        const a = randomInt(6, 18);
        const b = randomInt(5, 16);
        const c = randomInt(4, 14);
        prompt = `Three plates hold ${a}, ${b}, and ${c} laddoos. How many laddoos are there in all?`;
        answer = a + b + c;
      } else if (mode === 'runs') {
        const fours = randomInt(2, 7);
        const sixes = randomInt(1, 5);
        prompt = `A batter hits ${fours} fours and ${sixes} sixes. How many runs come from these boundaries?`;
        answer = fours * 4 + sixes * 6;
      } else if (mode === 'change') {
        const note = pick([100, 200, 500]);
        const cost = randomInt(24, note - 15);
        prompt = `You pay ₹${note} for a snack that costs ₹${cost}. How much change do you get?`;
        answer = note - cost;
      } else if (mode === 'fare') {
        const base = randomInt(20, 45);
        const rate = randomInt(8, 16);
        const km = randomInt(3, 9);
        prompt = `An auto charges ₹${base} plus ₹${rate} per km for a ${km} km ride. What is the fare?`;
        answer = base + rate * km;
      } else if (mode === 'sum') {
        const a = randomInt(24, 89);
        const b = randomInt(18, 79);
        const c = randomInt(12, 68);
        prompt = `Add the three numbers: ${a} + ${b} + ${c}`;
        answer = a + b + c;
      } else if (mode === 'sequence') {
        const start = randomInt(2, 12);
        const step = randomInt(3, 9);
        const terms = [start, start + step, start + step * 2, start + step * 3];
        prompt = `Find the next number: ${terms.join(', ')}, ?`;
        answer = start + step * 4;
      } else if (mode === 'share') {
        const each = randomInt(3, 12);
        const plates = randomInt(3, 6);
        prompt = `Share ${each * plates} sweets equally among ${plates} plates. How many sweets go on each plate?`;
        answer = each;
      } else {
        const have = randomInt(120, 400);
        const toll = randomInt(25, 95);
        prompt = `You carry ₹${have} and pay a toll of ₹${toll}. How much money is left?`;
        answer = have - toll;
      }
      const options = new Set([answer]);
      let guard = 0;
      while (options.size < 4 && guard < 100) {
        guard += 1;
        const delta = randomInt(1, Math.max(4, Math.min(18, Math.round(answer * 0.25))));
        const candidate = answer + (Math.random() < 0.5 ? -delta : delta);
        if (candidate >= 0 && candidate !== answer) options.add(candidate);
      }
      let offset = 1;
      while (options.size < 4) {
        options.add(answer + offset * 3);
        offset += 1;
      }
      state.prompt = prompt;
      state.answer = answer;
      state.options = shuffle([...options]);
    };

    const answer = (choice) => {
      if (state.answered || state.done) return;
      state.answered = true;
      state.chosen = choice;
      if (choice === state.answer) {
        setScore(score + 100);
        state.correct += 1;
        state.message = 'Correct! ' + state.prompt;
        tone(660, 0.08, 'triangle', 0.035);
      } else {
        state.lives -= 1;
        state.message = `Not quite. The answer is ${state.answer}.`;
        tone(150, 0.12, 'sawtooth', 0.03);
      }
      render();
    };

    const next = () => {
      if (!state.answered || state.done) return;
      if (state.lives <= 0) {
        state.done = true;
        finish(score, 'Three wrong answers. Keep practising.', false);
        return;
      }
      state.index += 1;
      state.answered = false;
      state.chosen = -1;
      if (state.index >= 8) {
        state.done = true;
        finish(
          score + state.lives * 30 + Math.max(0, Math.round(timeLeft)) * 2,
          'Eight questions done. Quick maths!',
          true,
        );
        return;
      }
      state.message = '';
      makeQuestion();
      render();
    };

    const render = () => {
      const choices = state.options
        .map((option, index) => {
          let cls = 'choice-btn';
          if (state.answered) {
            if (option === state.answer) cls += ' is-right';
            else if (index === state.chosen) cls += ' is-wrong';
          }
          return `<button type="button" class="${cls}" data-num="${index}" ${state.answered ? 'disabled' : ''}>${option}</button>`;
        })
        .join('');
      stage.innerHTML = `<div class="word-wrap"><div class="word-card">
        <p class="kicker">Question ${state.index + 1} of 8</p>
        <h2 class="quiz-q">${esc(state.prompt)}</h2>
        <div class="choice-grid choice-grid-two">${choices}</div>
        ${state.answered ? `<div class="quiz-feedback"><p>${esc(state.message)}</p><button type="button" class="btn btn-primary" id="nextNum">${state.lives <= 0 || state.index + 1 >= 8 ? 'See result' : 'Next question'}</button></div>` : ''}
        <p class="mini">Lives: ${state.lives} · Correct: ${state.correct}</p>
      </div></div>`;
      stage
        .querySelectorAll('[data-num]')
        .forEach((node) =>
          node.addEventListener('click', () =>
            answer(state.options[Number(node.getAttribute('data-num'))]),
          ),
        );
      const btn = $('#nextNum');
      if (btn) btn.addEventListener('click', next);
    };

    const reset = () => {
      state = {
        index: 0,
        lives: 3,
        correct: 0,
        answered: false,
        chosen: -1,
        done: false,
        message: '',
        prompt: '',
        answer: 0,
        options: [],
      };
      setScore(0);
      makeQuestion();
      render();
    };

    return {
      reset,
      tick() {},
      onKey(event) {
        if (state.answered && (event.code === 'Space' || event.code === 'Enter')) next();
        if (!state.answered && /^Digit[1-4]$/.test(event.code)) {
          const choice = Number(event.code.slice(-1)) - 1;
          if (choice >= 0 && choice < state.options.length) answer(state.options[choice]);
        }
      },
      onTimeUp() {
        finish(
          score,
          'Time is up. You answered ' + state.correct + ' correctly.',
          state.correct >= 5,
        );
      },
    };
  }

  // __ENGINE_FUNCTIONS__

  describeTime();
  applyPrefs();
  app.style.setProperty('--accent', P[1]);
  app.style.setProperty('--accent2', P[2]);
  engine = createEngine();
  setScoreSilent(0);
  updateTimer();
  if (engine) engine.reset();
  showStartOverlay();
  post('ready', { gameId: game.slug });
  window.setTimeout(() => post('ready', { gameId: game.slug }), 150);
  window.addEventListener('load', () => {
    window.setTimeout(() => post('ready', { gameId: game.slug }), 60);
    window.setTimeout(() => post('ready', { gameId: game.slug }), 500);
  });

  function frame(now) {
    if (!lastFrame) lastFrame = now;
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (running && !paused && !over) {
      if (timeLeft > 0) {
        timeLeft -= dt;
        if (timeLeft <= 0) {
          timeLeft = 0;
          updateTimer();
          if (engine && typeof engine.onTimeUp === 'function') engine.onTimeUp();
          else finish(score, 'Time is up.');
        }
      }
      if (engine && typeof engine.tick === 'function') engine.tick(dt);
      updateTimer();
    }
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);

  // __ENGINE_FUNCTIONS_2__
})();
