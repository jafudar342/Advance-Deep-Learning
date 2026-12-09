/* ==========================================================================
   Jafar's Deep Notes — Per-User Reading Bookmarks & Sticky Notes (Supabase)
   Reuses the single authenticated Supabase client exposed by auth-gate.js
   via window.__JDN_AUTH__ and listens for jdn:auth-ready / jdn:auth-cleared.
   ========================================================================== */
(function () {
  'use strict';

  var STYLE_ID = 'jdn-study-tools-style';
  var BAR_ID = 'jdn-study-bar';
  var RESUME_ID = 'jdn-resume-bar';
  var DRAWER_ID = 'jdn-notes-drawer';
  var BACKDROP_ID = 'jdn-notes-backdrop';
  var CONTINUE_ID = 'jdn-continue-card';
  var COLORS = ['amber', 'cyan', 'rose', 'emerald'];

  var state = {
    client: null,
    user: null,
    pagePath: '',
    isHome: false,
    isStudyPage: false,
    bookmark: null,
    notes: [],
    drawerOpen: false,
    saveTimers: {}
  };

  function normalizePagePath(pathname) {
    var p = (pathname || '/').replace(/\\/g, '/');
    p = p.replace(/^\/Advance-Deep-Learning(\/|$)/i, '/');
    p = p.replace(/^\/+/, '');
    if (!p || p.slice(-1) === '/') {
      p += 'index.html';
    }
    return p;
  }

  function detectPageKind(pagePath) {
    var isHome = pagePath === 'index.html';
    var isHub =
      isHome ||
      /^(adl|drl|special)\.html$/i.test(pagePath) ||
      /(^|\/)index\.html$/i.test(pagePath);
    var isStudyPage =
      !isHub ||
      !!document.querySelector('.chapter-article') ||
      document.documentElement.classList.contains('jdn-workbook');
    return { isHome: isHome, isStudyPage: isStudyPage };
  }

  function cleanText(str, maxLen) {
    var s = String(str || '').replace(/\s+/g, ' ').trim();
    if (maxLen && s.length > maxLen) {
      return s.slice(0, maxLen - 1).trim() + '…';
    }
    return s;
  }

  function getPageTitle() {
    var h1 = document.querySelector('.chapter-header h1, main h1, h1');
    if (h1 && cleanText(h1.textContent)) {
      return cleanText(h1.textContent, 140);
    }
    return cleanText((document.title || 'Untitled Page').split('—')[0].split('·')[0], 140);
  }

  function getScrollPct() {
    var doc = document.documentElement;
    var body = document.body;
    var scrollTop = window.pageYOffset || doc.scrollTop || (body ? body.scrollTop : 0) || 0;
    var scrollHeight = Math.max(
      doc.scrollHeight || 0,
      body ? body.scrollHeight || 0 : 0
    );
    var clientHeight = window.innerHeight || doc.clientHeight || 0;
    var maxScroll = scrollHeight - clientHeight;
    if (maxScroll <= 0) return 0;
    var pct = Math.round((scrollTop / maxScroll) * 100);
    return Math.max(0, Math.min(100, pct));
  }

  function isElementVisible(el) {
    if (!el) return false;
    var rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return false;
    var style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden';
  }

  function findNearestVisibleHeading() {
    var root =
      document.querySelector('.chapter-article') ||
      document.querySelector('.page.active') ||
      document.querySelector('main') ||
      document.body;

    var nodes = root
      ? root.querySelectorAll('section[id] > h2, section[id] > h3, h2[id], h3[id], .chapter-section[id] h2, h2, h3')
      : [];

    var best = null;
    var firstVisible = null;
    var threshold = 150;

    for (var i = 0; i < nodes.length; i++) {
      var h = nodes[i];
      if (!isElementVisible(h)) continue;
      if (h.closest('#' + DRAWER_ID) || h.closest('#' + RESUME_ID)) continue;

      var targetId = h.id || '';
      if (!targetId) {
        var sec = h.closest('section[id], div[id], article[id]');
        if (sec && sec.id && sec.id !== DRAWER_ID && sec.id !== RESUME_ID) {
          targetId = sec.id;
        }
      }
      var text = cleanText(h.textContent, 110);
      if (!text) continue;

      var item = { id: targetId, text: text };
      if (!firstVisible) firstVisible = item;

      var top = h.getBoundingClientRect().top;
      if (top <= threshold) {
        best = item;
      } else {
        break;
      }
    }

    if (best) return best;
    if (firstVisible) return firstVisible;

    var hashId = (window.location.hash || '').replace(/^#/, '');
    return {
      id: hashId,
      text: getPageTitle()
    };
  }

  function jumpToTarget(headingId, scrollPct) {
    if (headingId) {
      // Handle DRL Unit 02 Workbook hash chapters cleanly if present
      if (
        document.documentElement.classList.contains('jdn-workbook') &&
        /^ch\d+$/i.test(headingId) &&
        window.location.hash !== '#' + headingId
      ) {
        window.location.hash = '#' + headingId;
        return;
      }
      var el = document.getElementById(headingId);
      if (el && isElementVisible(el)) {
        try {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        } catch (_) {
          el.scrollIntoView(true);
          return;
        }
      }
    }
    var pct = typeof scrollPct === 'number' ? scrollPct : 0;
    var doc = document.documentElement;
    var maxScroll = Math.max(0, (doc.scrollHeight || 0) - (window.innerHeight || 0));
    var y = Math.round((pct / 100) * maxScroll);
    try {
      window.scrollTo({ top: y, behavior: 'smooth' });
    } catch (_) {
      window.scrollTo(0, y);
    }
  }

  function formatRelativeTime(iso) {
    if (!iso) return '';
    var ts = Date.parse(iso);
    if (isNaN(ts)) return '';
    var diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return Math.floor(diffSec / 60) + 'm ago';
    if (diffSec < 86400) return Math.floor(diffSec / 3600) + 'h ago';
    if (diffSec < 604800) return Math.floor(diffSec / 86400) + 'd ago';
    try {
      return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch (_) {
      return '';
    }
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      /* Theme-aware tokens for Study Tools */
      ':root {',
      '  --st-surface: rgba(15, 23, 42, 0.94);',
      '  --st-surface-2: rgba(30, 41, 59, 0.88);',
      '  --st-ink: #eef2ff;',
      '  --st-muted: #94a3b8;',
      '  --st-border: rgba(148, 163, 184, 0.28);',
      '  --st-accent: #38bdf8;',
      '  --st-accent-ink: #07111f;',
      '  --st-radius: 14px;',
      '  --st-shadow: 0 16px 40px rgba(0, 0, 0, 0.45);',
      '}',
      '[data-theme="light"] {',
      '  --st-surface: rgba(255, 255, 255, 0.97);',
      '  --st-surface-2: #f8fafc;',
      '  --st-ink: #0f172a;',
      '  --st-muted: #475569;',
      '  --st-border: #cbd5e1;',
      '  --st-accent: #2563eb;',
      '  --st-accent-ink: #ffffff;',
      '  --st-shadow: 0 14px 36px rgba(15, 23, 42, 0.14);',
      '}',
      '[data-theme="cyberpunk"] {',
      '  --st-surface: #0d1021;',
      '  --st-surface-2: #141935;',
      '  --st-ink: #eef4ff;',
      '  --st-muted: #8ba5c9;',
      '  --st-border: rgba(0, 240, 255, 0.42);',
      '  --st-accent: #fcee0a;',
      '  --st-accent-ink: #06050b;',
      '  --st-radius: 2px;',
      '  --st-shadow: 0 0 28px rgba(0, 240, 255, 0.18);',
      '}',
      '[data-theme="mw"] {',
      '  --st-surface: #0d130f;',
      '  --st-surface-2: #131c16;',
      '  --st-ink: #e6efe8;',
      '  --st-muted: #8ca393;',
      '  --st-border: rgba(57, 255, 122, 0.36);',
      '  --st-accent: #39ff7a;',
      '  --st-accent-ink: #060a07;',
      '  --st-radius: 4px;',
      '  --st-shadow: 0 0 24px rgba(57, 255, 122, 0.14);',
      '}',

      /* Floating bottom-right study toolbar */
      '#' + BAR_ID + ' {',
      '  position: fixed; right: 18px; bottom: 18px; z-index: 970;',
      '  display: inline-flex; align-items: center; gap: 6px;',
      '  padding: 6px; border-radius: var(--st-radius);',
      '  background: var(--st-surface); color: var(--st-ink);',
      '  border: 1px solid var(--st-border); box-shadow: var(--st-shadow);',
      '  backdrop-filter: blur(14px);',
      '  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;',
      '}',
      '[data-theme="mw"] #' + BAR_ID + ' { bottom: 68px; }',
      '#' + BAR_ID + ' .jdn-st-btn {',
      '  appearance: none; border: 1px solid transparent; background: transparent; color: var(--st-ink);',
      '  display: inline-flex; align-items: center; gap: 6px;',
      '  padding: 7px 11px; border-radius: calc(var(--st-radius) - 4px);',
      '  font: inherit; font-size: 0.8rem; font-weight: 600; cursor: pointer;',
      '  transition: background 0.15s ease, border-color 0.15s ease, transform 0.1s ease;',
      '  white-space: nowrap;',
      '}',
      '#' + BAR_ID + ' .jdn-st-btn:hover { background: var(--st-surface-2); border-color: var(--st-border); }',
      '#' + BAR_ID + ' .jdn-st-btn.is-saved { border-color: var(--st-accent); }',
      '#' + BAR_ID + ' .jdn-st-badge {',
      '  min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px;',
      '  display: inline-flex; align-items: center; justify-content: center;',
      '  font-size: 0.7rem; font-weight: 700;',
      '  background: var(--st-accent); color: var(--st-accent-ink);',
      '}',
      '@media (max-width: 540px) {',
      '  #' + BAR_ID + ' { right: 10px; bottom: 10px; padding: 5px; gap: 4px; }',
      '  [data-theme="mw"] #' + BAR_ID + ' { bottom: 60px; }',
      '  #' + BAR_ID + ' .jdn-st-btn { padding: 6px 9px; font-size: 0.76rem; }',
      '}',

      /* Resume bar */
      '#' + RESUME_ID + ' {',
      '  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;',
      '  margin: 0 0 18px 0; padding: 11px 14px; border-radius: var(--st-radius);',
      '  background: var(--st-surface); color: var(--st-ink);',
      '  border: 1px solid var(--st-border); border-left: 3px solid var(--st-accent);',
      '  box-shadow: var(--st-shadow); font-size: 0.86rem;',
      '  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;',
      '}',
      '.jdn-workbook #' + RESUME_ID + ' { margin: 12px auto; max-width: 960px; }',
      '#' + RESUME_ID + ' .jdn-resume-text { min-width: 0; flex: 1 1 220px; line-height: 1.4; }',
      '#' + RESUME_ID + ' .jdn-resume-label { color: var(--st-muted); font-size: 0.78rem; margin-right: 6px; }',
      '#' + RESUME_ID + ' .jdn-resume-actions { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }',
      '#' + RESUME_ID + ' .jdn-res-btn {',
      '  appearance: none; border: 1px solid var(--st-border); background: var(--st-surface-2); color: var(--st-ink);',
      '  padding: 5px 10px; border-radius: 8px; font: inherit; font-size: 0.78rem; font-weight: 600; cursor: pointer;',
      '}',
      '#' + RESUME_ID + ' .jdn-res-btn.is-primary {',
      '  background: var(--st-accent); color: var(--st-accent-ink); border-color: transparent;',
      '}',

      /* Continue Reading panel on index.html */
      '#' + CONTINUE_ID + ' {',
      '  margin: 0 0 26px 0; padding: 18px 20px; border-radius: var(--st-radius);',
      '  background: var(--st-surface); color: var(--st-ink);',
      '  border: 1px solid var(--st-border); box-shadow: var(--st-shadow);',
      '  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;',
      '}',
      '#' + CONTINUE_ID + ' .jdn-cont-head {',
      '  display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px;',
      '}',
      '#' + CONTINUE_ID + ' .jdn-cont-title { margin: 0; font-size: 0.98rem; font-weight: 700; }',
      '#' + CONTINUE_ID + ' .jdn-cont-sub { font-size: 0.78rem; color: var(--st-muted); }',
      '#' + CONTINUE_ID + ' .jdn-cont-list {',
      '  display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 10px;',
      '}',
      '#' + CONTINUE_ID + ' .jdn-cont-item {',
      '  display: flex; align-items: flex-start; justify-content: space-between; gap: 8px;',
      '  padding: 11px 12px; border-radius: calc(var(--st-radius) - 4px);',
      '  background: var(--st-surface-2); border: 1px solid var(--st-border);',
      '  transition: border-color 0.15s ease, transform 0.12s ease;',
      '}',
      '#' + CONTINUE_ID + ' .jdn-cont-item:hover { border-color: var(--st-accent); transform: translateY(-1px); }',
      '#' + CONTINUE_ID + ' .jdn-cont-link {',
      '  flex: 1 1 auto; min-width: 0; text-decoration: none; color: inherit; display: block;',
      '}',
      '#' + CONTINUE_ID + ' .jdn-cont-page {',
      '  font-size: 0.86rem; font-weight: 700; line-height: 1.3; margin-bottom: 3px;',
      '  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;',
      '}',
      '#' + CONTINUE_ID + ' .jdn-cont-sec {',
      '  font-size: 0.76rem; color: var(--st-muted); margin-bottom: 6px;',
      '  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;',
      '}',
      '#' + CONTINUE_ID + ' .jdn-cont-meta {',
      '  display: flex; align-items: center; gap: 8px; font-size: 0.72rem; color: var(--st-muted);',
      '}',
      '#' + CONTINUE_ID + ' .jdn-cont-pct {',
      '  padding: 1px 6px; border-radius: 999px; font-weight: 700;',
      '  background: var(--st-accent); color: var(--st-accent-ink);',
      '}',
      '#' + CONTINUE_ID + ' .jdn-cont-rm {',
      '  appearance: none; border: 0; background: transparent; color: var(--st-muted);',
      '  font-size: 1rem; line-height: 1; padding: 2px 5px; cursor: pointer; border-radius: 6px;',
      '}',
      '#' + CONTINUE_ID + ' .jdn-cont-rm:hover { color: #ef4444; background: rgba(239, 68, 68, 0.12); }',

      /* Sticky Notes Slide-Over Drawer */
      '#' + BACKDROP_ID + ' {',
      '  position: fixed; inset: 0; z-index: 1040; background: rgba(2, 6, 23, 0.45);',
      '  opacity: 0; pointer-events: none; transition: opacity 0.2s ease;',
      '}',
      '#' + BACKDROP_ID + '.is-open { opacity: 1; pointer-events: auto; }',
      '#' + DRAWER_ID + ' {',
      '  position: fixed; top: 0; right: 0; bottom: 0; z-index: 1050;',
      '  width: 370px; max-width: 94vw; display: flex; flex-direction: column;',
      '  background: var(--st-surface); color: var(--st-ink);',
      '  border-left: 1px solid var(--st-border); box-shadow: var(--st-shadow);',
      '  transform: translateX(105%); transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);',
      '  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;',
      '}',
      '#' + DRAWER_ID + '.is-open { transform: translateX(0); }',
      '#' + DRAWER_ID + ' .jdn-nd-head {',
      '  display: flex; align-items: center; justify-content: space-between; gap: 8px;',
      '  padding: 15px 16px; border-bottom: 1px solid var(--st-border);',
      '}',
      '#' + DRAWER_ID + ' .jdn-nd-title { margin: 0; font-size: 0.96rem; font-weight: 700; }',
      '#' + DRAWER_ID + ' .jdn-nd-head-actions { display: inline-flex; align-items: center; gap: 6px; }',
      '#' + DRAWER_ID + ' .jdn-nd-new {',
      '  appearance: none; border: 0; border-radius: 8px; padding: 6px 11px;',
      '  background: var(--st-accent); color: var(--st-accent-ink);',
      '  font: inherit; font-size: 0.78rem; font-weight: 700; cursor: pointer;',
      '}',
      '#' + DRAWER_ID + ' .jdn-nd-close {',
      '  appearance: none; border: 1px solid var(--st-border); background: transparent; color: var(--st-ink);',
      '  width: 30px; height: 30px; border-radius: 8px; font-size: 1rem; cursor: pointer;',
      '}',
      '#' + DRAWER_ID + ' .jdn-nd-body {',
      '  flex: 1 1 auto; overflow-y: auto; padding: 14px 16px 24px; display: flex; flex-direction: column; gap: 12px;',
      '}',
      '#' + DRAWER_ID + ' .jdn-nd-empty {',
      '  padding: 24px 14px; text-align: center; color: var(--st-muted); font-size: 0.84rem; line-height: 1.5;',
      '  border: 1px dashed var(--st-border); border-radius: var(--st-radius);',
      '}',

      /* Note Card + 4 Colors */
      '#' + DRAWER_ID + ' .jdn-note-card {',
      '  border-radius: calc(var(--st-radius) - 2px); padding: 10px 11px;',
      '  border: 1px solid var(--st-border); border-left-width: 4px;',
      '  background: var(--st-surface-2); display: flex; flex-direction: column; gap: 8px;',
      '}',
      '#' + DRAWER_ID + ' .jdn-note-card[data-color="amber"] { border-left-color: #f59e0b; background: rgba(245, 158, 11, 0.09); }',
      '#' + DRAWER_ID + ' .jdn-note-card[data-color="cyan"] { border-left-color: #06b6d4; background: rgba(6, 182, 212, 0.09); }',
      '#' + DRAWER_ID + ' .jdn-note-card[data-color="rose"] { border-left-color: #f43f5e; background: rgba(244, 63, 94, 0.09); }',
      '#' + DRAWER_ID + ' .jdn-note-card[data-color="emerald"] { border-left-color: #10b981; background: rgba(16, 185, 129, 0.09); }',
      '#' + DRAWER_ID + ' .jdn-note-top {',
      '  display: flex; align-items: center; justify-content: space-between; gap: 8px;',
      '}',
      '#' + DRAWER_ID + ' .jdn-note-sec {',
      '  appearance: none; border: 1px solid var(--st-border); background: var(--st-surface); color: var(--st-ink);',
      '  padding: 3px 8px; border-radius: 999px; font: inherit; font-size: 0.72rem; font-weight: 600;',
      '  cursor: pointer; max-width: 205px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;',
      '}',
      '#' + DRAWER_ID + ' .jdn-note-sec:hover { border-color: var(--st-accent); }',
      '#' + DRAWER_ID + ' .jdn-note-colors { display: inline-flex; align-items: center; gap: 5px; }',
      '#' + DRAWER_ID + ' .jdn-color-dot {',
      '  width: 14px; height: 14px; border-radius: 50%; border: 2px solid transparent; padding: 0; cursor: pointer;',
      '}',
      '#' + DRAWER_ID + ' .jdn-color-dot.is-active { border-color: var(--st-ink); transform: scale(1.12); }',
      '#' + DRAWER_ID + ' .jdn-color-dot[data-c="amber"] { background: #f59e0b; }',
      '#' + DRAWER_ID + ' .jdn-color-dot[data-c="cyan"] { background: #06b6d4; }',
      '#' + DRAWER_ID + ' .jdn-color-dot[data-c="rose"] { background: #f43f5e; }',
      '#' + DRAWER_ID + ' .jdn-color-dot[data-c="emerald"] { background: #10b981; }',
      '#' + DRAWER_ID + ' .jdn-note-ta {',
      '  width: 100%; min-height: 76px; box-sizing: border-box; resize: vertical;',
      '  padding: 8px 9px; border-radius: 8px; border: 1px solid var(--st-border);',
      '  background: var(--st-surface); color: var(--st-ink);',
      '  font: inherit; font-size: 0.84rem; line-height: 1.45; outline: none;',
      '}',
      '#' + DRAWER_ID + ' .jdn-note-ta:focus { border-color: var(--st-accent); }',
      '#' + DRAWER_ID + ' .jdn-note-foot {',
      '  display: flex; align-items: center; justify-content: space-between; font-size: 0.72rem; color: var(--st-muted);',
      '}',
      '#' + DRAWER_ID + ' .jdn-note-del {',
      '  appearance: none; border: 0; background: transparent; color: var(--st-muted);',
      '  font: inherit; font-size: 0.73rem; font-weight: 600; cursor: pointer; padding: 2px 6px; border-radius: 6px;',
      '}',
      '#' + DRAWER_ID + ' .jdn-note-del:hover { color: #ef4444; background: rgba(239, 68, 68, 0.12); }'
    ].join('\n');
    (document.head || document.documentElement).appendChild(style);
  }

  function removeEl(id) {
    var el = document.getElementById(id);
    if (el) el.remove();
  }

  function teardownAll() {
    Object.keys(state.saveTimers).forEach(function (k) {
      clearTimeout(state.saveTimers[k]);
    });
    state.saveTimers = {};
    state.client = null;
    state.user = null;
    state.bookmark = null;
    state.notes = [];
    state.drawerOpen = false;
    removeEl(BAR_ID);
    removeEl(RESUME_ID);
    removeEl(DRAWER_ID);
    removeEl(BACKDROP_ID);
    removeEl(CONTINUE_ID);
  }

  /* ==================== BOOKMARKS ==================== */

  function renderResumeBar() {
    removeEl(RESUME_ID);
    if (!state.bookmark || !state.isStudyPage) return;

    var bar = document.createElement('div');
    bar.id = RESUME_ID;
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Resume reading bookmark');

    var textWrap = document.createElement('div');
    textWrap.className = 'jdn-resume-text';

    var lbl = document.createElement('span');
    lbl.className = 'jdn-resume-label';
    lbl.textContent = 'Resume where you left off:';
    textWrap.appendChild(lbl);

    var strong = document.createElement('strong');
    var headingLabel = state.bookmark.heading_text || state.bookmark.page_title || 'Saved position';
    var pct = typeof state.bookmark.scroll_pct === 'number' ? state.bookmark.scroll_pct : 0;
    strong.textContent = headingLabel + ' (' + pct + '%)';
    textWrap.appendChild(strong);

    var actions = document.createElement('div');
    actions.className = 'jdn-resume-actions';

    var jumpBtn = document.createElement('button');
    jumpBtn.type = 'button';
    jumpBtn.className = 'jdn-res-btn is-primary';
    jumpBtn.textContent = 'Jump';
    jumpBtn.addEventListener('click', function () {
      jumpToTarget(state.bookmark.heading_id, state.bookmark.scroll_pct);
    });

    var clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'jdn-res-btn';
    clearBtn.textContent = 'Clear';
    clearBtn.addEventListener('click', function () {
      clearCurrentBookmark();
    });

    var dismissBtn = document.createElement('button');
    dismissBtn.type = 'button';
    dismissBtn.className = 'jdn-res-btn';
    dismissBtn.setAttribute('aria-label', 'Dismiss resume bar');
    dismissBtn.textContent = '×';
    dismissBtn.addEventListener('click', function () {
      removeEl(RESUME_ID);
    });

    actions.appendChild(jumpBtn);
    actions.appendChild(clearBtn);
    actions.appendChild(dismissBtn);

    bar.appendChild(textWrap);
    bar.appendChild(actions);

    var article = document.querySelector('.chapter-article');
    if (article) {
      article.insertBefore(bar, article.firstChild);
    } else {
      var wbBar = document.querySelector('.bar');
      if (wbBar && wbBar.parentNode) {
        wbBar.parentNode.insertBefore(bar, wbBar.nextSibling);
      } else if (document.body) {
        document.body.insertBefore(bar, document.body.firstChild);
      }
    }
  }

  function updateToolbarBookmarkLabel(flashText) {
    var btn = document.querySelector('#' + BAR_ID + ' [data-st-bookmark]');
    if (!btn) return;
    if (flashText) {
      btn.textContent = flashText;
      btn.classList.add('is-saved');
      return;
    }
    if (state.bookmark) {
      var pct = typeof state.bookmark.scroll_pct === 'number' ? state.bookmark.scroll_pct : 0;
      btn.textContent = '🔖 Saved · ' + pct + '%';
      btn.classList.add('is-saved');
    } else {
      btn.textContent = '🔖 Bookmark Here';
      btn.classList.remove('is-saved');
    }
  }

  function saveCurrentBookmark() {
    if (!state.client || !state.user) return;
    var h = findNearestVisibleHeading();
    var pct = getScrollPct();
    var payload = {
      user_id: state.user.id,
      page_path: state.pagePath,
      page_title: getPageTitle(),
      heading_id: h.id || '',
      heading_text: h.text || getPageTitle(),
      scroll_pct: pct,
      updated_at: new Date().toISOString()
    };

    updateToolbarBookmarkLabel('Saving…');
    state.client
      .from('reading_bookmarks')
      .upsert(payload, { onConflict: 'user_id,page_path' })
      .select()
      .single()
      .then(function (res) {
        if (res.error) {
          updateToolbarBookmarkLabel('Save failed');
          setTimeout(function () { updateToolbarBookmarkLabel(); }, 2000);
          return;
        }
        state.bookmark = res.data || payload;
        renderResumeBar();
        updateToolbarBookmarkLabel('✓ Bookmarked (' + pct + '%)');
        setTimeout(function () { updateToolbarBookmarkLabel(); }, 1800);
      })
      .catch(function () {
        updateToolbarBookmarkLabel('Save failed');
        setTimeout(function () { updateToolbarBookmarkLabel(); }, 2000);
      });
  }

  function clearCurrentBookmark() {
    if (!state.client || !state.user) return;
    state.client
      .from('reading_bookmarks')
      .delete()
      .eq('user_id', state.user.id)
      .eq('page_path', state.pagePath)
      .then(function (res) {
        if (!res.error) {
          state.bookmark = null;
          removeEl(RESUME_ID);
          updateToolbarBookmarkLabel();
        }
      });
  }

  /* ==================== CONTINUE READING (index.html) ==================== */

  function renderContinueReading(rows) {
    removeEl(CONTINUE_ID);
    if (!state.isHome || !rows || rows.length === 0) return;

    var hubShell = document.querySelector('main.hub-shell') || document.querySelector('main');
    if (!hubShell) return;

    var section = document.createElement('section');
    section.id = CONTINUE_ID;
    section.setAttribute('aria-label', 'Continue Reading and Saved Bookmarks');

    var head = document.createElement('div');
    head.className = 'jdn-cont-head';

    var title = document.createElement('h2');
    title.className = 'jdn-cont-title';
    title.textContent = '🔖 Continue Reading';
    head.appendChild(title);

    var sub = document.createElement('span');
    sub.className = 'jdn-cont-sub';
    sub.textContent = rows.length + (rows.length === 1 ? ' saved bookmark' : ' saved bookmarks');
    head.appendChild(sub);

    section.appendChild(head);

    var list = document.createElement('div');
    list.className = 'jdn-cont-list';

    rows.forEach(function (row) {
      var item = document.createElement('div');
      item.className = 'jdn-cont-item';

      var href = row.page_path || 'index.html';
      if (row.heading_id && /^[A-Za-z0-9_\-:]+$/.test(row.heading_id)) {
        href += '#' + row.heading_id;
      }

      var link = document.createElement('a');
      link.className = 'jdn-cont-link';
      link.setAttribute('href', href);

      var pageTitle = document.createElement('div');
      pageTitle.className = 'jdn-cont-page';
      pageTitle.textContent = row.page_title || row.page_path || 'Saved Page';
      link.appendChild(pageTitle);

      var sec = document.createElement('div');
      sec.className = 'jdn-cont-sec';
      sec.textContent = row.heading_text ? '§ ' + row.heading_text : row.page_path;
      link.appendChild(sec);

      var meta = document.createElement('div');
      meta.className = 'jdn-cont-meta';

      var pctChip = document.createElement('span');
      pctChip.className = 'jdn-cont-pct';
      pctChip.textContent = (typeof row.scroll_pct === 'number' ? row.scroll_pct : 0) + '%';
      meta.appendChild(pctChip);

      var timeSpan = document.createElement('span');
      timeSpan.textContent = formatRelativeTime(row.updated_at);
      meta.appendChild(timeSpan);

      link.appendChild(meta);

      var rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'jdn-cont-rm';
      rmBtn.setAttribute('aria-label', 'Remove bookmark');
      rmBtn.title = 'Remove bookmark';
      rmBtn.textContent = '×';
      rmBtn.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        rmBtn.disabled = true;
        state.client
          .from('reading_bookmarks')
          .delete()
          .eq('user_id', state.user.id)
          .eq('page_path', row.page_path)
          .then(function (res) {
            if (!res.error) {
              var remaining = rows.filter(function (r) { return r.page_path !== row.page_path; });
              renderContinueReading(remaining);
            } else {
              rmBtn.disabled = false;
            }
          });
      });

      item.appendChild(link);
      item.appendChild(rmBtn);
      list.appendChild(item);
    });

    section.appendChild(list);

    var portalGrid = hubShell.querySelector('.portal-grid');
    if (portalGrid) {
      hubShell.insertBefore(section, portalGrid);
    } else {
      hubShell.insertBefore(section, hubShell.firstChild);
    }
  }

  function loadHomeBookmarks() {
    if (!state.client || !state.user || !state.isHome) return;
    state.client
      .from('reading_bookmarks')
      .select('id, page_path, page_title, heading_id, heading_text, scroll_pct, updated_at')
      .eq('user_id', state.user.id)
      .order('updated_at', { ascending: false })
      .limit(12)
      .then(function (res) {
        if (!res.error && Array.isArray(res.data)) {
          renderContinueReading(res.data);
        }
      });
  }

  /* ==================== STICKY NOTES ==================== */

  function updateNotesBadge() {
    var badge = document.querySelector('#' + BAR_ID + ' [data-st-notes-count]');
    if (badge) {
      badge.textContent = String(state.notes.length);
    }
    var headCount = document.querySelector('#' + DRAWER_ID + ' [data-nd-count]');
    if (headCount) {
      headCount.textContent = ' (' + state.notes.length + ')';
    }
  }

  function setDrawerOpen(open) {
    state.drawerOpen = !!open;
    var drawer = document.getElementById(DRAWER_ID);
    var backdrop = document.getElementById(BACKDROP_ID);
    if (drawer) drawer.classList.toggle('is-open', state.drawerOpen);
    if (backdrop) backdrop.classList.toggle('is-open', state.drawerOpen);
  }

  function saveNotePatch(noteId, patch, statusEl) {
    if (!state.client || !state.user) return;
    if (statusEl) statusEl.textContent = 'Saving…';
    patch.updated_at = new Date().toISOString();

    state.client
      .from('sticky_notes')
      .update(patch)
      .eq('id', noteId)
      .eq('user_id', state.user.id)
      .then(function (res) {
        if (res.error) {
          if (statusEl) statusEl.textContent = 'Save error';
          return;
        }
        for (var i = 0; i < state.notes.length; i++) {
          if (state.notes[i].id === noteId) {
            if (typeof patch.content === 'string') state.notes[i].content = patch.content;
            if (typeof patch.color === 'string') state.notes[i].color = patch.color;
            state.notes[i].updated_at = patch.updated_at;
            break;
          }
        }
        if (statusEl) statusEl.textContent = 'Saved';
      })
      .catch(function () {
        if (statusEl) statusEl.textContent = 'Save error';
      });
  }

  function deleteNote(noteId) {
    if (!state.client || !state.user) return;
    if (state.saveTimers[noteId]) {
      clearTimeout(state.saveTimers[noteId]);
      delete state.saveTimers[noteId];
    }
    state.client
      .from('sticky_notes')
      .delete()
      .eq('id', noteId)
      .eq('user_id', state.user.id)
      .then(function (res) {
        if (!res.error) {
          state.notes = state.notes.filter(function (n) { return n.id !== noteId; });
          renderNotesList();
          updateNotesBadge();
        }
      });
  }

  function createNewNote() {
    if (!state.client || !state.user) return;
    var h = findNearestVisibleHeading();
    var now = new Date().toISOString();
    var payload = {
      user_id: state.user.id,
      page_path: state.pagePath,
      section_id: h.id || '',
      section_label: h.text || getPageTitle(),
      content: '',
      color: 'amber',
      updated_at: now
    };

    state.client
      .from('sticky_notes')
      .insert(payload)
      .select()
      .single()
      .then(function (res) {
        if (res.error || !res.data) return;
        state.notes.unshift(res.data);
        renderNotesList(res.data.id);
        updateNotesBadge();
      });
  }

  function renderNotesList(focusNoteId) {
    var body = document.querySelector('#' + DRAWER_ID + ' .jdn-nd-body');
    if (!body) return;
    body.innerHTML = '';

    if (state.notes.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'jdn-nd-empty';
      empty.textContent = 'No sticky notes on this page yet. Click "+ New Note" to jot down an insight tagged to the section you are reading.';
      body.appendChild(empty);
      return;
    }

    state.notes.forEach(function (note) {
      var color = COLORS.indexOf(note.color) !== -1 ? note.color : 'amber';
      var card = document.createElement('div');
      card.className = 'jdn-note-card';
      card.setAttribute('data-color', color);

      var top = document.createElement('div');
      top.className = 'jdn-note-top';

      var secBtn = document.createElement('button');
      secBtn.type = 'button';
      secBtn.className = 'jdn-note-sec';
      secBtn.title = 'Jump to: ' + (note.section_label || 'Section');
      secBtn.textContent = '§ ' + (note.section_label || 'Top of page');
      secBtn.addEventListener('click', function () {
        if (window.innerWidth < 768) setDrawerOpen(false);
        jumpToTarget(note.section_id, 0);
      });
      top.appendChild(secBtn);

      var colorsWrap = document.createElement('div');
      colorsWrap.className = 'jdn-note-colors';
      COLORS.forEach(function (c) {
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'jdn-color-dot' + (c === color ? ' is-active' : '');
        dot.setAttribute('data-c', c);
        dot.setAttribute('aria-label', 'Color ' + c);
        dot.addEventListener('click', function () {
          card.setAttribute('data-color', c);
          var siblings = colorsWrap.querySelectorAll('.jdn-color-dot');
          for (var j = 0; j < siblings.length; j++) {
            siblings[j].classList.toggle('is-active', siblings[j].getAttribute('data-c') === c);
          }
          saveNotePatch(note.id, { color: c }, statusSpan);
        });
        colorsWrap.appendChild(dot);
      });
      top.appendChild(colorsWrap);
      card.appendChild(top);

      var ta = document.createElement('textarea');
      ta.className = 'jdn-note-ta';
      ta.placeholder = 'Write your note here…';
      ta.value = note.content || '';
      card.appendChild(ta);

      var foot = document.createElement('div');
      foot.className = 'jdn-note-foot';

      var statusSpan = document.createElement('span');
      statusSpan.textContent = note.updated_at ? 'Saved · ' + formatRelativeTime(note.updated_at) : 'Saved';
      foot.appendChild(statusSpan);

      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'jdn-note-del';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', function () {
        delBtn.disabled = true;
        deleteNote(note.id);
      });
      foot.appendChild(delBtn);

      card.appendChild(foot);

      ta.addEventListener('input', function () {
        statusSpan.textContent = 'Editing…';
        if (state.saveTimers[note.id]) {
          clearTimeout(state.saveTimers[note.id]);
        }
        state.saveTimers[note.id] = setTimeout(function () {
          delete state.saveTimers[note.id];
          saveNotePatch(note.id, { content: ta.value }, statusSpan);
        }, 600);
      });

      ta.addEventListener('blur', function () {
        if (state.saveTimers[note.id]) {
          clearTimeout(state.saveTimers[note.id]);
          delete state.saveTimers[note.id];
          saveNotePatch(note.id, { content: ta.value }, statusSpan);
        }
      });

      body.appendChild(card);

      if (focusNoteId && note.id === focusNoteId) {
        setTimeout(function () { ta.focus(); }, 30);
      }
    });
  }

  function mountStudyUI() {
    if (!state.isStudyPage) return;

    // 1. Floating toolbar
    if (!document.getElementById(BAR_ID)) {
      var bar = document.createElement('div');
      bar.id = BAR_ID;
      bar.setAttribute('role', 'toolbar');
      bar.setAttribute('aria-label', 'Study bookmarks and sticky notes');

      var bmBtn = document.createElement('button');
      bmBtn.type = 'button';
      bmBtn.className = 'jdn-st-btn';
      bmBtn.setAttribute('data-st-bookmark', 'true');
      bmBtn.textContent = '🔖 Bookmark Here';
      bmBtn.addEventListener('click', saveCurrentBookmark);

      var notesBtn = document.createElement('button');
      notesBtn.type = 'button';
      notesBtn.className = 'jdn-st-btn';
      notesBtn.setAttribute('data-st-notes-toggle', 'true');
      notesBtn.appendChild(document.createTextNode('📝 Notes '));

      var badge = document.createElement('span');
      badge.className = 'jdn-st-badge';
      badge.setAttribute('data-st-notes-count', 'true');
      badge.textContent = '0';
      notesBtn.appendChild(badge);

      notesBtn.addEventListener('click', function () {
        setDrawerOpen(!state.drawerOpen);
      });

      bar.appendChild(bmBtn);
      bar.appendChild(notesBtn);
      document.body.appendChild(bar);
    }

    // 2. Drawer backdrop & slide-over drawer
    if (!document.getElementById(BACKDROP_ID)) {
      var backdrop = document.createElement('div');
      backdrop.id = BACKDROP_ID;
      backdrop.addEventListener('click', function () { setDrawerOpen(false); });
      document.body.appendChild(backdrop);
    }

    if (!document.getElementById(DRAWER_ID)) {
      var drawer = document.createElement('aside');
      drawer.id = DRAWER_ID;
      drawer.setAttribute('role', 'dialog');
      drawer.setAttribute('aria-label', 'Sticky Notes');

      var head = document.createElement('div');
      head.className = 'jdn-nd-head';

      var title = document.createElement('h2');
      title.className = 'jdn-nd-title';
      title.appendChild(document.createTextNode('📝 Sticky Notes'));
      var countSpan = document.createElement('span');
      countSpan.setAttribute('data-nd-count', 'true');
      countSpan.textContent = ' (0)';
      title.appendChild(countSpan);
      head.appendChild(title);

      var headActions = document.createElement('div');
      headActions.className = 'jdn-nd-head-actions';

      var newBtn = document.createElement('button');
      newBtn.type = 'button';
      newBtn.className = 'jdn-nd-new';
      newBtn.textContent = '+ New Note';
      newBtn.addEventListener('click', createNewNote);

      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'jdn-nd-close';
      closeBtn.setAttribute('aria-label', 'Close sticky notes');
      closeBtn.textContent = '×';
      closeBtn.addEventListener('click', function () { setDrawerOpen(false); });

      headActions.appendChild(newBtn);
      headActions.appendChild(closeBtn);
      head.appendChild(headActions);

      var body = document.createElement('div');
      body.className = 'jdn-nd-body';

      drawer.appendChild(head);
      drawer.appendChild(body);
      document.body.appendChild(drawer);
    }
  }

  function loadStudyPageData() {
    if (!state.client || !state.user || !state.isStudyPage) return;

    // Load bookmark for current page
    state.client
      .from('reading_bookmarks')
      .select('id, page_path, page_title, heading_id, heading_text, scroll_pct, updated_at')
      .eq('user_id', state.user.id)
      .eq('page_path', state.pagePath)
      .maybeSingle()
      .then(function (res) {
        if (!res.error && res.data) {
          state.bookmark = res.data;
          renderResumeBar();
          updateToolbarBookmarkLabel();
        }
      });

    // Load sticky notes for current page
    state.client
      .from('sticky_notes')
      .select('id, page_path, section_id, section_label, content, color, created_at, updated_at')
      .eq('user_id', state.user.id)
      .eq('page_path', state.pagePath)
      .order('updated_at', { ascending: false })
      .then(function (res) {
        if (!res.error && Array.isArray(res.data)) {
          state.notes = res.data;
          renderNotesList();
          updateNotesBadge();
        }
      });
  }

  function initWithAuth(auth) {
    if (!auth || !auth.client || !auth.user) return;
    if (state.user && state.user.id === auth.user.id && state.client === auth.client) return;

    teardownAll();
    injectStyles();

    state.client = auth.client;
    state.user = auth.user;
    state.pagePath = normalizePagePath(window.location.pathname);

    var kind = detectPageKind(state.pagePath);
    state.isHome = kind.isHome;
    state.isStudyPage = kind.isStudyPage;

    if (state.isHome) {
      loadHomeBookmarks();
    }
    if (state.isStudyPage) {
      mountStudyUI();
      renderNotesList();
      loadStudyPageData();
    }
  }

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && state.drawerOpen) {
      setDrawerOpen(false);
    }
  });

  window.addEventListener('jdn:auth-ready', function (ev) {
    var auth = (ev && ev.detail) || window.__JDN_AUTH__;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { initWithAuth(auth); }, { once: true });
    } else {
      initWithAuth(auth);
    }
  });

  window.addEventListener('jdn:auth-cleared', function () {
    teardownAll();
  });

  // In case auth-gate already resolved before study-tools.js attached listeners
  if (window.__JDN_AUTH__ && window.__JDN_AUTH__.client && window.__JDN_AUTH__.user) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { initWithAuth(window.__JDN_AUTH__); }, { once: true });
    } else {
      initWithAuth(window.__JDN_AUTH__);
    }
  }
})();
