/* ============================================
   DRACULAURA'NIN KAZANI — INTERACTIVE MINI-GAME v2
   - Kutusuz, dağınık süzülen 4 özel SVG şişe
   - Gotik Monster High vampir sırıtışı + göz takibi + yutkunma
   - Pürüzsüz 60fps 3D kepçe & girdaplı daire karıştırma
   - Eşit aralıklı 12/12 tam kapanan kalp rünü
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
  const bgCanvas = document.getElementById('bg-canvas');
  const bgCtx = bgCanvas.getContext('2d');

  const stage = document.getElementById('stage');
  const whisperEl = document.getElementById('whisper');
  const flashLayer = document.getElementById('flash-layer');

  const cauldronArea = document.getElementById('cauldron-area');
  const cauldronNeon = document.getElementById('cauldron-neon');
  const pupilLeft = document.getElementById('pupil-left');
  const pupilRight = document.getElementById('pupil-right');
  const eyeLeftOpen = document.getElementById('eye-left-open');
  const eyeRightOpen = document.getElementById('eye-right-open');
  const eyesHappy = document.getElementById('eyes-happy');
  const mouthIdle = document.getElementById('mouth-idle');
  const mouthOpen = document.getElementById('mouth-open');
  const brewC1 = document.getElementById('brew-c1');
  const brewC2 = document.getElementById('brew-c2');
  const brewC3 = document.getElementById('brew-c3');
  const brewVortex = document.getElementById('brew-vortex');
  const brewRipple = document.getElementById('brew-ripple');
  const pourStream = document.getElementById('pour-stream');
  const pourPath = document.getElementById('pour-path');
  const pourCore = document.getElementById('pour-core');

  const introBox = document.getElementById('intro-box');
  const startBtn = document.getElementById('start-btn');
  const floatingBottles = document.getElementById('floating-bottles');
  const bottleEls = Array.from(document.querySelectorAll('.bottle-float'));

  const stirPad = document.getElementById('stir-pad');
  const stirArc = document.getElementById('stir-arc');
  const stirPercent = document.getElementById('stir-percent');
  const stirGuide = document.getElementById('stir-guide');
  const ladleSvg = document.getElementById('ladle-svg');

  const runeOverlay = document.getElementById('rune-overlay');
  const runeCanvas = document.getElementById('rune-canvas');
  const runeCtx = runeCanvas.getContext('2d');
  const runeCounter = document.getElementById('rune-counter');
  const runeHint = document.getElementById('rune-hint');

  const finalStage = document.getElementById('final-stage');
  const sealedCoffin = document.getElementById('sealed-coffin');
  const waxSealBtn = document.getElementById('wax-seal-btn');
  const openedCoffin = document.getElementById('opened-coffin');
  const loveHeartBtn = document.getElementById('love-heart-btn');
  const replayBtn = document.getElementById('replay-btn');

  const soundBtn = document.getElementById('sound-btn');
  const soundOnIcon = document.getElementById('sound-on-icon');
  const soundOffIcon = document.getElementById('sound-off-icon');

  let phase = 0;
  let pouredCount = 0;
  let isBusyPouring = false;
  let isOpeningSeal = false;
  let soundEnabled = true;
  let audioCtx = null;
  let musicInterval = null;
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Elips çevresi (rx=92, ry=30 için ~405; enterStirPhase içinde görünür olunca yeniden ölçülür)
  let stirArcLen = 405;
  stirArc.setAttribute('stroke-dasharray', String(stirArcLen));
  stirArc.setAttribute('stroke-dashoffset', String(stirArcLen));

  /* ============================================
     PROSEDÜREL SPOOKY-CUTE SES MOTORU
     ============================================ */
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  }

  function playTone(freq, dur = 0.9, vol = 0.04, type = 'sine') {
    if (!soundEnabled || !audioCtx || !freq) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  const BOX_NOTES = [
    523.25, 622.25, 783.99, 622.25,
    493.88, 622.25, 783.99, 622.25,
    466.16, 587.33, 698.46, 587.33,
    415.30, 523.25, 622.25, 0
  ];
  let boxStep = 0;

  function startMusicBox() {
    if (musicInterval) return;
    musicInterval = setInterval(() => {
      if (!soundEnabled || !audioCtx) return;
      const n = BOX_NOTES[boxStep];
      if (n) {
        playTone(n, 1.15, 0.028, 'sine');
        playTone(n * 2, 0.65, 0.01, 'triangle');
      }
      boxStep = (boxStep + 1) % BOX_NOTES.length;
    }, 440);
  }

  function sfxClink() {
    playTone(1380, 0.14, 0.04, 'triangle');
    setTimeout(() => playTone(1860, 0.12, 0.025, 'sine'), 45);
  }

  function sfxCorkPop() {
    if (!soundEnabled || !audioCtx) return;
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(680, t + 0.065);
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  function sfxPourAndGulp(step) {
    if (!soundEnabled || !audioCtx) return;
    for (let i = 0; i < 4; i++) {
      setTimeout(() => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        const t = audioCtx.currentTime;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240 + i * 55 + step * 35, t);
        osc.frequency.exponentialRampToValueAtTime(480 + i * 70, t + 0.09);
        g.gain.setValueAtTime(0.06, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.11);
      }, i * 85);
    }
    setTimeout(() => {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      const t = audioCtx.currentTime;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.16);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(g);
      g.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + 0.21);
      playTone(587.33 + step * 80, 0.7, 0.045, 'sine');
    }, 360);
  }

  let lastStirSfx = 0;
  function sfxStirTick(progress) {
    const nowMs = Date.now();
    if (nowMs - lastStirSfx < 120) return;
    lastStirSfx = nowMs;
    playTone(260 + progress * 440, 0.15, 0.03, 'triangle');
  }

  const RUNE_SCALE = [523.25, 587.33, 622.25, 698.46, 783.99, 830.61, 932.33, 1046.5];
  function sfxRuneNode(idx) {
    playTone(RUNE_SCALE[idx % RUNE_SCALE.length], 0.55, 0.055, 'sine');
  }

  function sfxSealCrack() {
    playTone(220, 0.14, 0.08, 'sawtooth');
    [523.25, 622.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => playTone(f, 1.6, 0.055, 'sine'), 90 + i * 80);
    });
  }

  soundBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundBtn.setAttribute('aria-pressed', String(soundEnabled));
    soundOnIcon.classList.toggle('hidden', !soundEnabled);
    soundOffIcon.classList.toggle('hidden', soundEnabled);
    if (soundEnabled) ensureAudio();
  });

  document.addEventListener('visibilitychange', () => {
    if (!audioCtx) return;
    if (document.hidden) {
      if (audioCtx.state === 'running') audioCtx.suspend();
    } else if (soundEnabled && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  });

  /* ============================================
     ARKA PLAN CANVAS: DENGELİ ŞERİTLİ DAĞILIM + PARILTI TOZLARI
     ============================================ */
  let bgItems = [];
  let bgDust = [];
  let darkEyes = [];
  let bgW = window.innerWidth;
  let bgH = window.innerHeight;
  const BG_COLS = 5;

  function resizeBg() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    bgW = window.innerWidth;
    bgH = window.innerHeight;
    bgCanvas.width = Math.round(bgW * dpr);
    bgCanvas.height = Math.round(bgH * dpr);
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeBg();
  window.addEventListener('resize', resizeBg);

  function createBgItem(randY = false, colIdx = null) {
    const col = colIdx !== null ? (colIdx % BG_COLS) : Math.floor(Math.random() * BG_COLS);
    const colW = bgW / BG_COLS;
    const kind = Math.random() < 0.36 ? 'skullette' : 'wingedHeart';
    return {
      col,
      kind,
      x: col * colW + (0.12 + Math.random() * 0.76) * colW,
      y: randY ? Math.random() * bgH : bgH + 30 + Math.random() * 40,
      size: 11 + Math.random() * 10,
      vy: 0.3 + Math.random() * 0.58,
      vx: (Math.random() - 0.5) * 0.28,
      phase: Math.random() * Math.PI * 2,
      phaseSpd: 0.024 + Math.random() * 0.028,
      opacity: 0.18 + Math.random() * 0.32,
      color: Math.random() < 0.72 ? '#ff1483' : '#a855f7'
    };
  }
  function createDust(randY = false) {
    return {
      x: Math.random() * bgW,
      y: randY ? Math.random() * bgH : bgH + 10,
      r: 1 + Math.random() * 1.8,
      vy: 0.16 + Math.random() * 0.3,
      phase: Math.random() * Math.PI * 2,
      color: Math.random() < 0.65 ? '#ff7bc2' : '#c084fc'
    };
  }
  const bgItemCount = prefersReducedMotion ? 10 : (bgW < 540 ? 20 : 25);
  for (let i = 0; i < bgItemCount; i++) bgItems.push(createBgItem(true, i));
  const dustCount = prefersReducedMotion ? 10 : (bgW < 540 ? 26 : 36);
  for (let i = 0; i < dustCount; i++) bgDust.push(createDust(true));

  setInterval(() => {
    if (document.hidden || prefersReducedMotion) return;
    if (darkEyes.length < 2) {
      const leftSide = Math.random() < 0.5;
      darkEyes.push({
        x: bgW * (leftSide ? (0.08 + Math.random() * 0.14) : (0.78 + Math.random() * 0.14)),
        y: bgH * (0.2 + Math.random() * 0.58),
        life: 0,
        maxLife: 170 + Math.random() * 70,
        color: Math.random() < 0.7 ? '#ff1483' : '#c084fc'
      });
    }
  }, 2600);

  function drawWingedHeart(it) {
    const s = it.size;
    const flap = Math.sin(it.phase * 2.6) * 0.35;
    bgCtx.save();
    bgCtx.translate(it.x, it.y);
    bgCtx.globalAlpha = it.opacity;
    bgCtx.shadowColor = it.color;
    bgCtx.shadowBlur = 10;

    bgCtx.fillStyle = '#190b24';
    bgCtx.strokeStyle = it.color;
    bgCtx.lineWidth = 1.1;
    bgCtx.beginPath();
    bgCtx.moveTo(-s * 0.35, 0);
    bgCtx.quadraticCurveTo(-s * 1.1, -s * (0.65 + flap), -s * 1.55, -s * flap);
    bgCtx.quadraticCurveTo(-s * 1.0, s * 0.25, -s * 0.35, s * 0.2);
    bgCtx.closePath();
    bgCtx.fill();
    bgCtx.stroke();

    bgCtx.beginPath();
    bgCtx.moveTo(s * 0.35, 0);
    bgCtx.quadraticCurveTo(s * 1.1, -s * (0.65 + flap), s * 1.55, -s * flap);
    bgCtx.quadraticCurveTo(s * 1.0, s * 0.25, s * 0.35, s * 0.2);
    bgCtx.closePath();
    bgCtx.fill();
    bgCtx.stroke();

    const hs = s / 14;
    bgCtx.fillStyle = it.color;
    bgCtx.beginPath();
    bgCtx.moveTo(0, -hs * 3);
    bgCtx.bezierCurveTo(-hs * 7, -hs * 11, -hs * 13, -hs * 1, 0, hs * 8.5);
    bgCtx.bezierCurveTo(hs * 13, -hs * 1, hs * 7, -hs * 11, 0, -hs * 3);
    bgCtx.closePath();
    bgCtx.fill();
    bgCtx.restore();
  }

  function drawSkullette(it) {
    const s = it.size * 0.72;
    bgCtx.save();
    bgCtx.translate(it.x, it.y);
    bgCtx.rotate(Math.sin(it.phase) * 0.18);
    bgCtx.globalAlpha = it.opacity;
    bgCtx.shadowColor = '#ff1483';
    bgCtx.shadowBlur = 8;

    bgCtx.fillStyle = '#f9eef6';
    bgCtx.beginPath();
    bgCtx.arc(0, 0, s * 0.78, 0, Math.PI * 2);
    bgCtx.fill();
    bgCtx.fillRect(-s * 0.38, s * 0.48, s * 0.76, s * 0.36);

    bgCtx.fillStyle = '#09040e';
    bgCtx.beginPath();
    bgCtx.arc(-s * 0.28, s * 0.05, s * 0.18, 0, Math.PI * 2);
    bgCtx.arc(s * 0.28, s * 0.05, s * 0.18, 0, Math.PI * 2);
    bgCtx.fill();

    bgCtx.fillStyle = '#ff1483';
    bgCtx.beginPath();
    bgCtx.moveTo(0, -s * 0.78);
    bgCtx.lineTo(-s * 0.72, -s * 1.18);
    bgCtx.lineTo(-s * 0.58, -s * 0.52);
    bgCtx.closePath();
    bgCtx.moveTo(0, -s * 0.78);
    bgCtx.lineTo(s * 0.72, -s * 1.18);
    bgCtx.lineTo(s * 0.58, -s * 0.52);
    bgCtx.closePath();
    bgCtx.fill();
    bgCtx.restore();
  }

  function loopBg() {
    if (!document.hidden) {
      bgCtx.clearRect(0, 0, bgW, bgH);
      const speedMult = prefersReducedMotion ? 0.2 : (phase === 4 ? 0.45 : 1);

      darkEyes = darkEyes.filter((eye) => {
        eye.life++;
        const t = eye.life / eye.maxLife;
        let a = t < 0.2 ? t / 0.2 : t > 0.8 ? (1 - t) / 0.2 : 1;
        if (t > 0.47 && t < 0.53) a *= 0.08;
        bgCtx.save();
        bgCtx.globalAlpha = a * (phase === 4 ? 0.22 : 0.42);
        bgCtx.fillStyle = eye.color;
        bgCtx.shadowColor = eye.color;
        bgCtx.shadowBlur = 8;
        bgCtx.beginPath();
        bgCtx.ellipse(eye.x - 8, eye.y, 4.2, 2.5, 0, 0, Math.PI * 2);
        bgCtx.ellipse(eye.x + 8, eye.y, 4.2, 2.5, 0, 0, Math.PI * 2);
        bgCtx.fill();
        bgCtx.restore();
        return eye.life < eye.maxLife;
      });

      // İnce parıltı tozları (ölü bölgeleri dengeler)
      for (let i = 0; i < bgDust.length; i++) {
        const d = bgDust[i];
        d.y -= d.vy * speedMult;
        d.phase += 0.04 * speedMult;
        if (d.y < -10) {
          bgDust[i] = createDust(false);
        } else {
          bgCtx.save();
          bgCtx.globalAlpha = (0.14 + (Math.sin(d.phase) * 0.5 + 0.5) * 0.18) * (phase === 4 ? 0.7 : 1);
          bgCtx.fillStyle = d.color;
          bgCtx.beginPath();
          bgCtx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          bgCtx.fill();
          bgCtx.restore();
        }
      }

      for (let i = 0; i < bgItems.length; i++) {
        const it = bgItems[i];
        it.y -= it.vy * speedMult;
        it.phase += it.phaseSpd * speedMult;
        it.x += (it.vx + Math.sin(it.phase) * 0.38) * speedMult;
        if (it.y < -40 || it.x < -50 || it.x > bgW + 50) {
          bgItems[i] = createBgItem(false, it.col);
        } else if (it.kind === 'skullette') {
          drawSkullette(it);
        } else {
          drawWingedHeart(it);
        }
      }
    }
    requestAnimationFrame(loopBg);
  }
  loopBg();

  function spawnBurst(x, y, count = 18, color = '#ff1483') {
    const palette = [color, '#ff7bc2', '#a855f7', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const dot = document.createElement('span');
      dot.className = 'burst-dot';
      const angle = (Math.PI * 2 / count) * i + (Math.random() - 0.5) * 0.4;
      const dist = 36 + Math.random() * 88;
      const sz = 5 + Math.random() * 7;
      const col = palette[Math.floor(Math.random() * palette.length)];
      dot.style.cssText = `
        left:${x}px; top:${y}px;
        width:${sz}px; height:${sz}px;
        background:${col};
        box-shadow:0 0 12px ${col};
        --bx:${Math.cos(angle) * dist}px;
        --by:${Math.sin(angle) * dist}px;
      `;
      document.body.appendChild(dot);
      setTimeout(() => dot.remove(), 980);
    }
  }

  function setWhisper(text) {
    whisperEl.style.opacity = '0';
    setTimeout(() => {
      whisperEl.textContent = text;
      whisperEl.style.opacity = '1';
    }, 150);
  }

  /* ============================================
     CANLI KAZAN RIG: GÖZ TAKİBİ + KIRPMA + AĞIZ + YUTKUNMA
     ============================================ */
  function lookAtPoint(clientX, clientY) {
    const rect = cauldronArea.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height * 0.55;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const angle = Math.atan2(dy, dx);
    const dist = Math.min(4.2, Math.hypot(dx, dy) / 38);
    const ox = Math.cos(angle) * dist;
    const oy = Math.sin(angle) * dist;
    pupilLeft.setAttribute('transform', `translate(${ox.toFixed(2)}, ${oy.toFixed(2)})`);
    pupilRight.setAttribute('transform', `translate(${ox.toFixed(2)}, ${oy.toFixed(2)})`);
  }

  window.addEventListener('pointermove', (e) => {
    lookAtPoint(e.clientX, e.clientY);
  }, { passive: true });

  function scheduleBlink() {
    setTimeout(() => {
      if (eyesHappy.getAttribute('opacity') === '0') {
        cauldronArea.classList.add('blink');
        setTimeout(() => cauldronArea.classList.remove('blink'), 130);
      }
      scheduleBlink();
    }, 2600 + Math.random() * 2800);
  }
  scheduleBlink();

  function setMouthAnticipation(isOpen) {
    mouthIdle.setAttribute('opacity', isOpen ? '0' : '1');
    mouthOpen.setAttribute('opacity', isOpen ? '1' : '0');
  }

  function triggerGulpAndHappy() {
    setMouthAnticipation(false);
    cauldronArea.classList.remove('gulp');
    void cauldronArea.offsetWidth;
    cauldronArea.classList.add('gulp');

    eyeLeftOpen.setAttribute('opacity', '0');
    eyeRightOpen.setAttribute('opacity', '0');
    eyesHappy.setAttribute('opacity', '1');

    setTimeout(() => {
      eyeLeftOpen.setAttribute('opacity', '1');
      eyeRightOpen.setAttribute('opacity', '1');
      eyesHappy.setAttribute('opacity', '0');
    }, 850);
  }

  /* ============================================
     PHASE 0 → PHASE 1: BAŞLA
     ============================================ */
  startBtn.addEventListener('click', () => {
    ensureAudio();
    startMusicBox();
    sfxClink();

    const r = startBtn.getBoundingClientRect();
    spawnBurst(r.left + r.width / 2, r.top + r.height / 2, 18);

    phase = 1;
    introBox.classList.add('hidden');
    floatingBottles.classList.remove('hidden');
    setWhisper('Etrafta süzülen 4 şişeyi tutup kazanın ağzına dök…');
  });

  /* ============================================
     PHASE 1: KUTUSUZ SÜZÜLEN ŞİŞELERİ SÜRÜKLE-DÖK
     ============================================ */
  function isNearCauldronRim(x, y) {
    const r = cauldronArea.getBoundingClientRect();
    const rimX = r.left + r.width / 2;
    const rimY = r.top + r.height * 0.36;
    return Math.hypot(x - rimX, y - rimY) < 125;
  }

  bottleEls.forEach((el) => {
    let dragging = false;
    let startX = 0, startY = 0;
    let lastDx = 0, lastDy = 0;

    el.addEventListener('pointerdown', (e) => {
      if (phase !== 1 || isBusyPouring || el.classList.contains('used')) return;
      ensureAudio();
      sfxClink();

      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      lastDx = 0;
      lastDy = 0;
      el.classList.add('dragging');
      el.setPointerCapture(e.pointerId);
    });

    el.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      lastDx = e.clientX - startX;
      lastDy = e.clientY - startY;
      const near = isNearCauldronRim(e.clientX, e.clientY);
      const tilt = near ? -34 : Math.max(-20, Math.min(20, lastDx * 0.1));
      el.style.transform = `translate(${lastDx}px, ${lastDy}px) rotate(${tilt}deg) scale(1.16)`;

      lookAtPoint(e.clientX, e.clientY);
      setMouthAnticipation(near);
    });

    function finishDrag(e) {
      if (!dragging) return;
      dragging = false;
      el.classList.remove('dragging');
      setMouthAnticipation(false);

      if (isNearCauldronRim(e.clientX, e.clientY)) {
        pourBottleIntoCauldron(el, lastDx, lastDy);
      } else {
        el.style.transform = '';
      }
    }

    el.addEventListener('pointerup', finishDrag);
    el.addEventListener('pointercancel', finishDrag);
  });

  function triggerBrewRipple(color = '#ffffff') {
    brewRipple.setAttribute('stroke', color);
    brewRipple.classList.remove('ping');
    void brewRipple.offsetWidth;
    brewRipple.classList.add('ping');
  }

  function spawnPotionSteam(color1, color2, count = 5, tall = false) {
    const r = cauldronArea.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height * 0.33;
    for (let i = 0; i < count; i++) {
      const puff = document.createElement('span');
      puff.className = 'potion-steam';
      const sz = (tall ? 34 : 24) + Math.random() * (tall ? 30 : 22);
      const col = i % 2 === 0 ? color1 : color2;
      const sx = (Math.random() - 0.5) * (tall ? 96 : 70);
      const sy = -(tall ? 130 + Math.random() * 110 : 72 + Math.random() * 58);
      const sd = (tall ? 1.15 : 0.95) + Math.random() * 0.35;
      puff.style.cssText = `
        left:${cx + (Math.random() - 0.5) * 44}px;
        top:${cy}px;
        width:${sz}px; height:${sz}px;
        background:radial-gradient(circle, ${col} 0%, transparent 72%);
        --sx:${sx.toFixed(1)}px;
        --sy:${sy.toFixed(1)}px;
        --sd:${sd.toFixed(2)}s;
      `;
      document.body.appendChild(puff);
      setTimeout(() => puff.remove(), Math.round(sd * 1000) + 60);
    }
  }

  function pourBottleIntoCauldron(el, curDx, curDy) {
    isBusyPouring = true;
    el.classList.add('pouring');

    const cRect = cauldronArea.getBoundingClientRect();
    const bRect = el.getBoundingClientRect();
    const targetX = cRect.left + cRect.width / 2 + 24;
    const targetY = cRect.top + 8;
    const finalDx = curDx + (targetX - (bRect.left + bRect.width / 2));
    const finalDy = curDy + (targetY - (bRect.top + bRect.height / 2));

    el.style.transition = 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)';
    el.style.transform = `translate(${finalDx.toFixed(1)}px, ${finalDy.toFixed(1)}px) rotate(-62deg) scale(1.16)`;

    const col1 = el.dataset.color;
    const col2 = el.dataset.color2;
    pourPath.setAttribute('stroke', col1);
    pourCore.setAttribute('stroke', col2);

    setMouthAnticipation(true);

    // 1) Mantar tıpa fırlasın
    setTimeout(() => {
      el.classList.add('pop-cork');
      sfxCorkPop();
    }, 100);

    // 2) Sıvı aksın, şişe boşalsın, kazan buhar & dalga çıkarsın
    setTimeout(() => {
      pourStream.classList.add('active');
      el.classList.add('draining');
      sfxPourAndGulp(pouredCount + 1);
      triggerBrewRipple(col2);
      spawnPotionSteam(col1, col2, 5, false);
      spawnBurst(cRect.left + cRect.width / 2, cRect.top + 86, 14, col1);

      brewC1.setAttribute('stop-color', col1);
      brewC2.setAttribute('stop-color', col2);
      brewC3.setAttribute('stop-color', (pouredCount + 1) % 2 === 0 ? '#a855f7' : '#ff1483');
    }, 230);

    // 3) Dökme bitsin, kazan yutkunsun
    setTimeout(() => {
      pourStream.classList.remove('active');
      el.style.transition = '';
      el.style.transform = '';
      el.classList.remove('pouring');
      el.classList.add('used');

      pouredCount++;
      triggerGulpAndHappy();
      cauldronNeon.style.transform = `scale(${1 + pouredCount * 0.06})`;

      setWhisper(el.dataset.whisper);
      isBusyPouring = false;

      if (pouredCount >= 4) {
        // 4. şişeden sonra kazanda kısa bir kabarma & buhar dalgası, sonra kepçe dalışı
        setTimeout(() => {
          cauldronArea.classList.add('surging');
          spawnPotionSteam('#ff1483', '#c084fc', 7, true);
          triggerBrewRipple('#ff7bc2');
          setTimeout(() => {
            cauldronArea.classList.remove('surging');
            enterStirPhase();
          }, 520);
        }, 650);
      }
    }, 960);
  }

  /* ============================================
     PHASE 2: PÜRÜZSÜZ 60FPS 3D KEPÇE & GİRDAP KARIŞTIRMA
     ============================================ */
  let stirActive = false;
  let lastAngle = null;
  let targetProgress = 0;
  let smoothProgress = 0;
  let ladleAngle = 0;
  let angularVelocity = 0;
  let vortexDeg = 0;
  let stirRaf = null;
  const TARGET_RAD = Math.PI * 5.0; // ~2.5 tam tur

  function updateLadlePose() {
    const orbitX = Math.cos(ladleAngle) * 46;
    const orbitY = Math.sin(ladleAngle) * 14;
    const tilt = Math.cos(ladleAngle) * 22;
    const depthScale = 0.9 + Math.sin(ladleAngle) * 0.12;
    ladleSvg.style.transform =
      `translate(calc(-50% + ${orbitX.toFixed(1)}px), ${orbitY.toFixed(1)}px) rotate(${tilt.toFixed(1)}deg) scale(${depthScale.toFixed(3)})`;
  }

  function enterStirPhase() {
    phase = 2;
    targetProgress = 0;
    smoothProgress = 0;
    ladleAngle = Math.PI * 0.34;
    angularVelocity = 0;
    floatingBottles.classList.add('hidden');
    stirPad.classList.remove('hidden', 'fading');
    stirPad.style.opacity = '0';
    stirGuide.classList.remove('hidden');
    ladleSvg.classList.remove('hidden', 'exiting');

    // Kepçe yukarıdan süzülerek kazanın içine dalsın
    ladleSvg.classList.add('entering');
    ladleSvg.style.opacity = '0';
    ladleSvg.style.transform = 'translate(calc(-50% + 22px), -110px) rotate(12deg) scale(0.95)';

    // Görünür olduktan sonra gerçek SVG çevre uzunluğunu ölç (iOS Safari güvenli)
    const measured = stirArc.getTotalLength ? stirArc.getTotalLength() : 0;
    if (measured > 50) stirArcLen = measured;
    stirArc.setAttribute('stroke-dasharray', String(stirArcLen));
    stirArc.setAttribute('stroke-dashoffset', String(stirArcLen));

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        ladleSvg.style.opacity = '1';
        updateLadlePose();
      });
    });

    setTimeout(() => {
      ladleSvg.classList.remove('entering');
      triggerBrewRipple('#ff7bc2');
      spawnPotionSteam('#ff1483', '#ff7bc2', 3, false);
      stirPad.style.opacity = '1';
    }, 460);

    stirPercent.textContent = '0%';
    setWhisper('Tüm özler birleşti… kazan şimdi senin elini bekliyor.');
    startStirLoop();
  }

  function transitionToRunePhase() {
    phase = 2.5; // ara geçiş durumu
    stirActive = false;
    cauldronArea.classList.remove('hot');
    cauldronArea.classList.add('surging');

    // Kepçe yukarı çekilip kaybolsun, karıştırma halkası solsun
    stirPad.classList.add('fading');
    stirGuide.classList.add('hidden');
    ladleSvg.classList.add('exiting');
    ladleSvg.style.transform = 'translate(-50%, -120px) rotate(-14deg) scale(0.85)';

    const r = cauldronArea.getBoundingClientRect();
    spawnBurst(r.left + r.width / 2, r.top + 88, 26, '#ff1483');
    triggerBrewRipple('#ffffff');
    spawnPotionSteam('#ff1483', '#c084fc', 8, true);
    setWhisper('İksir kıvamına geldi… dumanın içinden büyü yükseliyor!');

    setTimeout(() => {
      spawnPotionSteam('#ff7bc2', '#a855f7', 6, true);
    }, 260);

    setTimeout(() => {
      cauldronArea.classList.remove('surging');
      ladleSvg.classList.remove('exiting');
      stirPad.classList.remove('fading');
      stirPad.style.opacity = '';
      enterRunePhase();
    }, 820);
  }

  function startStirLoop() {
    if (stirRaf) cancelAnimationFrame(stirRaf);
    function tick() {
      if (phase !== 2) return;
      // Pürüzsüz ilerleme yumuşatma (lerp)
      smoothProgress += (targetProgress - smoothProgress) * 0.18;
      if (Math.abs(targetProgress - smoothProgress) < 0.001) smoothProgress = targetProgress;

      // Kepçe 3D yörüngede dönmeye devam etsin (ataletli)
      angularVelocity *= 0.9;
      ladleAngle += angularVelocity;
      updateLadlePose();

      // Girdap 3D perspektif düzlemi içinde takla atmadan akıcı dönsün
      vortexDeg = (vortexDeg + Math.abs(angularVelocity) * 140 + 1.1 + smoothProgress * 4.0) % 360;
      brewVortex.setAttribute('transform', `rotate(${vortexDeg.toFixed(1)})`);
      brewVortex.setAttribute('opacity', String(0.55 + smoothProgress * 0.45));

      const pctInt = Math.min(100, Math.round(smoothProgress * 100));
      stirPercent.textContent = `${pctInt}%`;
      stirArc.setAttribute('stroke-dashoffset', String(stirArcLen * (1 - smoothProgress)));

      if (smoothProgress >= 0.995) {
        transitionToRunePhase();
        return;
      }

      stirRaf = requestAnimationFrame(tick);
    }
    stirRaf = requestAnimationFrame(tick);
  }

  function getStirAngle(clientX, clientY) {
    const r = cauldronArea.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height * 0.36;
    return Math.atan2(clientY - cy, clientX - cx);
  }

  stirPad.addEventListener('pointerdown', (e) => {
    if (phase !== 2) return;
    ensureAudio();
    stirActive = true;
    lastAngle = getStirAngle(e.clientX, e.clientY);
    ladleAngle = lastAngle;
    stirPad.setPointerCapture(e.pointerId);
  });

  stirPad.addEventListener('pointermove', (e) => {
    if (!stirActive || phase !== 2) return;
    const angle = getStirAngle(e.clientX, e.clientY);
    let delta = angle - lastAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    lastAngle = angle;

    if (Math.abs(delta) < 1.8) {
      ladleAngle = angle;
      angularVelocity = delta * 0.45;
      targetProgress = Math.min(1, targetProgress + Math.abs(delta) / TARGET_RAD);
      sfxStirTick(targetProgress);
      if (targetProgress > 0.65) cauldronArea.classList.add('hot');
    }
  });

  function stopStir() {
    stirActive = false;
    lastAngle = null;
  }
  stirPad.addEventListener('pointerup', stopStir);
  stirPad.addEventListener('pointercancel', stopStir);

  /* ============================================
     PHASE 3: EŞİT ARALIKLI 12/12 KALP RÜNÜ (MİNİ OYUN B)
     ============================================ */
  let heartCurve = [];
  let runeNodes = [];
  let litSet = new Set();
  let trailStrokes = [];
  let isDrawingRune = false;
  let runeDone = false;
  let runeSealing = false;
  let runeSealStart = 0;
  let pulsePhase = 0;
  let runeRaf = null;

  // Parametrik kalbi önce 360 noktada yüksek çözünürlükle örnekle, sonra EŞİT YAY UZUNLUĞUNA göre 12 düğüm seç
  function buildEqualSpacedHeart() {
    const dense = [];
    const N = 360;
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      dense.push({ x: 170 + hx * 7.4, y: 178 + hy * 7.4 });
    }
    heartCurve = dense;

    // Toplam yay uzunluğunu hesapla
    const cumLen = [0];
    for (let i = 1; i < dense.length; i++) {
      cumLen.push(cumLen[i - 1] + Math.hypot(dense[i].x - dense[i - 1].x, dense[i].y - dense[i - 1].y));
    }
    const totalLen = cumLen[cumLen.length - 1];

    // 12 eşit aralıklı nokta (köşelerde yığılma yok!)
    const NODE_COUNT = 12;
    runeNodes = [];
    for (let k = 0; k < NODE_COUNT; k++) {
      const target = (k / NODE_COUNT) * totalLen;
      let idx = 0;
      while (idx < cumLen.length - 1 && cumLen[idx] < target) idx++;
      runeNodes.push(dense[idx]);
    }
  }

  function setupRuneCanvasDpr() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    runeCanvas.width = Math.round(340 * dpr);
    runeCanvas.height = Math.round(340 * dpr);
    runeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function enterRunePhase() {
    phase = 3;
    runeDone = false;
    runeSealing = false;
    litSet.clear();
    trailStrokes = [];
    setupRuneCanvasDpr();
    buildEqualSpacedHeart();

    stirPad.classList.add('hidden');
    stirGuide.classList.add('hidden');
    ladleSvg.classList.add('hidden');
    runeOverlay.classList.remove('hidden');
    runeCounter.textContent = `0 / ${runeNodes.length}`;
    runeHint.textContent = 'Parlayan noktaların tamamından geçerek kalbi kapat';
    startRuneLoop();
  }

  function startRuneLoop() {
    if (runeRaf) cancelAnimationFrame(runeRaf);
    function tick() {
      if (phase !== 3) return;
      pulsePhase += 0.08;
      drawRuneCanvas();
      runeRaf = requestAnimationFrame(tick);
    }
    runeRaf = requestAnimationFrame(tick);
  }

  function drawRuneCanvas() {
    runeCtx.clearRect(0, 0, 340, 340);

    // Pürüzsüz kesikli rehber kalp
    runeCtx.save();
    runeCtx.beginPath();
    heartCurve.forEach((p, idx) => {
      if (idx === 0) runeCtx.moveTo(p.x, p.y);
      else runeCtx.lineTo(p.x, p.y);
    });
    runeCtx.closePath();
    runeCtx.strokeStyle = 'rgba(255, 123, 194, 0.34)';
    runeCtx.lineWidth = 3;
    runeCtx.setLineDash([7, 7]);
    runeCtx.stroke();
    runeCtx.restore();

    // Kullanıcının çizdiği neon büyü izi
    trailStrokes.forEach((pts) => {
      if (pts.length < 2) return;
      runeCtx.save();
      runeCtx.beginPath();
      runeCtx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) runeCtx.lineTo(pts[i].x, pts[i].y);
      runeCtx.strokeStyle = '#ff1483';
      runeCtx.lineWidth = 7.5;
      runeCtx.lineCap = 'round';
      runeCtx.lineJoin = 'round';
      runeCtx.shadowColor = '#ff1483';
      runeCtx.shadowBlur = 18;
      runeCtx.stroke();

      runeCtx.strokeStyle = '#ffe3f2';
      runeCtx.lineWidth = 2.6;
      runeCtx.stroke();
      runeCtx.restore();
    });

    // 12 eşit aralıklı kontrol noktası (yanmayanlara hafif nabız halkası)
    runeNodes.forEach((p, idx) => {
      const lit = litSet.has(idx);
      runeCtx.save();

      if (!lit) {
        const isStartGuide = idx === 0 && litSet.size === 0;
        const ringR = (isStartGuide ? 14 : 11) + Math.sin(pulsePhase + idx * 0.5) * 3;
        runeCtx.beginPath();
        runeCtx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
        runeCtx.strokeStyle = isStartGuide ? 'rgba(255, 214, 236, 0.85)' : 'rgba(255, 20, 131, 0.45)';
        runeCtx.lineWidth = isStartGuide ? 2.2 : 1.6;
        runeCtx.stroke();
      }

      runeCtx.beginPath();
      runeCtx.arc(p.x, p.y, lit ? (runeSealing ? 9.5 : 8) : 5.5, 0, Math.PI * 2);
      runeCtx.fillStyle = lit ? '#ffffff' : '#ff4da6';
      runeCtx.shadowColor = lit ? '#ff1483' : '#a855f7';
      runeCtx.shadowBlur = lit ? (runeSealing ? 28 : 20) : 10;
      runeCtx.fill();
      runeCtx.restore();
    });

    // Rün tamamlandığında: kusursuz birleşen ve parlayan tam neon kalp!
    if (runeSealing) {
      const elapsed = Math.min(1, (performance.now() - runeSealStart) / 680);
      const scale = 1 + Math.sin(elapsed * Math.PI) * 0.1;
      runeCtx.save();
      runeCtx.translate(170, 178);
      runeCtx.scale(scale, scale);
      runeCtx.translate(-170, -178);

      runeCtx.beginPath();
      heartCurve.forEach((p, idx) => {
        if (idx === 0) runeCtx.moveTo(p.x, p.y);
        else runeCtx.lineTo(p.x, p.y);
      });
      runeCtx.closePath();

      runeCtx.globalAlpha = Math.min(1, elapsed * 1.6);
      runeCtx.strokeStyle = '#ff1483';
      runeCtx.lineWidth = 11 + elapsed * 4;
      runeCtx.shadowColor = '#ff1483';
      runeCtx.shadowBlur = 32;
      runeCtx.stroke();

      runeCtx.strokeStyle = '#ffffff';
      runeCtx.lineWidth = 3.8;
      runeCtx.shadowColor = '#ffd6ec';
      runeCtx.shadowBlur = 18;
      runeCtx.stroke();
      runeCtx.restore();
    }
  }

  function getRuneCoords(e) {
    const r = runeCanvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * 340,
      y: ((e.clientY - r.top) / r.height) * 340
    };
  }

  function handleRunePoint(e) {
    if (runeDone) return;
    const pt = getRuneCoords(e);
    const activeStroke = trailStrokes[trailStrokes.length - 1];
    if (activeStroke) {
      activeStroke.push(pt);
      if (activeStroke.length > 320) activeStroke.shift();
    }

    let newlyLit = false;
    const canvasRect = runeCanvas.getBoundingClientRect();
    runeNodes.forEach((node, idx) => {
      if (!litSet.has(idx) && Math.hypot(pt.x - node.x, pt.y - node.y) < 34) {
        litSet.add(idx);
        sfxRuneNode(litSet.size);
        spawnBurst(
          canvasRect.left + (node.x / 340) * canvasRect.width,
          canvasRect.top + (node.y / 340) * canvasRect.height,
          6,
          '#ff7bc2'
        );
        newlyLit = true;
      }
    });

    if (newlyLit) {
      runeCounter.textContent = `${litSet.size} / ${runeNodes.length}`;
    }

    // %100 — tüm 12 nokta tamamlanınca önce kusursuz kalbe birleşip parlasın!
    if (litSet.size >= runeNodes.length) {
      runeDone = true;
      runeSealing = true;
      runeSealStart = performance.now();
      isDrawingRune = false;
      runeHint.textContent = 'Kalp rünü birleşti ve mühürlendi!';
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        setTimeout(() => playTone(f, 0.9, 0.05, 'sine'), i * 70);
      });
      const cr = runeCanvas.getBoundingClientRect();
      spawnBurst(cr.left + cr.width / 2, cr.top + cr.height / 2, 24, '#ffd6ec');
      setTimeout(completeRitual, 760);
    }
  }

  runeCanvas.addEventListener('pointerdown', (e) => {
    if (phase !== 3 || runeDone) return;
    ensureAudio();
    isDrawingRune = true;
    trailStrokes.push([]);
    runeCanvas.setPointerCapture(e.pointerId);
    handleRunePoint(e);
  });
  runeCanvas.addEventListener('pointermove', (e) => {
    if (!isDrawingRune || phase !== 3) return;
    handleRunePoint(e);
  });
  runeCanvas.addEventListener('pointerup', () => { isDrawingRune = false; });
  runeCanvas.addEventListener('pointercancel', () => { isDrawingRune = false; });

  /* ============================================
     PHASE 3 → PHASE 4: PATLAMA & MÜHÜRLÜ TABUT-ZARF
     ============================================ */
  function completeRitual() {
    phase = 4;
    if (runeRaf) cancelAnimationFrame(runeRaf);
    sfxSealCrack();
    spawnBurst(window.innerWidth / 2, window.innerHeight / 2, 36, '#ff1483');
    flashLayer.classList.add('boom');

    setTimeout(() => {
      runeOverlay.classList.add('hidden');
      stage.classList.add('leaving');

      setTimeout(() => {
        stage.classList.add('hidden');
        finalStage.classList.remove('hidden');
        finalStage.setAttribute('aria-hidden', 'false');
        sealedCoffin.classList.remove('hidden', 'cracking');
        waxSealBtn.classList.remove('cracking', 'split');
        openedCoffin.classList.add('hidden');
        isOpeningSeal = false;
        flashLayer.classList.remove('boom');
        window.scrollTo(0, 0);
      }, 320);
    }, 280);
  }

  waxSealBtn.addEventListener('click', () => {
    if (isOpeningSeal) return;
    isOpeningSeal = true;
    ensureAudio();
    sfxSealCrack();
    const r = waxSealBtn.getBoundingClientRect();
    const sx = r.left + r.width / 2;
    const sy = r.top + r.height / 2;

    // 1. Aşama: Mühür titrer ve ortadan parlayan çatlak çizilir
    waxSealBtn.classList.add('cracking');
    spawnBurst(sx, sy, 14, '#ffffff');

    // 2. Aşama: Mühür iki parçaya ayrılıp dağılır + pembe balmumu parçacıkları uçar
    setTimeout(() => {
      waxSealBtn.classList.add('split');
      spawnBurst(sx, sy, 32, '#ff1483');
    }, 200);

    // 3. Aşama: İki kanatlı 3D tabut kapağı yana açılır, içeriden sıcak ışık sızar
    setTimeout(() => {
      sealedCoffin.classList.add('doors-open');
    }, 400);

    // 4. Aşama: Tabut kapağı çözülüp mektup öne yükselir
    setTimeout(() => {
      sealedCoffin.classList.add('cracking');
    }, 780);

    setTimeout(() => {
      sealedCoffin.classList.add('hidden');
      sealedCoffin.classList.remove('cracking', 'doors-open');
      waxSealBtn.classList.remove('cracking', 'split');
      openedCoffin.classList.remove('hidden');
      window.scrollTo(0, 0);

      // Sürpriz cümle açılınca minik kıvılcım
      setTimeout(() => {
        const punch = document.getElementById('punchline');
        if (punch && !openedCoffin.classList.contains('hidden')) {
          const pr = punch.getBoundingClientRect();
          spawnBurst(pr.left + pr.width / 2, pr.top + pr.height / 2, 10, '#ff7bc2');
        }
      }, 980);
    }, 1140);
  });

  if (loveHeartBtn) {
    loveHeartBtn.addEventListener('click', () => {
      ensureAudio();
      playTone(783.99, 0.55, 0.045, 'sine');
      setTimeout(() => playTone(1046.5, 0.65, 0.04, 'sine'), 80);
      const r = loveHeartBtn.getBoundingClientRect();
      spawnBurst(r.left + r.width / 2, r.top + r.height / 2, 20, '#ff1483');
    });
  }

  /* ========== TEKRAR OYNA ========== */
  replayBtn.addEventListener('click', () => {
    phase = 0;
    pouredCount = 0;
    isBusyPouring = false;
    isOpeningSeal = false;
    runeSealing = false;
    targetProgress = 0;
    smoothProgress = 0;
    vortexDeg = 0;
    if (stirRaf) cancelAnimationFrame(stirRaf);
    if (runeRaf) cancelAnimationFrame(runeRaf);

    bottleEls.forEach((el) => {
      el.classList.remove('used', 'dragging', 'pouring', 'pop-cork', 'draining');
      el.style.transform = '';
      el.style.transition = '';
    });
    brewC1.setAttribute('stop-color', '#ff1483');
    brewC2.setAttribute('stop-color', '#ff7bc2');
    brewC3.setAttribute('stop-color', '#a855f7');
    brewVortex.setAttribute('transform', 'rotate(0)');
    brewVortex.setAttribute('opacity', '0.58');
    brewRipple.classList.remove('ping');
    cauldronNeon.style.transform = '';
    ladleSvg.style.transform = '';
    ladleSvg.style.opacity = '';
    ladleSvg.classList.remove('entering', 'exiting');
    cauldronArea.classList.remove('hot', 'gulp', 'blink', 'surging');
    pourStream.classList.remove('active');
    setMouthAnticipation(false);
    eyeLeftOpen.setAttribute('opacity', '1');
    eyeRightOpen.setAttribute('opacity', '1');
    eyesHappy.setAttribute('opacity', '0');

    finalStage.classList.add('hidden');
    finalStage.setAttribute('aria-hidden', 'true');
    sealedCoffin.classList.remove('hidden', 'cracking', 'doors-open');
    waxSealBtn.classList.remove('cracking', 'split');
    openedCoffin.classList.add('hidden');
    stage.classList.remove('hidden', 'leaving');
    introBox.classList.remove('hidden');
    floatingBottles.classList.add('hidden');
    stirPad.classList.add('hidden', 'fading');
    stirPad.style.opacity = '';
    stirGuide.classList.add('hidden');
    ladleSvg.classList.add('hidden');
    runeOverlay.classList.add('hidden');
    setWhisper('karanlıkta bir şey fokurduyor…');
    window.scrollTo(0, 0);
  });
});
