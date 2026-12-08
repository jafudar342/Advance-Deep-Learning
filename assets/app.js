/**
 * Jafar's Deep Notes — Shared Textbook & Hub Runtime
 * - Persistent Obsidian Dark / Crisp Light Theme Toggle (localStorage: 'jdn-theme')
 * - Global Ctrl+K / 🔍 Search Modal across all 27 Chapters & Papers
 * - Live Study Timer (auto-start, Pause/Resume, Reset, auto-pause on tab switch)
 * - Reading Progress Bar
 * - One-Click Copy-Code Buttons
 * - Active TOC Scroll Spy
 * - Interactive Glossary Tooltips (with viewport clamping)
 * - KaTeX Auto-Render Initialization
 */

(function () {
  'use strict';

  /* ========================================================================
     1. Full-UI 4-Theme Engine, Loadout Deck, Web Audio FX & Easter Eggs
     ======================================================================== */
  const THEME_KEY = 'jdn-theme';
  const HUD_KEY = 'jdn-hud';
  const SFX_KEY = 'jdn-sfx';
  const OPTIC_KEY = 'jdn-mw-optic';
  const THEMES = ['dark', 'light', 'cyberpunk', 'mw'];
  const MW_RETICLE_SVG =
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">' +
      '<circle cx="8" cy="8" r="5" />' +
      '<line x1="8" y1="1.2" x2="8" y2="4.2" />' +
      '<line x1="8" y1="11.8" x2="8" y2="14.8" />' +
      '<line x1="1.2" y1="8" x2="4.2" y2="8" />' +
      '<line x1="11.8" y1="8" x2="14.8" y2="8" />' +
      '<circle cx="8" cy="8" r="1" fill="currentColor" stroke="none" />' +
    '</svg>';

  const THEME_META = {
    dark:      { idx: 0, icon: '🌙',           short: 'Obsidian', label: 'Obsidian Dark',           sub: 'Editorial Dark',   preview: 'tp-dark',  toast: '// OBSIDIAN DARK' },
    light:     { idx: 1, icon: '☀️',           short: 'Daylight', label: 'Daylight Light',          sub: 'Crisp Academic',   preview: 'tp-light', toast: '// DAYLIGHT MODE' },
    cyberpunk: { idx: 2, icon: '⚡',           short: '2077',     label: 'Night City 2077',         sub: 'Kiroshi OS HUD',   preview: 'tp-cyber', toast: '// NETLINK: NIGHT CITY 2077' },
    mw:        { idx: 3, icon: MW_RETICLE_SVG, short: 'TF-141',   label: 'Modern Warfare (TF-141)', sub: 'Tactical + UAV',   preview: 'tp-mw',    toast: '// BRAVO SIX, GOING DARK · TF-141' }
  };

  function getPref(key, fallback) {
    try { return localStorage.getItem(key) || fallback; } catch (_) { return fallback; }
  }
  function setPref(key, val) {
    try { localStorage.setItem(key, val); } catch (_) {}
  }
  function resolveTheme(theme) {
    return THEMES.indexOf(theme) >= 0 ? theme : 'dark';
  }

  /* --- Synthesized Web Audio Engine (Zero External Files) --- */
  const JDN_SFX = (function () {
    let ctx = null;
    function getCtx() {
      if (getPref(SFX_KEY, 'on') !== 'on') return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    function playCyberBoot() {
      const c = getCtx(); if (!c) return;
      const now = c.currentTime;
      const o1 = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain();
      o1.type = 'sawtooth'; o2.type = 'square';
      o1.frequency.setValueAtTime(190, now);
      o1.frequency.exponentialRampToValueAtTime(760, now + 0.16);
      o2.frequency.setValueAtTime(520, now);
      o2.frequency.exponentialRampToValueAtTime(1180, now + 0.12);
      g.gain.setValueAtTime(0.045, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      o1.connect(g); o2.connect(g); g.connect(c.destination);
      o1.start(now); o2.start(now); o1.stop(now + 0.23); o2.stop(now + 0.23);
    }
    function playCyberClick() {
      const c = getCtx(); if (!c) return;
      const now = c.currentTime;
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(980, now);
      o.frequency.exponentialRampToValueAtTime(480, now + 0.04);
      g.gain.setValueAtTime(0.04, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      o.connect(g); g.connect(c.destination);
      o.start(now); o.stop(now + 0.05);
    }
    function playNvgWhine() {
      const c = getCtx(); if (!c) return;
      const now = c.currentTime;
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(850, now);
      o.frequency.exponentialRampToValueAtTime(4100, now + 0.42);
      g.gain.setValueAtTime(0.002, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.44);
      o.connect(g); g.connect(c.destination);
      o.start(now); o.stop(now + 0.45);
    }
    function playRadioSquelch() {
      const c = getCtx(); if (!c) return;
      const now = c.currentTime;
      const buf = c.createBuffer(1, Math.floor(c.sampleRate * 0.09), c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.6;
      const src = c.createBufferSource();
      src.buffer = buf;
      const filt = c.createBiquadFilter();
      filt.type = 'bandpass'; filt.frequency.value = 1850; filt.Q.value = 1.6;
      const g = c.createGain();
      g.gain.setValueAtTime(0.05, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      src.connect(filt); filt.connect(g); g.connect(c.destination);
      src.start(now);
      const beep = c.createOscillator(), bg = c.createGain();
      beep.type = 'sine'; beep.frequency.setValueAtTime(1320, now + 0.07);
      bg.gain.setValueAtTime(0.035, now + 0.07);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      beep.connect(bg); bg.connect(c.destination);
      beep.start(now + 0.07); beep.stop(now + 0.14);
    }
    function playMwTap() {
      const c = getCtx(); if (!c) return;
      const now = c.currentTime;
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(640, now);
      o.frequency.exponentialRampToValueAtTime(220, now + 0.025);
      g.gain.setValueAtTime(0.028, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
      o.connect(g); g.connect(c.destination);
      o.start(now); o.stop(now + 0.03);
    }
    return { playCyberBoot, playCyberClick, playNvgWhine, playRadioSquelch, playMwTap };
  })();

  /* --- Central Theme-Immersion Registry (Consumed by All Site-Wide Tools) --- */
  const THEME_REGISTRY = {
    dark: {
      label: 'Obsidian Dark',
      calcTitle: 'Obsidian Calc',
      calcBadge: 'STUDIO',
      eqLabel: '=',
      onKey: null,
      easter: null
    },
    light: {
      label: 'Daylight Light',
      calcTitle: 'Daylight Desk',
      calcBadge: 'ET-66',
      eqLabel: '=',
      onKey: null,
      easter: null
    },
    cyberpunk: {
      label: 'Night City 2077',
      calcTitle: 'KIROSHI CALC-SHARD // 0x2077',
      calcBadge: 'NETRUN · RAM OK',
      eqLabel: 'EXEC',
      onKey: () => JDN_SFX.playCyberClick(),
      easter: {
        value: 2077,
        msg: '// WELCOME TO NIGHT CITY, CHOOM',
        fx: () => { triggerFlash('cyber-glitch-flash', 340); JDN_SFX.playCyberBoot(); }
      }
    },
    mw: {
      label: 'Modern Warfare (TF-141)',
      calcTitle: 'TF-141 // BALLISTIC CALC',
      calcBadge: 'GRID 51.51°N',
      eqLabel: 'CALC',
      onKey: () => JDN_SFX.playMwTap(),
      easter: {
        value: 141,
        msg: '// TASK FORCE 141 · STAY FROSTY',
        fx: () => { JDN_SFX.playRadioSquelch(); }
      }
    }
  };

  let hudToastEl = null;
  let hudToastTimer = null;

  function showThemeToast(theme, customMsg) {
    if (!document.body) return;
    if (!hudToastEl) {
      hudToastEl = document.createElement('div');
      hudToastEl.className = 'theme-hud-toast';
      hudToastEl.setAttribute('role', 'status');
      hudToastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(hudToastEl);
    }
    hudToastEl.textContent = customMsg || THEME_META[theme].toast;
    hudToastEl.setAttribute('data-toast-theme', theme);
    hudToastEl.classList.add('is-visible');
    if (hudToastTimer) window.clearTimeout(hudToastTimer);
    hudToastTimer = window.setTimeout(() => {
      if (hudToastEl) hudToastEl.classList.remove('is-visible');
    }, 1500);
  }

  function triggerFlash(cls, ms) {
    if (!document.body) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const fx = document.createElement('div');
    fx.className = cls;
    document.body.appendChild(fx);
    window.setTimeout(() => { if (fx.parentNode) fx.parentNode.removeChild(fx); }, ms);
  }

  /* --- Dynamic Window Chrome Injector (Zero Pollution in dark/light) --- */
  function syncWindowChrome(theme) {
    document.querySelectorAll('[data-jdn-chrome="1"]').forEach((el) => {
      if (el.parentNode) el.parentNode.removeChild(el);
    });
    if (theme !== 'cyberpunk' && theme !== 'mw') return;

    const selectors = '.unit-chapter-card, .bento-card, .portal-card, .sim-card, .callout';
    const nodes = document.querySelectorAll(selectors);
    nodes.forEach((node, idx) => {
      const hex = (0xA0 + (idx % 90)).toString(16).toUpperCase();
      const bar = document.createElement('div');
      bar.className = 'jdn-winbar';
      bar.setAttribute('data-jdn-chrome', '1');
      if (theme === 'cyberpunk') {
        bar.innerHTML = '<span>[ SHARD // 0x2077-' + hex + ' ]</span><span class="jdn-wb-right">SYNCED</span>';
      } else {
        bar.innerHTML = '<span>[ INTEL DOSSIER // TF-141-' + (idx + 1) + ' ]</span><span class="jdn-wb-right">51.51°N 0.13°W</span>';
      }
      node.insertBefore(bar, node.firstChild);
    });
  }

  /* --- Cyberpunk 2077: Playable 4x4 Breach Protocol Mini-Game --- */
  function openBreachProtocol() {
    if (document.querySelector('.breach-backdrop')) return;
    JDN_SFX.playCyberBoot();
    const CODES = ['1C', '55', 'BD', 'E9', '7A'];
    const backdrop = document.createElement('div');
    backdrop.className = 'breach-backdrop';

    let grid = [], target = [], buf = [], picked = {}, mode = 'row', activeIdx = 0, done = false;

    function newPuzzle() {
      grid = [];
      for (let r = 0; r < 4; r++) {
        const row = [];
        for (let c = 0; c < 4; c++) row.push(CODES[Math.floor(Math.random() * CODES.length)]);
        grid.push(row);
      }
      // Guarantee a solvable 3-step path: Row 0 -> Col c0 -> Row r1 -> Col c1
      const c0 = Math.floor(Math.random() * 4);
      const r1 = 1 + Math.floor(Math.random() * 3);
      let c1 = Math.floor(Math.random() * 4);
      if (c1 === c0) c1 = (c0 + 1) % 4;
      target = [grid[0][c0], grid[r1][c1], grid[0][c1]];
      // Ensure step 3 is reachable from (r1, c1) in col c1 -> row r2
      let r2 = (r1 + 1) % 4;
      if (r2 === 0 && c1 === c0) r2 = 2;
      target[2] = grid[r2][c1];
      buf = []; picked = {}; mode = 'row'; activeIdx = 0; done = false;
      render();
    }

    function checkWin() {
      const joined = buf.join('-');
      const goal = target.join('-');
      return joined.indexOf(goal) >= 0;
    }

    function render() {
      let gridHtml = '';
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const key = r + ',' + c;
          const isPicked = !!picked[key];
          const isValid = !done && !isPicked && ((mode === 'row' && r === activeIdx) || (mode === 'col' && c === activeIdx));
          gridHtml += '<button type="button" class="breach-cell' + (isPicked ? ' is-picked' : isValid ? ' is-valid' : '') + '" data-rc="' + key + '">' + grid[r][c] + '</button>';
        }
      }
      const won = checkWin();
      const failed = !won && buf.length >= 5;
      if (won || failed) done = true;

      let statusCls = 'breach-status', statusTxt = mode === 'row' ? 'Select a hex code from ROW ' + (activeIdx + 1) : 'Select a hex code from COL ' + (activeIdx + 1);
      if (won) { statusCls += ' is-win'; statusTxt = 'DAEMON UPLOADED // EXAM PRECISION +25%!'; }
      else if (failed) { statusCls += ' is-fail'; statusTxt = 'BUFFER FULL // ICE BLOCKED. Try New Matrix.'; }

      backdrop.innerHTML =
        '<div class="breach-modal" role="dialog" aria-label="Breach Protocol Mini-Game">' +
          '<div class="breach-head">' +
            '<span class="breach-title">⚡ BREACH PROTOCOL // 0x2077</span>' +
            '<div>' +
              '<button type="button" class="cyber-hud-btn" data-breach-new style="margin-right:6px;">New Matrix</button>' +
              '<button type="button" class="cyber-hud-btn" data-breach-close>ESC ×</button>' +
            '</div>' +
          '</div>' +
          '<div class="breach-body">' +
            '<div>' +
              '<div style="font-size:0.7rem;color:#00f0ff;margin-bottom:5px;">CODE MATRIX (ROW → COL → ROW)</div>' +
              '<div class="breach-grid">' + gridHtml + '</div>' +
            '</div>' +
            '<div>' +
              '<div style="font-size:0.7rem;color:#fcee0a;">TARGET DAEMON: EXAM.ICEPICK</div>' +
              '<div class="breach-seq">' + target.map((t) => '<span class="breach-slot' + (won ? ' is-hit' : '') + '">' + t + '</span>').join('') + '</div>' +
              '<div style="font-size:0.7rem;color:#00f0ff;">BUFFER (' + buf.length + ' / 5)</div>' +
              '<div class="breach-buf">' +
                [0, 1, 2, 3, 4].map((i) => '<span class="breach-slot' + (buf[i] ? ' is-hit' : '') + '">' + (buf[i] || '··') + '</span>').join('') +
              '</div>' +
              '<div class="' + statusCls + '">' + statusTxt + '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      backdrop.querySelector('[data-breach-new]').addEventListener('click', newPuzzle);
      backdrop.querySelector('[data-breach-close]').addEventListener('click', close);
      backdrop.querySelectorAll('.breach-cell.is-valid').forEach((btn) => {
        btn.addEventListener('click', () => {
          JDN_SFX.playCyberClick();
          const parts = btn.getAttribute('data-rc').split(',');
          const r = parseInt(parts[0], 10), c = parseInt(parts[1], 10);
          picked[r + ',' + c] = true;
          buf.push(grid[r][c]);
          if (mode === 'row') { mode = 'col'; activeIdx = c; }
          else { mode = 'row'; activeIdx = r; }
          render();
          if (checkWin()) JDN_SFX.playCyberBoot();
        });
      });
    }

    function close() {
      if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }

    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(backdrop);
    newPuzzle();
  }

  /* --- Cyberpunk 2077: Johnny Silverhand Holocall --- */
  const SILVERHAND_QUOTES = [
    '"Wake up, Samurai. We\'ve got Bellman equations to burn."',
    '"Corpos fear a netrunner who actually derives the backpropagation gradient by hand."',
    '"Never stop exploring, choom—greedy lock-in is just a corporate cage."'
  ];
  let holoIdx = 0;

  function triggerSilverhandHolocall() {
    triggerFlash('cyber-glitch-flash', 340);
    JDN_SFX.playCyberBoot();
    document.querySelectorAll('.holocall-box').forEach((el) => el.remove());
    const box = document.createElement('div');
    box.className = 'holocall-box';
    const quote = SILVERHAND_QUOTES[holoIdx % SILVERHAND_QUOTES.length];
    holoIdx += 1;
    box.innerHTML =
      '<div class="holo-top">' +
        '<span>INCOMING HOLOCALL // RELIC</span>' +
        '<span class="holo-bars"><span></span><span></span><span></span><span></span></span>' +
      '</div>' +
      '<div style="color:#fcee0a;font-size:0.78rem;font-weight:800;margin-bottom:4px;">JOHNNY SILVERHAND · SAMURAI</div>' +
      '<div style="font-size:0.78rem;line-height:1.45;color:#eef4ff;">' + quote + '</div>';
    box.addEventListener('click', () => box.remove());
    document.body.appendChild(box);
    window.setTimeout(() => { if (box.parentNode) box.remove(); }, 6200);
  }

  /* --- Modern Warfare: Encrypted TF-141 Comms & Killstreak Banner --- */
  const TF141_QUOTES = [
    { who: 'CAPT. PRICE // TF-141', line: '"Bravo Six, going dark. Check your corners, check your tensor shapes."' },
    { who: 'LT. SIMON "GHOST" RILEY', line: '"Stay frosty. One skipped minus sign and the whole gradient blows."' },
    { who: 'SGT. "SOAP" MACTAVISH', line: '"Bellman backup locked on target. Keep sweeping till the residual hits zero."' }
  ];
  let commsIdx = 0;

  function triggerBravoComms() {
    JDN_SFX.playRadioSquelch();
    document.querySelectorAll('.mw-comms-box').forEach((el) => el.remove());
    const item = TF141_QUOTES[commsIdx % TF141_QUOTES.length];
    commsIdx += 1;
    const box = document.createElement('div');
    box.className = 'mw-comms-box';
    box.innerHTML =
      '<div class="holo-top" style="color:#39ff7a;">' +
        '<span>[ ENCRYPTED COMMS // TF-141 ]</span>' +
        '<span class="holo-bars"><span style="background:#39ff7a;"></span><span style="background:#d4a359;"></span><span style="background:#39ff7a;"></span><span style="background:#39ff7a;"></span></span>' +
      '</div>' +
      '<div style="color:#d4a359;font-size:0.77rem;font-weight:800;margin-bottom:4px;">' + item.who + '</div>' +
      '<div style="font-size:0.78rem;line-height:1.45;color:#e7f0e9;">' + item.line + '</div>';
    box.addEventListener('click', () => box.remove());
    document.body.appendChild(box);
    window.setTimeout(() => { if (box.parentNode) box.remove(); }, 6000);
  }

  function showKillstreak(msg) {
    JDN_SFX.playRadioSquelch();
    document.querySelectorAll('.mw-killstreak-banner').forEach((el) => el.remove());
    const b = document.createElement('div');
    b.className = 'mw-killstreak-banner';
    b.textContent = msg;
    document.body.appendChild(b);
    window.setTimeout(() => { if (b.parentNode) b.remove(); }, 2800);
  }

  /* --- Mount / Unmount Live HUDs (Cyberpunk Kiroshi HUD & MW Compass + UAV) --- */
  let scanActive = false;
  let scanTagEl = null;
  let hudScrollHandler = null;

  function unmountAllHuds() {
    ['.cyber-hud', '.mw-compass-bar', '.mw-uav-widget', '.kiroshi-scan-tag'].forEach((sel) => {
      document.querySelectorAll(sel).forEach((el) => el.remove());
    });
    scanActive = false;
    scanTagEl = null;
    if (hudScrollHandler) {
      window.removeEventListener('scroll', hudScrollHandler);
      hudScrollHandler = null;
    }
  }

  function mountThemeHud(theme) {
    unmountAllHuds();
    if (getPref(HUD_KEY, 'on') !== 'on') return;
    if (!document.body) return;

    if (theme === 'cyberpunk') {
      const hud = document.createElement('div');
      hud.className = 'cyber-hud';
      hud.innerHTML =
        '<span>RAM</span>' +
        '<span class="cyber-ram-bars"><i></i><i></i><i></i><i></i><i></i><i class="is-dim"></i></span>' +
        '<span data-cyber-pct>BREACH: 0%</span>' +
        '<button type="button" class="cyber-hud-btn" data-cyber-breach>[ BREACH ]</button>' +
        '<button type="button" class="cyber-hud-btn" data-cyber-relic>[ RELIC ]</button>' +
        '<button type="button" class="cyber-hud-btn" data-cyber-scan>[ SCAN ]</button>';
      document.body.appendChild(hud);

      const pctEl = hud.querySelector('[data-cyber-pct]');
      hudScrollHandler = () => {
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docH > 0 ? Math.min(100, Math.max(0, Math.round((window.scrollY / docH) * 100))) : 100;
        pctEl.textContent = 'BREACH: ' + pct + '%';
      };
      window.addEventListener('scroll', hudScrollHandler, { passive: true });
      hudScrollHandler();

      hud.querySelector('[data-cyber-breach]').addEventListener('click', openBreachProtocol);
      hud.querySelector('[data-cyber-relic]').addEventListener('click', triggerSilverhandHolocall);

      const scanBtn = hud.querySelector('[data-cyber-scan]');
      scanTagEl = document.createElement('div');
      scanTagEl.className = 'kiroshi-scan-tag';
      document.body.appendChild(scanTagEl);

      scanBtn.addEventListener('click', () => {
        scanActive = !scanActive;
        scanBtn.classList.toggle('is-active', scanActive);
        JDN_SFX.playCyberClick();
        if (!scanActive && scanTagEl) scanTagEl.classList.remove('is-visible');
        showThemeToast('cyberpunk', scanActive ? '// KIROSHI OPTICS: SCANNER ACTIVE' : '// KIROSHI OPTICS: STANDBY');
      });
    } else if (theme === 'mw') {
      const curOptic = getPref(OPTIC_KEY, 'tactical');
      document.documentElement.setAttribute('data-mw-optic', curOptic);

      // Compass Bar pinned below navbar
      const comp = document.createElement('div');
      comp.className = 'mw-compass-bar';
      comp.innerHTML =
        '<button type="button" class="mw-optic-btn" data-mw-comms style="color:#d4a359;border-color:#d4a359;">TF-141 // COMMS</button>' +
        '<div class="mw-compass-track">' +
          '<span data-mw-left>NW 315</span>' +
          '<span class="mw-compass-notch" data-mw-deg>000° N</span>' +
          '<span data-mw-right>NE 045</span>' +
        '</div>' +
        '<div class="mw-optic-group">' +
          '<span data-mw-obj style="margin-right:6px;">OBJ: 0%</span>' +
          '<button type="button" class="mw-optic-btn' + (curOptic === 'tactical' ? ' is-active' : '') + '" data-optic="tactical">TAC</button>' +
          '<button type="button" class="mw-optic-btn' + (curOptic === 'nvg' ? ' is-active' : '') + '" data-optic="nvg">NVG</button>' +
          '<button type="button" class="mw-optic-btn' + (curOptic === 'flir' ? ' is-active' : '') + '" data-optic="flir">FLIR</button>' +
        '</div>';
      const nav = document.querySelector('.site-nav');
      if (nav && nav.parentNode) nav.parentNode.insertBefore(comp, nav.nextSibling);
      else document.body.insertBefore(comp, document.body.firstChild);

      comp.querySelector('[data-mw-comms]').addEventListener('click', triggerBravoComms);
      comp.querySelectorAll('[data-optic]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const op = btn.getAttribute('data-optic');
          setPref(OPTIC_KEY, op);
          document.documentElement.setAttribute('data-mw-optic', op);
          comp.querySelectorAll('[data-optic]').forEach((b) => b.classList.toggle('is-active', b === btn));
          if (op === 'nvg') {
            triggerFlash('mw-nvg-flash', 380);
            JDN_SFX.playNvgWhine();
            showThemeToast('mw', '// OPTIC: QUAD-TUBE NVG ONLINE');
          } else if (op === 'flir') {
            JDN_SFX.playRadioSquelch();
            showThemeToast('mw', '// OPTIC: FLIR THERMAL ACTIVE');
          } else {
            showThemeToast('mw', '// OPTIC: TACTICAL STANDARD');
          }
        });
      });

      const degEl = comp.querySelector('[data-mw-deg]');
      const objEl = comp.querySelector('[data-mw-obj]');
      const cardinals = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
      hudScrollHandler = () => {
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        const frac = docH > 0 ? Math.min(1, Math.max(0, window.scrollY / docH)) : 0;
        const deg = Math.round(frac * 360) % 360;
        const card = cardinals[Math.round(deg / 45) % 8];
        degEl.textContent = String(deg).padStart(3, '0') + '° ' + card;
        objEl.textContent = 'OBJ: ' + Math.round(frac * 100) + '%';
      };
      window.addEventListener('scroll', hudScrollHandler, { passive: true });
      hudScrollHandler();

      // Collapsible UAV Mini-Radar
      const targets = Array.from(document.querySelectorAll('.chapter-section h2, .bento-card h3, .unit-chapter-card h3')).slice(0, 8);
      const uav = document.createElement('div');
      uav.className = 'mw-uav-widget';
      let uavOpen = window.innerWidth >= 1100;

      function renderUav() {
        if (!uavOpen) {
          uav.innerHTML = '<button type="button" class="mw-uav-pill" data-uav-toggle>◎ UAV RADAR</button>';
          uav.querySelector('[data-uav-toggle]').addEventListener('click', () => { uavOpen = true; renderUav(); });
          return;
        }
        const blipsHtml = targets.map((el, i) => {
          const angle = (i / Math.max(1, targets.length)) * Math.PI * 2 - Math.PI / 2;
          const rad = 32 + (i % 2) * 18;
          const x = 50 + Math.cos(angle) * rad;
          const y = 50 + Math.sin(angle) * rad;
          const lbl = (el.textContent || 'Sector ' + (i + 1)).trim().slice(0, 26);
          return '<button type="button" class="mw-uav-blip" data-blip="' + i + '" style="left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%;" title="' + lbl.replace(/"/g, '') + '" aria-label="Jump to ' + lbl.replace(/"/g, '') + '"></button>';
        }).join('');
        uav.innerHTML =
          '<div class="mw-uav-panel">' +
            '<div class="mw-uav-head"><span>UAV RECON // LIVE</span><button type="button" class="mw-optic-btn" data-uav-toggle style="padding:0 5px;">−</button></div>' +
            '<div class="mw-uav-disc"><div class="mw-uav-sweep"></div>' + blipsHtml + '</div>' +
            '<div class="mw-uav-caption" data-uav-cap>' + (targets.length ? targets.length + ' waypoints locked' : 'Sector clear') + '</div>' +
          '</div>';
        uav.querySelector('[data-uav-toggle]').addEventListener('click', () => { uavOpen = false; renderUav(); });
        const cap = uav.querySelector('[data-uav-cap]');
        uav.querySelectorAll('[data-blip]').forEach((b) => {
          const idx = parseInt(b.getAttribute('data-blip'), 10);
          b.addEventListener('mouseenter', () => { cap.textContent = (targets[idx].textContent || '').trim().slice(0, 24); });
          b.addEventListener('click', () => {
            JDN_SFX.playRadioSquelch();
            targets[idx].scrollIntoView({ behavior: 'smooth', block: 'center' });
          });
        });
      }
      renderUav();
      document.body.appendChild(uav);
    }
  }

  function commitThemeDOM(resolved) {
    document.documentElement.setAttribute('data-theme', resolved);
    if (resolved !== 'mw') document.documentElement.removeAttribute('data-mw-optic');
    setPref(THEME_KEY, resolved);

    // Sync Loadout Deck triggers & cards
    const meta = THEME_META[resolved];
    document.querySelectorAll('.theme-deck-wrap[data-theme-toggle]').forEach((wrap) => {
      const trig = wrap.querySelector('.theme-deck-trigger');
      if (trig) {
        trig.innerHTML = '<span aria-hidden="true">' + meta.icon + '</span><span>' + meta.short + '</span><span class="td-caret" aria-hidden="true">▾</span>';
      }
      wrap.querySelectorAll('[data-theme-pick]').forEach((btn) => {
        btn.setAttribute('aria-checked', btn.getAttribute('data-theme-pick') === resolved ? 'true' : 'false');
      });
    });

    syncWindowChrome(resolved);
    mountThemeHud(resolved);
    window.dispatchEvent(new CustomEvent('jdn-theme-change', { detail: { theme: resolved } }));
  }

  function applyTheme(theme, opts) {
    const resolved = resolveTheme(theme);
    const options = opts || {};
    const prev = resolveTheme(document.documentElement.getAttribute('data-theme') || 'dark');
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (options.interactive) {
      document.documentElement.style.setProperty('--tx', typeof options.x === 'number' ? options.x + 'px' : '50vw');
      document.documentElement.style.setProperty('--ty', typeof options.y === 'number' ? options.y + 'px' : '36px');
    }

    if (options.interactive && !reduced && typeof document.startViewTransition === 'function' && resolved !== prev) {
      document.startViewTransition(() => commitThemeDOM(resolved));
    } else {
      commitThemeDOM(resolved);
    }

    if (options.interactive) {
      if (resolved === 'cyberpunk' && prev !== 'cyberpunk') {
        triggerFlash('cyber-glitch-flash', 340);
        JDN_SFX.playCyberBoot();
      } else if (resolved === 'mw' && prev !== 'mw') {
        triggerFlash('mw-nvg-flash', 380);
        JDN_SFX.playNvgWhine();
      }
      showThemeToast(resolved);
    }
  }

  function cycleTheme(coords) {
    const cur = resolveTheme(document.documentElement.getAttribute('data-theme') || 'dark');
    const next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
    applyTheme(next, { interactive: true, x: coords && coords.x, y: coords && coords.y });
  }

  function initThemeToggle() {
    const saved = resolveTheme(getPref(THEME_KEY, 'dark'));

    document.querySelectorAll('[data-theme-toggle]').forEach((el) => {
      const wrap = document.createElement('div');
      wrap.className = 'theme-deck-wrap';
      wrap.setAttribute('data-theme-toggle', '');

      const hudOn = getPref(HUD_KEY, 'on') === 'on';
      const sfxOn = getPref(SFX_KEY, 'on') === 'on';

      wrap.innerHTML =
        '<button type="button" class="theme-deck-trigger" aria-haspopup="true" aria-expanded="false" aria-label="Open Theme Loadout Deck" title="Theme Loadout Deck (Alt+T)">' +
          '<span>🌙</span><span>Obsidian</span><span class="td-caret">▾</span>' +
        '</button>' +
        '<div class="theme-deck-popover" role="dialog" aria-label="Theme Loadout Deck">' +
          '<div class="theme-deck-head"><span>Theme Loadout</span><span>Alt + T</span></div>' +
          '<div class="theme-deck-grid" role="radiogroup" aria-label="Choose Theme">' +
            THEMES.map((t) => {
              const m = THEME_META[t];
              return '<button type="button" class="theme-preview-card" data-theme-pick="' + t + '" role="radio" aria-checked="false">' +
                '<div class="tp-mini-win ' + m.preview + '"><div class="tp-mini-bar"></div><div class="tp-mini-lines"><span style="width:55%"></span><span style="width:30%"></span></div></div>' +
                '<div class="tp-title">' + m.short + '</div>' +
                '<div class="tp-sub">' + m.sub + '</div>' +
              '</button>';
            }).join('') +
          '</div>' +
          '<div class="theme-deck-toggles">' +
            '<button type="button" class="td-toggle-btn" data-pref-hud aria-pressed="' + hudOn + '"><span>HUD</span><span class="td-state">' + (hudOn ? 'ON' : 'OFF') + '</span></button>' +
            '<button type="button" class="td-toggle-btn" data-pref-sfx aria-pressed="' + sfxOn + '"><span>SFX</span><span class="td-state">' + (sfxOn ? 'ON' : 'OFF') + '</span></button>' +
          '</div>' +
        '</div>';

      if (el.parentNode) el.parentNode.replaceChild(wrap, el);

      const trig = wrap.querySelector('.theme-deck-trigger');
      trig.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = wrap.classList.toggle('is-open');
        trig.setAttribute('aria-expanded', String(open));
      });

      wrap.querySelectorAll('[data-theme-pick]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          const picked = btn.getAttribute('data-theme-pick');
          wrap.classList.remove('is-open');
          trig.setAttribute('aria-expanded', 'false');
          applyTheme(picked, { interactive: true, x: e.clientX || window.innerWidth - 60, y: e.clientY || 40 });
        });
      });

      const hudBtn = wrap.querySelector('[data-pref-hud]');
      hudBtn.addEventListener('click', () => {
        const next = getPref(HUD_KEY, 'on') === 'on' ? 'off' : 'on';
        setPref(HUD_KEY, next);
        hudBtn.setAttribute('aria-pressed', String(next === 'on'));
        hudBtn.querySelector('.td-state').textContent = next.toUpperCase();
        mountThemeHud(resolveTheme(document.documentElement.getAttribute('data-theme') || 'dark'));
      });

      const sfxBtn = wrap.querySelector('[data-pref-sfx]');
      sfxBtn.addEventListener('click', () => {
        const next = getPref(SFX_KEY, 'on') === 'on' ? 'off' : 'on';
        setPref(SFX_KEY, next);
        sfxBtn.setAttribute('aria-pressed', String(next === 'on'));
        sfxBtn.querySelector('.td-state').textContent = next.toUpperCase();
        if (next === 'on') JDN_SFX.playCyberClick();
      });
    });

    document.addEventListener('click', (e) => {
      document.querySelectorAll('.theme-deck-wrap.is-open').forEach((w) => {
        if (!w.contains(e.target)) {
          w.classList.remove('is-open');
          const t = w.querySelector('.theme-deck-trigger');
          if (t) t.setAttribute('aria-expanded', 'false');
        }
      });
    });

    // Kiroshi Scanner hover tracking
    document.addEventListener('mousemove', (e) => {
      if (!scanActive || !scanTagEl) return;
      const target = e.target && e.target.closest ? e.target.closest('.callout, .unit-chapter-card, .bento-card, h2') : null;
      if (!target) { scanTagEl.classList.remove('is-visible'); return; }
      const title = (target.querySelector('h3, .callout-title') || target).textContent.trim().slice(0, 44);
      scanTagEl.innerHTML =
        '<div style="color:#fcee0a;font-weight:800;">KIROSHI SCAN // TARGET</div>' +
        '<div>' + title + '</div>' +
        '<div style="color:#00ff9f;">THREAT: GRADUATE · HINT: CHECK SHAPES</div>';
      scanTagEl.classList.add('is-visible');
      scanTagEl.style.left = Math.min(window.innerWidth - 275, e.clientX + 16) + 'px';
      scanTagEl.style.top = Math.min(window.innerHeight - 90, e.clientY + 16) + 'px';
    });

    // Viva Study Killstreak Tracker in MW Mode
    const openedVivas = new Set();
    document.querySelectorAll('.viva-card').forEach((card, idx) => {
      card.addEventListener('toggle', () => {
        if (card.open && document.documentElement.getAttribute('data-theme') === 'mw') {
          openedVivas.add(idx);
          const n = openedVivas.size;
          if (n === 2) showKillstreak('[ 2-STREAK: PERSONAL RADAR ONLINE ]');
          else if (n === 4) showKillstreak('[ 4-STREAK: UAV RECON READY ]');
          else if (n === 6) showKillstreak('[ 6-STREAK: TACTICAL EXAM NUKE READY ]');
        }
      });
    });

    // 3x Click on .nav-brand Easter Egg
    let brandClicks = 0, brandTimer = null;
    document.querySelectorAll('.nav-brand').forEach((b) => {
      b.addEventListener('click', (e) => {
        const cur = document.documentElement.getAttribute('data-theme');
        if (cur !== 'cyberpunk' && cur !== 'mw') return;
        brandClicks += 1;
        if (brandTimer) window.clearTimeout(brandTimer);
        brandTimer = window.setTimeout(() => { brandClicks = 0; }, 900);
        if (brandClicks >= 3) {
          e.preventDefault();
          brandClicks = 0;
          if (cur === 'cyberpunk') triggerSilverhandHolocall();
          else triggerBravoComms();
        }
      });
    });

    // Keyboard shortcuts: Alt+T + secret keywords ('breach', 'samurai', 'bravo6')
    let keyBuf = '';
    document.addEventListener('keydown', (e) => {
      const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
      const inInput = tag === 'input' || tag === 'textarea' || tag === 'select' || (document.activeElement && document.activeElement.isContentEditable);
      if (inInput) return;

      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        cycleTheme();
        return;
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) {
        keyBuf = (keyBuf + e.key.toLowerCase()).slice(-10);
        if (keyBuf.endsWith('breach')) {
          keyBuf = '';
          if (document.documentElement.getAttribute('data-theme') !== 'cyberpunk') applyTheme('cyberpunk', { interactive: true });
          openBreachProtocol();
        } else if (keyBuf.endsWith('samurai')) {
          keyBuf = '';
          if (document.documentElement.getAttribute('data-theme') !== 'cyberpunk') applyTheme('cyberpunk', { interactive: true });
          triggerSilverhandHolocall();
        } else if (keyBuf.endsWith('bravo6')) {
          keyBuf = '';
          if (document.documentElement.getAttribute('data-theme') !== 'mw') applyTheme('mw', { interactive: true });
          triggerBravoComms();
        }
      }
    });

    applyTheme(saved, { interactive: false });
  }

  /* ========================================================================
     2. Global Ctrl+K Search Modal (All 27 Chapters & Papers)
     ======================================================================== */
  const CHAPTER_INDEX = [
    // Unit 1
    { title: 'Meta-Learning Foundations: Few/One/Zero-Shot, Matching & Prototypical Networks', unit: 'Unit 01 · Ch 1.1', path: 'unit1/01-meta-learning-foundations.html', status: 'live', tags: 'meta-learning prototypical matching bregman few-shot one-shot zero-shot' },
    { title: 'MAML Bi-Level Optimization, Meta-RL & Domain Generalization', unit: 'Unit 01 · Ch 1.2', path: 'unit1/02-maml-and-meta-rl.html', status: 'live', tags: 'maml fomaml reptile hessian bi-level meta-rl mldg' },
    { title: 'NAS (DARTS), HPO & Modern Frontier: ICL, TTT & LoRA/PEFT', unit: 'Unit 01 · Ch 1.3', path: 'unit1/03-nas-hpo-and-modern-icl.html', status: 'live', tags: 'nas darts hpo bayesian hyperband icl ttt lora peft frontier' },
    // Unit 2 (9-Lesson Slow-Tutor Track)
    { title: 'Self-Attention & Q, K, V From Ground Zero', unit: 'Unit 02 · Lesson 2.1', path: 'unit2/01-attention-from-scratch.html', status: 'live', tags: 'self-attention qkv query key value dot product stable softmax scaling score normalize mix' },
    { title: 'Multi-Head Attention & Positional Encoding', unit: 'Unit 02 · Lesson 2.2', path: 'unit2/02-multi-head-and-positional-encoding.html', status: 'live', tags: 'multi-head attention view transpose positional encoding sinusoidal binary counter relative bias toeplitz rope permutation equivariance' },
    { title: 'Inside the Transformer Block & Encoder', unit: 'Unit 02 · Lesson 2.3', path: 'unit2/03-transformer-block-and-encoder.html', status: 'live', tags: 'embeddings sqrt scaling layernorm batchnorm residuals pre-ln post-ln position-wise ffn relu padding mask pad encoder block' },
    { title: 'Decoder, Causal Mask, Cross-Attention, Loss & KV Cache', unit: 'Unit 02 · Lesson 2.4', path: 'unit2/04-decoder-cross-attention-and-kv-cache.html', status: 'live', tags: 'decoder teacher forcing causal mask cross-attention logits cross-entropy gradient kv-cache staircase tiny transformer reverse walkthrough' },
    { title: 'Pretraining, Three Families & The Modern Block', unit: 'Unit 02 · Lesson 2.5', path: 'unit2/05-pretraining-and-modern-block.html', status: 'live', tags: 'bpe byte-pair encoding subword pretraining bert mlm gpt causal lm t5 span corruption sft pre-ln residual stream rmsnorm sigmoid gelu silu swiglu tied embeddings' },
    { title: 'Long Contexts & Efficient Attention (RoPE, ALiBi, GQA, Flash, MLA)', unit: 'Unit 02 · Lesson 2.6', path: 'unit2/06-long-context-and-efficient-attention.html', status: 'live', tags: 'rope multi-frequency alibi position interpolation ntk yarn gqa mqa hbm sram online softmax flashattention sliding window receptive field mla deepseek matrix absorption decoupled rope' },
    { title: 'Vision Transformers (ViT) & Fine-Tuning', unit: 'Unit 02 · Lesson 2.7', path: 'unit2/07-vision-transformers.html', status: 'live', tags: 'vit vision transformer patchify patch embedding conv2d cls token mean pooling 2d bicubic interpolation inductive bias cnn linear probing fine-tuning tiny vit' },
    { title: 'Vision-Language Models (VLMs): CLIP & Generative Connectors', unit: 'Unit 02 · Lesson 2.8', path: 'unit2/08-vision-language-models.html', status: 'live', tags: 'vlm clip dual encoder cosine similarity zero-shot infonce mlp projector visual prefix llava gated cross-attention flamingo learned queries resampler blip2 anyres tiling 2x2 spatial token merge' },
    { title: 'Beyond Dense Transformers: Sparse MoE & Mamba', unit: 'Unit 02 · Lesson 2.9', path: 'unit2/09-moe-and-mamba-frontier.html', status: 'live', tags: 'moe sparse mixture of experts top-k router collapse load-balancing switch mixtral deepseek shared expert mamba ssm selective state space zoh parallel scan hybrid jamba' },
    // Unit 3
    { title: 'GAN Theory & Math: Minimax Game, D*(x) Proof & Jensen–Shannon Divergence', unit: 'Unit 03 · Ch 3.1', path: 'unit3/01-gan-theory-and-math.html', status: 'planned', tags: 'gan minimax jensen-shannon divergence mode collapse' },
    { title: 'The GAN Zoo & Evaluation Metrics: StyleGAN, CycleGAN, IS & FID', unit: 'Unit 03 · Ch 3.2', path: 'unit3/02-gan-zoo-and-metrics.html', status: 'planned', tags: 'dcgan cgan infogan cyclegan stylegan biggan fid is' },
    { title: 'Modern Frontier: WGAN-GP, DDPM, Score Matching & Flow Matching', unit: 'Unit 03 · Ch 3.3', path: 'unit3/03-diffusion-and-flow-matching.html', status: 'planned', tags: 'wgan ddpm diffusion score matching flow matching rectified flows frontier' },
    // Unit 4
    { title: 'Graph Embeddings & Spectral Graph Theory', unit: 'Unit 04 · Ch 4.1', path: 'unit4/01-graph-embeddings-and-spectral.html', status: 'planned', tags: 'graph deepwalk node2vec laplacian spectral fourier' },
    { title: 'GNN Architectures: Message Passing, GCN, GAT, GraphSAGE & DiffPool', unit: 'Unit 04 · Ch 4.2', path: 'unit4/02-gnn-architectures.html', status: 'planned', tags: 'gnn gcn gat graphsage diffpool graphrnn message passing' },
    { title: 'Modern Frontier: 1-WL Expressivity, Graph Transformers & GraphRAG', unit: 'Unit 04 · Ch 4.3', path: 'unit4/03-graph-transformers-and-wl.html', status: 'planned', tags: '1-wl gin graph transformer graphrag frontier' },
    // Unit 5
    { title: 'Post-Hoc XAI Math: Permutation Importance, PDPs, LIME & SHAP Axioms', unit: 'Unit 05 · Ch 5.1', path: 'unit5/01-post-hoc-xai-math.html', status: 'planned', tags: 'xai lime shap shapley pdp permutation importance' },
    { title: 'Vision, NLP & Concept Interpretability: Grad-CAM, Attention & TCAV', unit: 'Unit 05 · Ch 5.2', path: 'unit5/02-vision-nlp-and-tcav.html', status: 'planned', tags: 'saliency grad-cam tcav nlp interpretability' },
    { title: 'Modern Frontier: Mechanistic Interpretability, Superposition & SAEs', unit: 'Unit 05 · Ch 5.3', path: 'unit5/03-mechanistic-interpretability.html', status: 'planned', tags: 'mechanistic circuits superposition sae sparse autoencoder patching frontier' },
    // Special Unit A
    { title: 'Neural Language Models & Word Embeddings (N-Grams, Bengio 2003, Word2Vec, GloVe)', unit: 'Track A · Ch 01', path: 'special-foundations/01-neural-language-models-and-embeddings.html', status: 'live', tags: 'n-gram bengio word2vec skip-gram cbow glove pmi negative sampling embeddings' },
    { title: 'Vanilla RNNs, BPTT & Vanishing/Exploding Gradients', unit: 'Track A · Ch 02', path: 'special-foundations/02-rnns-and-bptt.html', status: 'live', tags: 'rnn bptt jacobian vanishing exploding gradient clipping truncated' },
    { title: 'LSTMs & GRUs: The Cell-State Gradient Highway', unit: 'Track A · Ch 03', path: 'special-foundations/03-lstms-and-grus.html', status: 'live', tags: 'lstm gru gates cell state highway forget input output update reset hadamard' },
    { title: 'Seq2Seq & Classical Attention (Bahdanau & Luong)', unit: 'Track A · Ch 04', path: 'special-foundations/04-seq2seq-and-classical-attention.html', status: 'live', tags: 'seq2seq bahdanau luong classical attention alignment beam search teacher forcing exposure bias' },
    { title: 'Transformers: From Scratch to Full Depth (Capstone Monograph)', unit: 'Track A · Ch 05', path: 'special-foundations/05-transformers-from-scratch-to-full-depth.html', status: 'live', tags: 'transformers monograph from scratch bpe tokenization residual stream qk ov circuits pre-ln rmsnorm swiglu perplexity 6nd flops kv-cache prefill decode sampling top-p nucleus' },
    // Special Unit B
    { title: 'Attention Is All You Need (Vaswani et al., 2017)', unit: 'Track B · Paper 01', path: 'special-papers/01-attention-is-all-you-need.html', status: 'live', tags: 'vaswani 2017 transformer scaled dot-product multi-head noam table 1 table 3' },
    { title: 'Deep Residual Learning (ResNet — He et al., 2015)', unit: 'Track B · Paper 02', path: 'special-papers/02-deep-residual-learning-resnet.html', status: 'planned', tags: 'he 2015 resnet residual skip connection' },
    { title: 'Generative Adversarial Nets (Goodfellow et al., 2014)', unit: 'Track B · Paper 03', path: 'special-papers/03-generative-adversarial-nets.html', status: 'planned', tags: 'goodfellow 2014 gan minimax paper' },
    { title: 'Model-Agnostic Meta-Learning (MAML — Finn et al., 2017)', unit: 'Track B · Paper 04', path: 'special-papers/04-maml-paper-dissection.html', status: 'planned', tags: 'finn 2017 maml paper' },
    { title: 'Semi-Supervised GCN (Kipf & Welling, 2017)', unit: 'Track B · Paper 05', path: 'special-papers/05-gcn-kipf-welling.html', status: 'planned', tags: 'kipf welling 2017 gcn chebyshev' },
    { title: 'Denoising Diffusion Probabilistic Models (DDPM — Ho et al., 2020)', unit: 'Track B · Paper 06', path: 'special-papers/06-ddpm-diffusion-paper.html', status: 'planned', tags: 'ho 2020 ddpm diffusion elbo' },
    { title: 'LoRA: Low-Rank Adaptation of LLMs (Hu et al., 2021)', unit: 'Track B · Paper 07', path: 'special-papers/07-lora-low-rank-adaptation.html', status: 'planned', tags: 'hu 2021 lora low-rank peft' },
    { title: 'Language Models are Few-Shot Learners (GPT-3 — Brown et al., 2020)', unit: 'Track B · Paper 08', path: 'special-papers/08-gpt3-few-shot-learners.html', status: 'live', tags: 'brown 2020 gpt-3 few-shot in-context scaling laws chinchilla contamination' },
    { title: 'An Image is Worth 16×16 Words (ViT — Dosovitskiy et al., 2021)', unit: 'Track B · Paper 09', path: 'special-papers/09-vit-an-image-is-worth-16x16-words.html', status: 'planned', tags: 'dosovitskiy 2021 vit vision transformer patch embedding inductive bias iclr' },
    { title: 'Training Compute-Optimal LLMs (Chinchilla — Hoffmann et al., 2022)', unit: 'Track B · Paper 10', path: 'special-papers/10-chinchilla-compute-optimal-llms.html', status: 'planned', tags: 'hoffmann 2022 chinchilla compute-optimal scaling laws isoflop 20 tokens per parameter' },
    { title: 'FlashAttention: Fast and Memory-Efficient Exact Attention (Dao et al., 2022)', unit: 'Track B · Paper 11', path: 'special-papers/11-flashattention-io-aware.html', status: 'planned', tags: 'dao 2022 flashattention io-aware sram hbm tiling online softmax neurips' },
    { title: 'Toy Models of Superposition (Elhage et al., 2022)', unit: 'Track B · Paper 12', path: 'special-papers/12-toy-models-of-superposition.html', status: 'planned', tags: 'elhage 2022 anthropic superposition polysemanticity mechanistic interpretability sparsity' },
    { title: 'Flow Matching for Generative Modeling (Lipman et al., 2023)', unit: 'Track B · Paper 13', path: 'special-papers/13-flow-matching-generative-modeling.html', status: 'planned', tags: 'lipman 2023 flow matching continuous normalizing flows cnf optimal transport rectified flow iclr' },
    { title: 'Direct Preference Optimization (DPO — Rafailov et al., 2023)', unit: 'Track B · Paper 14', path: 'special-papers/14-dpo-direct-preference-optimization.html', status: 'planned', tags: 'rafailov 2023 dpo direct preference optimization rlhf bradley-terry kl alignment neurips' },
    { title: 'Mamba: Linear-Time Sequence Modeling with Selective State Spaces (Gu & Dao, 2023)', unit: 'Track B · Paper 15', path: 'special-papers/15-mamba-selective-state-spaces.html', status: 'planned', tags: 'gu dao 2023 mamba ssm state space model selective scan linear time hardware aware' },
    { title: 'DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via RL (DeepSeek-AI, 2025)', unit: 'Track B · Paper 16', path: 'special-papers/16-deepseek-r1-reasoning-rl.html', status: 'planned', tags: 'deepseek r1 2025 nature grpo reinforcement learning reasoning chain of thought aha moment' },
    // Deep Reinforcement Learning (CAI601C — 5 Units, 15 Slow-Tutor Lessons)
    { title: 'RL Foundations & Core Loop (Agent, Environment, Reward, Return)', unit: 'DRL · Unit 01 · Lesson 1.1', path: 'drl-unit1/01-rl-foundations-and-components.html', status: 'planned', tags: 'drl cai601c rl reinforcement learning agent environment state action reward return episodic continuing' },
    { title: 'The Multi-Armed Bandit Problem (Action-Value, Incremental Updates, Regret)', unit: 'DRL · Unit 01 · Lesson 1.2', path: 'drl-unit1/02-multi-armed-bandits.html', status: 'planned', tags: 'drl cai601c multi-armed bandit mab action value incremental sample average nonstationary regret' },
    { title: 'MDPs, Markov Property, Dynamics & Returns (Delivery Drone)', unit: 'DRL · Unit 1.5 · Lesson 1.5.1', path: 'drl-unit1-5/01-mdps-dynamics-and-returns.html', status: 'live', tags: 'drl cai601c sir bridge mdp markov property delivery drone dynamics marginalization sum rule policy deterministic stochastic discounted return recursive bound' },
    { title: 'Value Functions, Bellman Equations & Optimality', unit: 'DRL · Unit 1.5 · Lesson 1.5.2', path: 'drl-unit1-5/02-values-and-bellman-equations.html', status: 'live', tags: 'drl cai601c sir bridge value function v pi q pi bellman expectation optimality matrix policy evaluation partial ordering delivery drone' },
    { title: 'The k-Armed Bandit, Regret & Incremental Estimates', unit: 'DRL · Unit 1.5 · Lesson 1.5.3', path: 'drl-unit1-5/03-bandits-regret-and-estimates.html', status: 'live', tags: 'drl cai601c sir bridge k-armed bandit drone town gap regret explore-then-commit incremental mean sample average constant alpha nonstationary drift' },
    { title: 'Exploration Strategies (Random, Greedy, ε-Greedy, Softmax, UCB) & MDP Bridge', unit: 'DRL · Unit 1.5 · Lesson 1.5.4', path: 'drl-unit1-5/04-exploration-strategies-and-mdp-bridge.html', status: 'live', tags: 'drl cai601c sir bridge exploration exploitation greedy lock-in optimistic epsilon-greedy softmax boltzmann temperature hoeffding ucb fixed reward tape mdp bridge' },
    { title: 'CH 0 · The Maths You Need, and Nothing More (Symbols, Probability, Matrices & Big-O)', unit: 'DRL · Unit 02 · Workbook Ch 0', path: 'drl-unit2/workbook.html#ch0', status: 'live', tags: 'drl cai601c workbook maths sets probability expectation geometric series matrices big-o warm-up' },
    { title: 'CH 1 · MDPs: The World, the Player & the Score (Drone MDP, Markov Property, Return)', unit: 'DRL · Unit 02 · Workbook Ch 1', path: 'drl-unit2/workbook.html#ch1', status: 'live', tags: 'drl cai601c workbook mdp markov decision process property drone agent environment policy return discount gamma' },
    { title: 'CH 2 · Value Functions & The Bellman Equations (Full Derivation, Matrix Solution & Optimality)', unit: 'DRL · Unit 02 · Workbook Ch 2', path: 'drl-unit2/workbook.html#ch2', status: 'live', tags: 'drl cai601c workbook value function v q bellman expectation optimality derivation matrix solution drone' },
    { title: 'CH 3 · Dynamic Programming & Policy Evaluation (Banach Contraction, Sweeps & Gridworld)', unit: 'DRL · Unit 02 · Workbook Ch 3', path: 'drl-unit2/workbook.html#ch3', status: 'live', tags: 'drl cai601c workbook dynamic programming policy evaluation banach contraction sync in-place sweeps gridworld' },
    { title: 'CH 4 · Policy Improvement & Policy Iteration (One-Step Lookahead & Chai Stall Solved by Hand)', unit: 'DRL · Unit 02 · Workbook Ch 4', path: 'drl-unit2/workbook.html#ch4', status: 'live', tags: 'drl cai601c workbook policy improvement theorem policy iteration lookahead chai stall practice world' },
    { title: 'CH 5 · Value Iteration, GPI & Limits of DP (Error Bounds, Formula Sheet & 2 Mock Papers)', unit: 'DRL · Unit 02 · Workbook Ch 5', path: 'drl-unit2/workbook.html#ch5', status: 'live', tags: 'drl cai601c workbook value iteration gpi generalized policy iteration error bounds limits of dp formula sheet mock papers' },
    { title: 'Exploration vs. Exploitation (Random, Greedy, ε-Greedy, Softmax, UCB)', unit: 'DRL · Unit 03 · Lesson 3.1', path: 'drl-unit3/01-exploration-exploitation-strategies.html', status: 'planned', tags: 'drl cai601c exploration exploitation greedy epsilon-greedy decaying softmax boltzmann ucb upper confidence bound' },
    { title: 'Monte Carlo Policy Evaluation (First-Visit & Every-Visit MC)', unit: 'DRL · Unit 03 · Lesson 3.2', path: 'drl-unit3/02-monte-carlo-prediction.html', status: 'planned', tags: 'drl cai601c monte carlo prediction policy evaluation first-visit every-visit model-free episodic' },
    { title: 'Monte Carlo Control & Exploring Starts (On-Policy ε-Soft MC)', unit: 'DRL · Unit 03 · Lesson 3.3', path: 'drl-unit3/03-monte-carlo-control.html', status: 'planned', tags: 'drl cai601c monte carlo control exploring starts epsilon-soft on-policy gpi' },
    { title: 'Temporal Difference Learning & Bootstrapping (TD(0) vs. MC)', unit: 'DRL · Unit 04 · Lesson 4.1', path: 'drl-unit4/01-td-learning-and-bootstrapping.html', status: 'planned', tags: 'drl cai601c temporal difference td0 bootstrapping td error delta bias variance online' },
    { title: 'SARSA vs. Q-Learning (On-Policy vs. Off-Policy TD Control)', unit: 'DRL · Unit 04 · Lesson 4.2', path: 'drl-unit4/02-sarsa-and-q-learning.html', status: 'planned', tags: 'drl cai601c sarsa q-learning on-policy off-policy cliff walking maximization bias' },
    { title: 'n-Step TD Methods (Unifying TD(0) and Monte Carlo)', unit: 'DRL · Unit 04 · Lesson 4.3', path: 'drl-unit4/03-n-step-td-methods.html', status: 'planned', tags: 'drl cai601c n-step td return sarsa bootstrapping spectrum' },
    { title: 'Function Approximation & Linear Value Methods (Semi-Gradient TD)', unit: 'DRL · Unit 05 · Lesson 5.1', path: 'drl-unit5/01-function-approximation.html', status: 'planned', tags: 'drl cai601c function approximation linear value semi-gradient td deadly triad features' },
    { title: 'Deep Q-Networks (DQN: Experience Replay & Target Networks)', unit: 'DRL · Unit 05 · Lesson 5.2', path: 'drl-unit5/02-deep-q-networks-dqn.html', status: 'planned', tags: 'drl cai601c dqn deep q-network experience replay buffer target network atari' },
    { title: 'Double DQN (DDQN) & Dueling DQN', unit: 'DRL · Unit 05 · Lesson 5.3', path: 'drl-unit5/03-ddqn-and-dueling-dqn.html', status: 'planned', tags: 'drl cai601c double dqn ddqn overestimation bias dueling dqn value advantage stream' },
    { title: 'Policy Gradient & Actor-Critic Methods (REINFORCE, Baseline, A2C)', unit: 'DRL · Unit 05 · Lesson 5.4', path: 'drl-unit5/04-policy-gradients-and-actor-critic.html', status: 'planned', tags: 'drl cai601c policy gradient reinforce log-derivative trick baseline actor-critic advantage a2c' }
  ];

  function initGlobalSearch() {
    const rootPrefix = (document.body && document.body.getAttribute('data-root')) || './';

    const backdrop = document.createElement('div');
    backdrop.className = 'search-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Search Jafar\'s Deep Notes');
    backdrop.innerHTML =
      '<div class="search-modal">' +
        '<div class="search-modal-header">' +
          '<span aria-hidden="true">🔍</span>' +
          '<input type="search" class="search-modal-input" placeholder="Search 64 lessons & papers across ADL, Deep RL & Special Units (e.g., Drone, Bellman, RoPE, DQN)..." autocomplete="off" />' +
          '<button type="button" class="search-modal-close">ESC</button>' +
        '</div>' +
        '<div class="search-modal-results"></div>' +
      '</div>';
    document.body.appendChild(backdrop);

    const input = backdrop.querySelector('.search-modal-input');
    const resultsEl = backdrop.querySelector('.search-modal-results');
    const closeBtn = backdrop.querySelector('.search-modal-close');

    const THEME_COMMANDS = [
      { theme: 'dark',      title: '🌙 Switch Theme: Obsidian Dark',           meta: 'Theme Action · Alt+T', tags: 'theme dark obsidian mode switch appearance' },
      { theme: 'light',     title: '☀️ Switch Theme: Daylight Light',          meta: 'Theme Action · Alt+T', tags: 'theme light daylight bright mode switch appearance' },
      { theme: 'cyberpunk', title: '⚡ Switch Theme: Night City 2077',         meta: 'Theme Action · Alt+T', tags: 'theme cyberpunk 2077 neon night city yellow cyan mode switch appearance' },
      { theme: 'mw',        title: '◎ Switch Theme: Modern Warfare (TF-141)', meta: 'Theme Action · Alt+T', tags: 'theme cod call of duty modern warfare mw tactical nvg 141 bravo six green mode switch appearance' }
    ];

    const EASTER_COMMANDS = [
      { action: 'calc',   title: '🧮 Open Scientific & ML/RL Calculator (Alt+C)', meta: 'Study Tool · SCI / ML·RL / TAPE', tags: 'calc calculator math ucb softmax sigmoid tanh ret dk bellman scientific' },
      { action: 'breach', title: '⚡ Cyberpunk: Launch Breach Protocol', meta: 'Mini-Game · Type "breach"', tags: 'cyberpunk 2077 breach protocol hack hex matrix mini game easter egg' },
      { action: 'bravo6', title: '◎ MW: Trigger Bravo Six Comms',        meta: 'TF-141 Radio · Type "bravo6"', tags: 'mw modern warfare cod bravo six price ghost radio comms easter egg' }
    ];

    function renderResults(q) {
      const query = (q || '').trim().toLowerCase();
      const matches = CHAPTER_INDEX.filter((item) => {
        if (!query) return true;
        return (item.title + ' ' + item.unit + ' ' + item.tags).toLowerCase().includes(query);
      });
      const themeMatches = THEME_COMMANDS.filter((cmd) => {
        if (!query) return true;
        return (cmd.title + ' ' + cmd.meta + ' ' + cmd.tags).toLowerCase().includes(query);
      });
      const easterMatches = EASTER_COMMANDS.filter((cmd) => {
        if (!query) return true;
        return (cmd.title + ' ' + cmd.meta + ' ' + cmd.tags).toLowerCase().includes(query);
      });

      if (matches.length === 0 && themeMatches.length === 0 && easterMatches.length === 0) {
        resultsEl.innerHTML = '<div style="padding:1.25rem;text-align:center;color:var(--ink-muted);font-size:0.9rem;">No matching chapters, papers, or actions found.</div>';
        return;
      }

      const chapterHtml = matches.map((item) => {
        const badge = '<span class="search-result-badge ' + item.status + '">' + item.status + '</span>';
        const inner =
          '<div>' +
            '<span class="search-result-title">' + item.title + '</span>' +
            '<span class="search-result-meta">' + item.unit + '</span>' +
          '</div>' + badge;
        if (item.status === 'live') {
          return '<a class="search-result-item" href="' + rootPrefix + item.path + '">' + inner + '</a>';
        }
        return '<div class="search-result-item is-planned">' + inner + '</div>';
      }).join('');

      const curTheme = resolveTheme(document.documentElement.getAttribute('data-theme') || 'dark');
      const themeHtml = themeMatches.map((cmd) => {
        const isActive = cmd.theme === curTheme;
        const badge = '<span class="search-result-badge ' + (isActive ? 'live' : 'planned') + '">' + (isActive ? 'active' : 'theme') + '</span>';
        return '<button type="button" class="search-result-item" data-cmd-theme="' + cmd.theme + '" style="width:100%;text-align:left;background:transparent;cursor:pointer;font-family:inherit;">' +
          '<div>' +
            '<span class="search-result-title">' + cmd.title + '</span>' +
            '<span class="search-result-meta">' + cmd.meta + '</span>' +
          '</div>' + badge +
        '</button>';
      }).join('');

      const easterHtml = easterMatches.map((cmd) =>
        '<button type="button" class="search-result-item" data-cmd-easter="' + cmd.action + '" style="width:100%;text-align:left;background:transparent;cursor:pointer;font-family:inherit;">' +
          '<div>' +
            '<span class="search-result-title">' + cmd.title + '</span>' +
            '<span class="search-result-meta">' + cmd.meta + '</span>' +
          '</div><span class="search-result-badge live">action</span>' +
        '</button>'
      ).join('');

      resultsEl.innerHTML = chapterHtml + themeHtml + easterHtml;

      resultsEl.querySelectorAll('[data-cmd-theme]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          const picked = btn.getAttribute('data-cmd-theme');
          closeModal();
          applyTheme(picked, { interactive: true, x: e.clientX || window.innerWidth / 2, y: e.clientY || 60 });
        });
      });
      resultsEl.querySelectorAll('[data-cmd-easter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = btn.getAttribute('data-cmd-easter');
          closeModal();
          if (act === 'calc') {
            if (typeof window.__jdnToggleCalc === 'function') window.__jdnToggleCalc(true);
          } else if (act === 'breach') {
            if (document.documentElement.getAttribute('data-theme') !== 'cyberpunk') applyTheme('cyberpunk', { interactive: true });
            openBreachProtocol();
          } else if (act === 'bravo6') {
            if (document.documentElement.getAttribute('data-theme') !== 'mw') applyTheme('mw', { interactive: true });
            triggerBravoComms();
          }
        });
      });
    }

    function openModal() {
      backdrop.classList.add('is-open');
      renderResults(input.value);
      window.setTimeout(() => input.focus(), 20);
    }

    function closeModal() {
      backdrop.classList.remove('is-open');
    }

    document.querySelectorAll('[data-search-trigger]').forEach((btn) => {
      btn.addEventListener('click', openModal);
    });
    closeBtn.addEventListener('click', closeModal);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });
    input.addEventListener('input', () => renderResults(input.value));

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (backdrop.classList.contains('is-open')) closeModal();
        else openModal();
      } else if (e.key === 'Escape' && backdrop.classList.contains('is-open')) {
        closeModal();
      }
    });
  }

  /* ========================================================================
     3. Live Study Timer
     ======================================================================== */
  const TIMER_STORAGE_KEY = 'cai602c_study_timer_seconds';

  function formatDuration(totalSeconds) {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return hrs > 0 ? pad(hrs) + ':' + pad(mins) + ':' + pad(secs) : pad(mins) + ':' + pad(secs);
  }

  function initStudyTimer() {
    const widget = document.querySelector('[data-study-timer]');
    if (!widget) return;

    const displayEl = widget.querySelector('[data-timer-display]');
    const toggleBtn = widget.querySelector('[data-timer-toggle]');
    const resetBtn = widget.querySelector('[data-timer-reset]');

    let elapsedSeconds = parseInt(sessionStorage.getItem(TIMER_STORAGE_KEY) || '0', 10);
    if (Number.isNaN(elapsedSeconds) || elapsedSeconds < 0) elapsedSeconds = 0;

    let isRunning = true;
    let pausedByVisibility = false;
    let intervalId = null;

    function render() {
      if (displayEl) displayEl.textContent = formatDuration(elapsedSeconds);
      widget.classList.toggle('is-paused', !isRunning);
      if (toggleBtn) {
        toggleBtn.textContent = isRunning ? 'Pause' : 'Resume';
        toggleBtn.setAttribute('aria-pressed', String(!isRunning));
      }
    }

    function startTicking() {
      if (intervalId !== null) return;
      intervalId = window.setInterval(() => {
        elapsedSeconds += 1;
        sessionStorage.setItem(TIMER_STORAGE_KEY, String(elapsedSeconds));
        render();
      }, 1000);
    }

    function stopTicking() {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        pausedByVisibility = false;
        isRunning = !isRunning;
        if (isRunning) startTicking();
        else stopTicking();
        render();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        elapsedSeconds = 0;
        sessionStorage.setItem(TIMER_STORAGE_KEY, '0');
        render();
      });
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (isRunning) {
          pausedByVisibility = true;
          isRunning = false;
          stopTicking();
          render();
        }
      } else if (pausedByVisibility) {
        pausedByVisibility = false;
        isRunning = true;
        startTicking();
        render();
      }
    });

    if (!document.hidden) startTicking();
    else { isRunning = false; pausedByVisibility = true; }
    render();
  }

  /* ========================================================================
     4. Reading Progress Bar
     ======================================================================== */
  function initReadingProgress() {
    const bar = document.querySelector('[data-reading-progress]');
    if (!bar) return;

    let ticking = false;
    function updateProgress() {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      bar.style.width = pct.toFixed(2) + '%';
      ticking = false;
    }

    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(updateProgress);
        ticking = true;
      }
    }, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    updateProgress();
  }

  /* ========================================================================
     5. Copy-Code Buttons
     ======================================================================== */
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }

  function initCopyButtons() {
    document.querySelectorAll('.copy-code-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const block = btn.closest('.code-block');
        const codeEl = block ? block.querySelector('pre code') : null;
        if (!codeEl) return;
        try {
          await copyText(codeEl.textContent || '');
          const orig = btn.textContent;
          btn.textContent = 'Copied ✓';
          window.setTimeout(() => { btn.textContent = orig; }, 1600);
        } catch (_) {
          btn.textContent = 'Failed';
        }
      });
    });
  }

  /* ========================================================================
     6. Active TOC Scroll Spy
     ======================================================================== */
  function initTocScrollSpy() {
    const links = Array.from(document.querySelectorAll('.toc-list a[href^="#"]'));
    if (links.length === 0) return;

    const pairs = links
      .map((a) => ({ link: a, el: document.getElementById(a.getAttribute('href').slice(1)) }))
      .filter((p) => p.el);
    if (pairs.length === 0) return;

    function updateActive() {
      const y = window.scrollY + 130;
      let current = pairs[0];
      for (const p of pairs) {
        if (p.el.offsetTop <= y) current = p;
      }
      pairs.forEach((p) => p.link.classList.toggle('active', p === current));
    }

    window.addEventListener('scroll', updateActive, { passive: true });
    updateActive();
  }

  /* ========================================================================
     7. Interactive Glossary Tooltips (Viewport-Clamped)
     ======================================================================== */
  function initGlossaryTooltips() {
    const terms = Array.from(document.querySelectorAll('.glossary-term[data-def]'));
    if (terms.length === 0) return;

    const pop = document.createElement('div');
    pop.className = 'glossary-popover';
    pop.setAttribute('role', 'tooltip');
    document.body.appendChild(pop);

    let activeTerm = null;

    function show(term) {
      activeTerm = term;
      pop.innerHTML =
        '<span class="glossary-popover-title">' + term.textContent.trim() + '</span>' +
        '<span>' + term.getAttribute('data-def') + '</span>';
      pop.classList.add('is-visible');

      const rect = term.getBoundingClientRect();
      const popRect = pop.getBoundingClientRect();
      let left = rect.left + rect.width / 2 - popRect.width / 2;
      left = Math.max(12, Math.min(window.innerWidth - popRect.width - 12, left));
      let top = rect.top - popRect.height - 10;
      if (top < 12) top = rect.bottom + 10;

      pop.style.left = left + 'px';
      pop.style.top = top + 'px';
    }

    function hide() {
      activeTerm = null;
      pop.classList.remove('is-visible');
    }

    terms.forEach((t) => {
      t.setAttribute('tabindex', '0');
      t.addEventListener('mouseenter', () => show(t));
      t.addEventListener('mouseleave', hide);
      t.addEventListener('focus', () => show(t));
      t.addEventListener('blur', hide);
      t.addEventListener('click', (e) => {
        e.stopPropagation();
        if (activeTerm === t) hide();
        else show(t);
      });
    });

    document.addEventListener('click', hide);
    window.addEventListener('scroll', hide, { passive: true });
  }

  /* ========================================================================
     8. KaTeX Auto-Render Initialization
     ======================================================================== */
  function initKaTeX() {
    if (typeof window.renderMathInElement !== 'function') return;
    window.renderMathInElement(document.body, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false },
        { left: '\\(', right: '\\)', display: false },
        { left: '\\[', right: '\\]', display: true }
      ],
      throwOnError: false,
      strict: false
    });
  }

  /* ========================================================================
     9. Safe Recursive-Descent Math Parser & Theme-Immersive Calculator
     ======================================================================== */
  function evaluateMathExpr(raw, ans) {
    const cleaned = String(raw || '')
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/π/g, 'pi')
      .trim();
    if (!cleaned) return { ok: true, value: 0, text: '0' };

    // Tokenizer
    const tokens = [];
    let i = 0;
    while (i < cleaned.length) {
      const ch = cleaned[i];
      if (/\s/.test(ch)) { i += 1; continue; }
      if (/[0-9.]/.test(ch)) {
        let num = '';
        let dots = 0;
        while (i < cleaned.length && /[0-9.]/.test(cleaned[i])) {
          if (cleaned[i] === '.') dots += 1;
          num += cleaned[i];
          i += 1;
        }
        if (dots > 1 || num === '.') throw new Error('Bad number');
        if (i < cleaned.length && (cleaned[i] === 'e' || cleaned[i] === 'E')) {
          const nxt = cleaned[i + 1];
          if (/[0-9+-]/.test(nxt || '')) {
            num += cleaned[i]; i += 1;
            if (cleaned[i] === '+' || cleaned[i] === '-') { num += cleaned[i]; i += 1; }
            while (i < cleaned.length && /[0-9]/.test(cleaned[i])) { num += cleaned[i]; i += 1; }
          }
        }
        tokens.push({ t: 'num', v: parseFloat(num) });
        continue;
      }
      if (/[a-zA-Z_]/.test(ch)) {
        let id = '';
        while (i < cleaned.length && /[a-zA-Z0-9_]/.test(cleaned[i])) { id += cleaned[i]; i += 1; }
        tokens.push({ t: 'id', v: id.toLowerCase() });
        continue;
      }
      if ('+-*/^%(),'.indexOf(ch) >= 0) {
        tokens.push({ t: ch, v: ch });
        i += 1;
        continue;
      }
      throw new Error('Unknown symbol "' + ch + '"');
    }

    // Insert implicit multiplication: num/)/const followed by id/(
    const CONSTS = { pi: Math.PI, e: Math.E, ans: typeof ans === 'number' && Number.isFinite(ans) ? ans : 0 };
    const expanded = [];
    for (let k = 0; k < tokens.length; k++) {
      const cur = tokens[k];
      expanded.push(cur);
      const next = tokens[k + 1];
      if (!next) continue;
      const curEndsVal = cur.t === 'num' || cur.t === ')' || (cur.t === 'id' && Object.prototype.hasOwnProperty.call(CONSTS, cur.v));
      const nextStartsVal = next.t === '(' || next.t === 'id' || next.t === 'num';
      if (curEndsVal && nextStartsVal) {
        expanded.push({ t: '*', v: '*' });
      }
    }

    let pos = 0;
    function peek() { return expanded[pos] || null; }
    function eat(type) {
      const tok = peek();
      if (!tok || (type && tok.t !== type)) throw new Error('Expected ' + (type || 'token'));
      pos += 1;
      return tok;
    }

    function callFunc(name, args) {
      const req = (n) => { if (args.length !== n) throw new Error(name + ' needs ' + n + ' arg(s)'); };
      switch (name) {
        case 'sqrt': req(1); if (args[0] < 0) throw new Error('sqrt(<0)'); return Math.sqrt(args[0]);
        case 'ln':   req(1); if (args[0] <= 0) throw new Error('ln(<=0)'); return Math.log(args[0]);
        case 'log':  req(1); if (args[0] <= 0) throw new Error('log(<=0)'); return Math.log10(args[0]);
        case 'log2': req(1); if (args[0] <= 0) throw new Error('log2(<=0)'); return Math.log2(args[0]);
        case 'exp':  req(1); return Math.exp(args[0]);
        case 'abs':  req(1); return Math.abs(args[0]);
        case 'sin':  req(1); return Math.sin(args[0]);
        case 'cos':  req(1); return Math.cos(args[0]);
        case 'tan':  req(1); return Math.tan(args[0]);
        case 'pow':  req(2); return Math.pow(args[0], args[1]);
        case 'sig':  req(1); return 1 / (1 + Math.exp(-args[0]));
        case 'tanh': req(1); return Math.tanh(args[0]);
        case 'ret':  req(2); if (Math.abs(1 - args[1]) < 1e-12) throw new Error('gamma=1'); return args[0] / (1 - args[1]);
        case 'dk':   req(2); if (args[1] <= 0) throw new Error('d_k<=0'); return args[0] / Math.sqrt(args[1]);
        case 'ucb': {
          if (args.length < 3 || args.length > 4) throw new Error('ucb(Q,t,N[,c])');
          const q = args[0], t = args[1], n = args[2], c = args.length === 4 ? args[3] : 1;
          if (t <= 0 || n <= 0) throw new Error('t,N must be >0');
          return q + c * Math.sqrt(Math.log(t) / n);
        }
        case 'soft': {
          if (args.length < 2) throw new Error('soft(a,b,...)');
          const m = Math.max.apply(null, args);
          const ex = args.map((x) => Math.exp(x - m));
          const z = ex.reduce((a, b) => a + b, 0);
          return { isSoftmax: true, probs: ex.map((e) => e / z) };
        }
        default: throw new Error('Unknown fn ' + name);
      }
    }

    function ensureNum(val) {
      if (typeof val !== 'number' || !Number.isFinite(val)) throw new Error('Invalid math op');
      return val;
    }

    function parseExpr() {
      let left = parseTerm();
      while (peek() && (peek().t === '+' || peek().t === '-')) {
        const op = eat().t;
        const right = parseTerm();
        left = op === '+' ? ensureNum(left) + ensureNum(right) : ensureNum(left) - ensureNum(right);
      }
      return left;
    }

    function parseTerm() {
      let left = parseUnary();
      while (peek() && (peek().t === '*' || peek().t === '/' || peek().t === '%')) {
        const op = eat().t;
        const right = parseUnary();
        if (op === '*') left = ensureNum(left) * ensureNum(right);
        else if (op === '/') {
          const r = ensureNum(right);
          if (r === 0) throw new Error('Divide by 0');
          left = ensureNum(left) / r;
        } else {
          left = ensureNum(left) % ensureNum(right);
        }
      }
      return left;
    }

    function parseUnary() {
      if (peek() && peek().t === '+') { eat('+'); return ensureNum(parseUnary()); }
      if (peek() && peek().t === '-') { eat('-'); return -ensureNum(parseUnary()); }
      return parsePower();
    }

    function parsePower() {
      let base = parsePrimary();
      if (peek() && peek().t === '^') {
        eat('^');
        const exp = parseUnary();
        return Math.pow(ensureNum(base), ensureNum(exp));
      }
      return base;
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new Error('Incomplete expr');
      if (tok.t === 'num') { eat('num'); return tok.v; }
      if (tok.t === '(') {
        eat('(');
        const v = parseExpr();
        eat(')');
        return v;
      }
      if (tok.t === 'id') {
        eat('id');
        if (peek() && peek().t === '(') {
          eat('(');
          const args = [];
          if (peek() && peek().t !== ')') {
            args.push(ensureNum(parseExpr()));
            while (peek() && peek().t === ',') {
              eat(',');
              args.push(ensureNum(parseExpr()));
            }
          }
          eat(')');
          return callFunc(tok.v, args);
        }
        if (Object.prototype.hasOwnProperty.call(CONSTS, tok.v)) return CONSTS[tok.v];
        throw new Error('Unknown var ' + tok.v);
      }
      throw new Error('Unexpected "' + tok.v + '"');
    }

    const res = parseExpr();
    if (pos < expanded.length) throw new Error('Trailing syntax');

    if (res && typeof res === 'object' && res.isSoftmax) {
      const formatted = '[' + res.probs.map((p) => p.toFixed(4)).join(', ') + ']';
      return { ok: true, value: res.probs[0], text: formatted, isArray: true };
    }
    if (typeof res !== 'number' || !Number.isFinite(res)) throw new Error('Overflow / NaN');
    const rounded = Math.abs(res) < 1e-12 ? 0 : res;
    const text = Number.isInteger(rounded) ? String(rounded) : parseFloat(rounded.toPrecision(10)).toString();
    return { ok: true, value: rounded, text: text, isArray: false };
  }

  // Expose safe parser for testing
  window.__jdnEvaluateMath = evaluateMathExpr;

  function initCalculator() {
    const navActions = document.querySelector('.nav-actions');
    if (!navActions || !document.body) return;

    const CALC_ICON_SVG =
      '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<rect x="2.5" y="1.5" width="11" height="13" rx="1.8" />' +
        '<rect x="4.6" y="3.6" width="6.8" height="2.6" rx="0.5" />' +
        '<circle cx="5.4" cy="9" r="0.7" fill="currentColor" stroke="none" />' +
        '<circle cx="8" cy="9" r="0.7" fill="currentColor" stroke="none" />' +
        '<circle cx="10.6" cy="9" r="0.7" fill="currentColor" stroke="none" />' +
        '<circle cx="5.4" cy="11.6" r="0.7" fill="currentColor" stroke="none" />' +
        '<circle cx="8" cy="11.6" r="0.7" fill="currentColor" stroke="none" />' +
        '<circle cx="10.6" cy="11.6" r="0.7" fill="currentColor" stroke="none" />' +
      '</svg>';

    const navBtn = document.createElement('button');
    navBtn.type = 'button';
    navBtn.className = 'nav-tool-btn';
    navBtn.setAttribute('data-calc-toggle', '');
    navBtn.setAttribute('aria-expanded', 'false');
    navBtn.setAttribute('aria-label', 'Toggle Scientific and ML/RL Calculator');
    navBtn.setAttribute('title', 'Scientific & ML/RL Calculator (Alt+C)');
    navBtn.innerHTML = CALC_ICON_SVG;

    const themeSlot = navActions.querySelector('[data-theme-toggle]');
    if (themeSlot) navActions.insertBefore(navBtn, themeSlot);
    else navActions.appendChild(navBtn);

    // Build Calculator Floating Window
    const win = document.createElement('section');
    win.className = 'jdn-calc-win';
    win.setAttribute('role', 'dialog');
    win.setAttribute('aria-label', 'Scientific and ML/RL Calculator');

    const SCI_KEYS = [
      { l: 'ln', v: 'ln(', cls: 'is-op' }, { l: 'log2', v: 'log2(', cls: 'is-op' }, { l: 'exp', v: 'exp(', cls: 'is-op' }, { l: '√', v: 'sqrt(', cls: 'is-op' }, { l: '^', v: '^', cls: 'is-op' },
      { l: '(', v: '(', cls: 'is-op' }, { l: ')', v: ')', cls: 'is-op' }, { l: 'π', v: 'pi', cls: 'is-op' }, { l: 'e', v: 'e', cls: 'is-op' }, { l: 'Ans', v: 'ans', cls: 'is-op' },
      { l: '7', v: '7' }, { l: '8', v: '8' }, { l: '9', v: '9' }, { l: '⌫', act: 'bs', cls: 'is-op' }, { l: 'C', act: 'clr', cls: 'is-op' },
      { l: '4', v: '4' }, { l: '5', v: '5' }, { l: '6', v: '6' }, { l: '×', v: '*', cls: 'is-op' }, { l: '÷', v: '/', cls: 'is-op' },
      { l: '1', v: '1' }, { l: '2', v: '2' }, { l: '3', v: '3' }, { l: '+', v: '+', cls: 'is-op' }, { l: '−', v: '-', cls: 'is-op' },
      { l: '0', v: '0' }, { l: '.', v: '.' }, { l: ',', v: ',' }, { l: '=', act: 'eq', cls: 'is-eq' }
    ];

    win.innerHTML =
      '<div class="jdn-calc-head" data-calc-drag title="Drag to move · Double-click to reset position">' +
        '<div class="jdn-calc-title-wrap">' +
          '<span class="jdn-calc-title" data-calc-title>Obsidian Calc</span>' +
          '<span class="jdn-calc-badge" data-calc-badge>STUDIO</span>' +
        '</div>' +
        '<button type="button" class="jdn-calc-close" data-calc-close aria-label="Close Calculator">×</button>' +
      '</div>' +
      '<div class="jdn-calc-tabs" role="tablist">' +
        '<button type="button" class="jdn-calc-tab is-active" data-ctab="sci" role="tab" aria-selected="true">SCI</button>' +
        '<button type="button" class="jdn-calc-tab" data-ctab="ml" role="tab" aria-selected="false">ML·RL</button>' +
        '<button type="button" class="jdn-calc-tab" data-ctab="tape" role="tab" aria-selected="false">TAPE</button>' +
      '</div>' +
      '<div class="jdn-calc-screen">' +
        '<div class="jdn-calc-expr-row">' +
          '<input type="text" class="jdn-calc-expr" data-calc-input placeholder="e.g. ucb(1.5, 9, 3, 1)" aria-label="Math expression" autocomplete="off" spellcheck="false" />' +
        '</div>' +
        '<div class="jdn-calc-res-row">' +
          '<button type="button" class="jdn-calc-copy" data-calc-copy>COPY</button>' +
          '<div class="jdn-calc-result" data-calc-result>0</div>' +
        '</div>' +
        '<div class="jdn-calc-easter" data-calc-easter></div>' +
      '</div>' +
      '<div class="jdn-calc-pane is-active" data-cpane="sci">' +
        '<div class="jdn-calc-grid">' +
          SCI_KEYS.map((k) =>
            '<button type="button" class="jdn-calc-key ' + (k.cls || '') + '"' +
              (k.v ? ' data-ckey="' + k.v + '"' : '') +
              (k.act ? ' data-cact="' + k.act + '"' : '') + '>' + k.l + '</button>'
          ).join('') +
        '</div>' +
      '</div>' +
      '<div class="jdn-calc-pane" data-cpane="ml">' +
        '<div class="jdn-ml-grid">' +
          '<button type="button" class="jdn-ml-btn" data-ckey="sig("><strong>sig(x)</strong><span>Sigmoid 1/(1+e⁻ˣ)</span></button>' +
          '<button type="button" class="jdn-ml-btn" data-ckey="tanh("><strong>tanh(x)</strong><span>Hyperbolic tan</span></button>' +
          '<button type="button" class="jdn-ml-btn" data-ckey="soft("><strong>soft(a,b,…)</strong><span>Stable Softmax</span></button>' +
          '<button type="button" class="jdn-ml-btn" data-ckey="ucb("><strong>ucb(Q,t,N,c)</strong><span>Q + c√(ln t / N)</span></button>' +
          '<button type="button" class="jdn-ml-btn" data-ckey="ret("><strong>ret(R, γ)</strong><span>Ceiling R/(1−γ)</span></button>' +
          '<button type="button" class="jdn-ml-btn" data-ckey="dk("><strong>dk(s, d_k)</strong><span>Scaled score s/√d</span></button>' +
        '</div>' +
        '<div class="jdn-ml-presets">' +
          '<button type="button" class="jdn-ml-chip" data-cpreset="ret(10, 0.8)">Drone Ceiling</button>' +
          '<button type="button" class="jdn-ml-chip" data-cpreset="ucb(1.5, 9, 3, 1)">UCB t=9</button>' +
          '<button type="button" class="jdn-ml-chip" data-cpreset="soft(1.25, 1.50, 0, 1.00)">Soft Q9</button>' +
          '<button type="button" class="jdn-ml-chip" data-cpreset="10 + 0.8*(0.4*30 + 0.6*21.6667)">Bellman High</button>' +
          '<button type="button" class="jdn-ml-chip" data-cpreset="dk(2, 4)">Attn s/√4</button>' +
        '</div>' +
      '</div>' +
      '<div class="jdn-calc-pane" data-cpane="tape">' +
        '<div class="jdn-tape-list" data-ctape-list></div>' +
        '<button type="button" class="jdn-calc-key is-op" data-ctape-clear style="width:100%;height:30px;font-size:0.72rem;">Clear Tape</button>' +
      '</div>';

    document.body.appendChild(win);

    const inputEl = win.querySelector('[data-calc-input]');
    const resultEl = win.querySelector('[data-calc-result]');
    const easterEl = win.querySelector('[data-calc-easter]');
    const titleEl = win.querySelector('[data-calc-title]');
    const badgeEl = win.querySelector('[data-calc-badge]');
    const eqBtn = win.querySelector('[data-cact="eq"]');
    const tapeListEl = win.querySelector('[data-ctape-list]');
    const TAPE_KEY = 'jdn_calc_tape_v1';

    let lastAns = 0;
    let tape = [];
    try { tape = JSON.parse(sessionStorage.getItem(TAPE_KEY) || '[]'); } catch (_) { tape = []; }

    function curPersona() {
      const t = resolveTheme(document.documentElement.getAttribute('data-theme') || 'dark');
      return THEME_REGISTRY[t] || THEME_REGISTRY.dark;
    }

    function syncCalcPersona() {
      const p = curPersona();
      titleEl.textContent = p.calcTitle;
      badgeEl.textContent = p.calcBadge;
      if (eqBtn) eqBtn.textContent = p.eqLabel;
    }

    function renderTape() {
      if (!tape.length) {
        tapeListEl.innerHTML = '<div style="text-align:center;color:var(--w-screen-sub);font-size:0.74rem;padding:1.2rem 0;">No calculations yet.</div>';
        return;
      }
      tapeListEl.innerHTML = tape.map((item, idx) =>
        '<button type="button" class="jdn-tape-item" data-tape-idx="' + idx + '">' +
          '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + item.expr + '</span>' +
          '<span class="jdn-tape-res">= ' + item.res + '</span>' +
        '</button>'
      ).join('');
      tapeListEl.querySelectorAll('[data-tape-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const it = tape[parseInt(btn.getAttribute('data-tape-idx'), 10)];
          if (!it) return;
          inputEl.value = it.expr;
          resultEl.textContent = it.res;
          switchTab('sci');
          inputEl.focus();
        });
      });
    }

    function switchTab(name) {
      win.querySelectorAll('[data-ctab]').forEach((b) => {
        const on = b.getAttribute('data-ctab') === name;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });
      win.querySelectorAll('[data-cpane]').forEach((p) => {
        p.classList.toggle('is-active', p.getAttribute('data-cpane') === name);
      });
      if (name === 'tape') renderTape();
    }

    function evaluateNow() {
      const expr = inputEl.value.trim();
      const p = curPersona();
      if (p.onKey) p.onKey();
      easterEl.classList.remove('is-visible');
      if (!expr) { resultEl.textContent = '0'; return; }
      try {
        const out = evaluateMathExpr(expr, lastAns);
        resultEl.textContent = out.text;
        lastAns = out.value;
        tape.unshift({ expr: expr, res: out.text });
        tape = tape.slice(0, 8);
        try { sessionStorage.setItem(TAPE_KEY, JSON.stringify(tape)); } catch (_) {}
        if (p.easter && !out.isArray && Math.abs(out.value - p.easter.value) < 1e-9) {
          easterEl.textContent = p.easter.msg;
          easterEl.classList.add('is-visible');
          if (typeof p.easter.fx === 'function') p.easter.fx();
        }
      } catch (err) {
        resultEl.textContent = 'ERR: ' + (err && err.message ? err.message : 'Syntax');
      }
    }

    function toggleCalc(forceOpen) {
      const open = typeof forceOpen === 'boolean' ? forceOpen : !win.classList.contains('is-open');
      win.classList.toggle('is-open', open);
      navBtn.setAttribute('aria-expanded', String(open));
      if (open) {
        syncCalcPersona();
        window.setTimeout(() => inputEl.focus(), 30);
      }
    }
    window.__jdnToggleCalc = toggleCalc;

    navBtn.addEventListener('click', () => toggleCalc());
    win.querySelector('[data-calc-close]').addEventListener('click', () => toggleCalc(false));

    win.querySelectorAll('[data-ctab]').forEach((b) => {
      b.addEventListener('click', () => switchTab(b.getAttribute('data-ctab')));
    });

    win.querySelectorAll('[data-ckey]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = curPersona();
        if (p.onKey) p.onKey();
        const ins = btn.getAttribute('data-ckey');
        const start = inputEl.selectionStart != null ? inputEl.selectionStart : inputEl.value.length;
        const end = inputEl.selectionEnd != null ? inputEl.selectionEnd : inputEl.value.length;
        inputEl.value = inputEl.value.slice(0, start) + ins + inputEl.value.slice(end);
        inputEl.focus();
        inputEl.setSelectionRange(start + ins.length, start + ins.length);
      });
    });

    win.querySelectorAll('[data-cpreset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        inputEl.value = btn.getAttribute('data-cpreset');
        evaluateNow();
      });
    });

    win.querySelector('[data-cact="bs"]').addEventListener('click', () => {
      const p = curPersona(); if (p.onKey) p.onKey();
      inputEl.value = inputEl.value.slice(0, -1);
      inputEl.focus();
    });

    win.querySelector('[data-cact="clr"]').addEventListener('click', () => {
      const p = curPersona(); if (p.onKey) p.onKey();
      inputEl.value = '';
      resultEl.textContent = '0';
      easterEl.classList.remove('is-visible');
      inputEl.focus();
    });

    eqBtn.addEventListener('click', evaluateNow);

    const copyBtn = win.querySelector('[data-calc-copy]');
    copyBtn.addEventListener('click', async () => {
      try {
        await copyText(resultEl.textContent || '0');
        copyBtn.textContent = 'OK ✓';
        window.setTimeout(() => { copyBtn.textContent = 'COPY'; }, 1200);
      } catch (_) {}
    });

    win.querySelector('[data-ctape-clear]').addEventListener('click', () => {
      tape = [];
      try { sessionStorage.removeItem(TAPE_KEY); } catch (_) {}
      renderTape();
    });

    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); evaluateNow(); }
      else if (e.key === 'Escape') { e.preventDefault(); toggleCalc(false); }
    });

    // Global Alt+C toggle & Escape close when calculator has focus
    document.addEventListener('keydown', (e) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'c') {
        const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') {
          if (document.activeElement !== inputEl) return;
        }
        e.preventDefault();
        toggleCalc();
      } else if (e.key === 'Escape' && win.classList.contains('is-open') && win.contains(document.activeElement)) {
        toggleCalc(false);
      }
    });

    // Pointer Drag on Header (viewport-clamped; double-click resets)
    const dragHead = win.querySelector('[data-calc-drag]');
    let dragState = null;
    dragHead.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      const rect = win.getBoundingClientRect();
      dragState = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
      win.classList.add('is-dragging');
      dragHead.setPointerCapture(e.pointerId);
    });
    dragHead.addEventListener('pointermove', (e) => {
      if (!dragState) return;
      const w = win.offsetWidth, h = win.offsetHeight;
      const left = Math.max(8, Math.min(window.innerWidth - w - 8, e.clientX - dragState.dx));
      const top = Math.max(8, Math.min(window.innerHeight - h - 8, e.clientY - dragState.dy));
      win.style.left = left + 'px';
      win.style.top = top + 'px';
      win.style.bottom = 'auto';
      win.style.right = 'auto';
    });
    const endDrag = () => { dragState = null; win.classList.remove('is-dragging'); };
    dragHead.addEventListener('pointerup', endDrag);
    dragHead.addEventListener('pointercancel', endDrag);
    dragHead.addEventListener('dblclick', () => {
      win.style.left = '20px';
      win.style.bottom = '20px';
      win.style.top = 'auto';
      win.style.right = 'auto';
    });

    window.addEventListener('jdn-theme-change', syncCalcPersona);
    syncCalcPersona();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initGlobalSearch();
    initStudyTimer();
    initReadingProgress();
    initCopyButtons();
    initTocScrollSpy();
    initGlossaryTooltips();
    initKaTeX();
    initCalculator();
  });

  window.addEventListener('load', initKaTeX);
})();
