/* ==========================================================================
   Jafar's Deep Notes — Bookmarks Manager, Sticky Notes, Chapter Progress &
   Study Timer Sync (Supabase)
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
  var DASHBOARD_ID = 'jdn-dashboard-card';
  var PROGRESS_STRIP_ID = 'jdn-progress-strip';
  var COLORS = ['amber', 'cyan', 'rose', 'emerald'];
  var LIVE_CHAPTERS_FALLBACK = 29;

  var state = {
    client: null,
    user: null,
    pagePath: '',
    unitKey: 'root',
    rootPrefix: './',
    isHome: false,
    isStudyPage: false,
    allBookmarks: [],
    pageBookmarks: [],
    notes: [],
    allProgress: [],
    currentProgress: null,
    allSessions: [],
    todayPageSeconds: 0,
    totalPageSeconds: 0,
    pendingSeconds: 0,
    activeSecondsOnPage: 0,
    autoMarkedInProgress: false,
    timerIntervalId: null,
    timerHooksAttached: false,
    drawerOpen: false,
    activeTab: 'bookmarks',
    bookmarkFilter: '',
    handledBmParam: false,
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

  function deriveUnitKey(pagePath) {
    var parts = String(pagePath || '').split('/');
    if (parts.length > 1 && parts[0]) return parts[0];
    return 'root';
  }

  function getLocalDateString(dateObj) {
    var d = dateObj || new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1);
    var day = String(d.getDate());
    if (m.length < 2) m = '0' + m;
    if (day.length < 2) day = '0' + day;
    return y + '-' + m + '-' + day;
  }

  function formatStudyTime(totalSec) {
    var s = Math.max(0, Math.floor(Number(totalSec) || 0));
    if (s === 0) return '0m';
    if (s < 60) return s + 's';
    var mins = Math.floor(s / 60);
    if (mins < 60) return mins + 'm';
    var hrs = Math.floor(mins / 60);
    var rem = mins % 60;
    return rem > 0 ? hrs + 'h ' + rem + 'm' : hrs + 'h';
  }

  function computeDailyStreak(sessions) {
    var dayTotals = {};
    for (var i = 0; i < sessions.length; i++) {
      var row = sessions[i];
      if (!row || !row.study_date) continue;
      var sec = Number(row.seconds_spent) || 0;
      if (sec > 0) {
        dayTotals[row.study_date] = (dayTotals[row.study_date] || 0) + sec;
      }
    }
    var d = new Date();
    d.setHours(12, 0, 0, 0);
    var todayStr = getLocalDateString(d);
    if (!dayTotals[todayStr]) {
      d.setDate(d.getDate() - 1);
      if (!dayTotals[getLocalDateString(d)]) return 0;
    }
    var streak = 0;
    while (dayTotals[getLocalDateString(d)]) {
      streak += 1;
      d.setDate(d.getDate() - 1);
      if (streak > 3650) break;
    }
    return streak;
  }

  function computeRootPrefix(pagePath) {
    var attr = document.body ? document.body.getAttribute('data-root') : '';
    if (attr) return attr;
    var depth = Math.max(0, pagePath.split('/').length - 1);
    if (depth === 0) return './';
    var out = '';
    for (var i = 0; i < depth; i++) out += '../';
    return out;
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
      if (
        h.closest('#' + DRAWER_ID) ||
        h.closest('#' + RESUME_ID) ||
        h.closest('#' + CONTINUE_ID) ||
        h.closest('#' + DASHBOARD_ID) ||
        h.closest('#' + PROGRESS_STRIP_ID)
      ) continue;

      var targetId = h.id || '';
      if (!targetId) {
        var sec = h.closest('section[id], div[id], article[id]');
        if (
          sec &&
          sec.id &&
          sec.id !== DRAWER_ID &&
          sec.id !== RESUME_ID &&
          sec.id !== CONTINUE_ID &&
          sec.id !== DASHBOARD_ID &&
          sec.id !== PROGRESS_STRIP_ID
        ) {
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

  function buildBookmarkHref(row) {
    var targetPath = (row && row.page_path) ? row.page_path : 'index.html';
    var href = state.rootPrefix + targetPath;
    if (row && row.id) {
      href += '?bm=' + encodeURIComponent(String(row.id));
    }
    if (row && row.heading_id && /^[A-Za-z0-9_\-:]+$/.test(row.heading_id)) {
      href += '#' + row.heading_id;
    }
    return href;
  }

  function jumpToTarget(headingId, scrollPct) {
    if (headingId) {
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
      ':root {',
      '  --st-surface: rgba(15, 23, 42, 0.95);',
      '  --st-surface-2: rgba(30, 41, 59, 0.88);',
      '  --st-ink: #eef2ff;',
      '  --st-muted: #94a3b8;',
      '  --st-border: rgba(148, 163, 184, 0.28);',
      '  --st-accent: #38bdf8;',
      '  --st-accent-ink: #07111f;',
      '  --st-ok: #10b981;',
      '  --st-warn: #f59e0b;',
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
      '  --st-ok: #059669;',
      '  --st-warn: #d97706;',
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
      '  --st-ok: #00ff9f;',
      '  --st-warn: #ff003c;',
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
      '  --st-ok: #39ff7a;',
      '  --st-warn: #f59e0b;',
      '  --st-radius: 4px;',
      '  --st-shadow: 0 0 24px rgba(57, 255, 122, 0.14);',
      '}',

      /* Floating bottom-right study toolbar */
      '#' + BAR_ID + ' {',
      '  position: fixed; right: 18px; bottom: 18px; z-index: 970;',
      '  display: inline-flex; align-items: center; gap: 5px;',
      '  padding: 5px; border-radius: var(--st-radius);',
      '  background: var(--st-surface); color: var(--st-ink);',
      '  border: 1px solid var(--st-border); box-shadow: var(--st-shadow);',
      '  backdrop-filter: blur(14px);',
      '  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;',
      '}',
      '[data-theme="mw"] #' + BAR_ID + ' { bottom: 68px; }',
      '#' + BAR_ID + ' .jdn-st-btn {',
      '  appearance: none; border: 1px solid transparent; background: transparent; color: var(--st-ink);',
      '  display: inline-flex; align-items: center; gap: 6px;',
      '  padding: 7px 10px; border-radius: calc(var(--st-radius) - 4px);',
      '  font: inherit; font-size: 0.79rem; font-weight: 600; cursor: pointer;',
      '  transition: background 0.15s ease, border-color 0.15s ease, transform 0.1s ease;',
      '  white-space: nowrap;',
      '}',
      '#' + BAR_ID + ' .jdn-st-btn:hover { background: var(--st-surface-2); border-color: var(--st-border); }',
      '#' + BAR_ID + ' .jdn-st-btn.is-accent {',
      '  background: var(--st-accent); color: var(--st-accent-ink); border-color: transparent; font-weight: 700;',
      '}',
      '#' + BAR_ID + ' .jdn-st-btn.is-accent:hover { opacity: 0.92; background: var(--st-accent); }',
      '#' + BAR_ID + ' .jdn-st-badge {',
      '  min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px;',
      '  display: inline-flex; align-items: center; justify-content: center;',
      '  font-size: 0.7rem; font-weight: 700;',
      '  background: var(--st-accent); color: var(--st-accent-ink);',
      '}',
      '@media (max-width: 580px) {',
      '  #' + BAR_ID + ' { right: 10px; bottom: 10px; padding: 4px; gap: 3px; max-width: calc(100vw - 20px); }',
      '  [data-theme="mw"] #' + BAR_ID + ' { bottom: 60px; }',
      '  #' + BAR_ID + ' .jdn-st-btn { padding: 6px 8px; font-size: 0.74rem; gap: 4px; }',
      '}',

      /* Chapter Progress Strip (inside content area, never navbar) */
      '#' + PROGRESS_STRIP_ID + ' {',
      '  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;',
      '  margin: 0 0 18px 0; padding: 11px 14px; border-radius: var(--st-radius);',
      '  background: var(--st-surface); color: var(--st-ink);',
      '  border: 1px solid var(--st-border); box-shadow: var(--st-shadow);',
      '  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;',
      '}',
      '.jdn-workbook #' + PROGRESS_STRIP_ID + ' { margin: 12px auto; max-width: 960px; }',
      '#' + PROGRESS_STRIP_ID + ' .jdn-ps-left { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 0.82rem; }',
      '#' + PROGRESS_STRIP_ID + ' .jdn-ps-label { font-weight: 700; }',
      '#' + PROGRESS_STRIP_ID + ' .jdn-ps-meta { font-size: 0.76rem; color: var(--st-muted); }',
      '#' + PROGRESS_STRIP_ID + ' .jdn-ps-btns { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; }',
      '#' + PROGRESS_STRIP_ID + ' .jdn-ps-btn {',
      '  appearance: none; border: 1px solid var(--st-border); background: var(--st-surface-2); color: var(--st-ink);',
      '  padding: 5px 11px; border-radius: 999px; font: inherit; font-size: 0.77rem; font-weight: 600;',
      '  cursor: pointer; transition: all 0.14s ease;',
      '}',
      '#' + PROGRESS_STRIP_ID + ' .jdn-ps-btn:hover { border-color: var(--st-accent); }',
      '#' + PROGRESS_STRIP_ID + ' .jdn-ps-btn.is-active[data-status="in_progress"] {',
      '  background: var(--st-accent); color: var(--st-accent-ink); border-color: transparent;',
      '}',
      '#' + PROGRESS_STRIP_ID + ' .jdn-ps-btn.is-active[data-status="needs_review"] {',
      '  background: var(--st-warn); color: #0b0f19; border-color: transparent;',
      '}',
      '#' + PROGRESS_STRIP_ID + ' .jdn-ps-btn.is-active[data-status="completed"] {',
      '  background: var(--st-ok); color: #05120c; border-color: transparent;',
      '}',

      /* Study Overview Dashboard on index.html */
      '#' + DASHBOARD_ID + ' {',
      '  margin: 0 0 22px 0; padding: 18px 20px; border-radius: var(--st-radius);',
      '  background: var(--st-surface); color: var(--st-ink);',
      '  border: 1px solid var(--st-border); box-shadow: var(--st-shadow);',
      '  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;',
      '}',
      '#' + DASHBOARD_ID + ' .jdn-dash-head {',
      '  display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px;',
      '}',
      '#' + DASHBOARD_ID + ' .jdn-dash-title { margin: 0; font-size: 0.98rem; font-weight: 700; }',
      '#' + DASHBOARD_ID + ' .jdn-dash-sub { font-size: 0.78rem; color: var(--st-muted); }',
      '#' + DASHBOARD_ID + ' .jdn-dash-grid {',
      '  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px;',
      '}',
      '@media (max-width: 780px) { #' + DASHBOARD_ID + ' .jdn-dash-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }',
      '#' + DASHBOARD_ID + ' .jdn-dash-stat {',
      '  padding: 12px 13px; border-radius: calc(var(--st-radius) - 4px);',
      '  background: var(--st-surface-2); border: 1px solid var(--st-border);',
      '}',
      '#' + DASHBOARD_ID + ' .jdn-dash-k { font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--st-muted); margin-bottom: 4px; }',
      '#' + DASHBOARD_ID + ' .jdn-dash-v { font-size: 1.2rem; font-weight: 800; line-height: 1.2; color: var(--st-ink); }',
      '#' + DASHBOARD_ID + ' .jdn-dash-note { font-size: 0.72rem; color: var(--st-muted); margin-top: 3px; }',

      /* Hub Chapter Status Pills & Unit Progress Bars */
      '.jdn-card-status {',
      '  display: inline-flex; align-items: center; gap: 4px;',
      '  padding: 2px 8px; border-radius: 999px; font-size: 0.7rem; font-weight: 700;',
      '  white-space: nowrap; margin-left: auto;',
      '}',
      '.jdn-card-status[data-status="completed"] { background: rgba(16, 185, 129, 0.18); color: var(--st-ok); border: 1px solid rgba(16, 185, 129, 0.45); }',
      '.jdn-card-status[data-status="needs_review"] { background: rgba(245, 158, 11, 0.18); color: var(--st-warn); border: 1px solid rgba(245, 158, 11, 0.45); }',
      '.jdn-card-status[data-status="in_progress"] { background: rgba(56, 189, 248, 0.16); color: var(--st-accent); border: 1px solid rgba(56, 189, 248, 0.42); }',
      '.jdn-unit-progress {',
      '  margin-top: 10px; width: 100%; max-width: 420px;',
      '  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;',
      '}',
      '.bento-card .jdn-unit-progress { margin: 10px 0 8px; max-width: none; }',
      '.jdn-up-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 0.72rem; color: var(--st-muted); margin-bottom: 5px; font-weight: 600; }',
      '.jdn-up-track { height: 6px; border-radius: 999px; background: rgba(148, 163, 184, 0.22); overflow: hidden; }',
      '.jdn-up-fill { height: 100%; border-radius: 999px; background: var(--st-ok); transition: width 0.25s ease; }',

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

      /* Unified 2-Tab Study Drawer */
      '#' + BACKDROP_ID + ' {',
      '  position: fixed; inset: 0; z-index: 1040; background: rgba(2, 6, 23, 0.45);',
      '  opacity: 0; pointer-events: none; transition: opacity 0.2s ease;',
      '}',
      '#' + BACKDROP_ID + '.is-open { opacity: 1; pointer-events: auto; }',
      '#' + DRAWER_ID + ' {',
      '  position: fixed; top: 0; right: 0; bottom: 0; z-index: 1050;',
      '  width: 390px; max-width: 94vw; display: flex; flex-direction: column;',
      '  background: var(--st-surface); color: var(--st-ink);',
      '  border-left: 1px solid var(--st-border); box-shadow: var(--st-shadow);',
      '  transform: translateX(105%); transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);',
      '  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;',
      '}',
      '#' + DRAWER_ID + '.is-open { transform: translateX(0); }',
      '#' + DRAWER_ID + ' .jdn-nd-top {',
      '  display: flex; align-items: center; justify-content: space-between; gap: 8px;',
      '  padding: 12px 14px; border-bottom: 1px solid var(--st-border);',
      '}',
      '#' + DRAWER_ID + ' .jdn-nd-tabs {',
      '  display: inline-flex; align-items: center; gap: 4px; padding: 3px;',
      '  border-radius: 10px; background: var(--st-surface-2); border: 1px solid var(--st-border);',
      '}',
      '#' + DRAWER_ID + ' .jdn-nd-tab {',
      '  appearance: none; border: 0; background: transparent; color: var(--st-muted);',
      '  padding: 6px 10px; border-radius: 7px; font: inherit; font-size: 0.78rem; font-weight: 700;',
      '  cursor: pointer; transition: all 0.14s ease;',
      '}',
      '#' + DRAWER_ID + ' .jdn-nd-tab.is-active {',
      '  background: var(--st-accent); color: var(--st-accent-ink);',
      '}',
      '#' + DRAWER_ID + ' .jdn-nd-close {',
      '  appearance: none; border: 1px solid var(--st-border); background: transparent; color: var(--st-ink);',
      '  width: 30px; height: 30px; border-radius: 8px; font-size: 1rem; cursor: pointer; flex-shrink: 0;',
      '}',
      '#' + DRAWER_ID + ' .jdn-nd-subbar {',
      '  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;',
      '  padding: 10px 14px; border-bottom: 1px solid var(--st-border); font-size: 0.78rem; color: var(--st-muted);',
      '}',
      '#' + DRAWER_ID + ' .jdn-nd-search {',
      '  width: 100%; box-sizing: border-box; padding: 7px 10px; border-radius: 8px;',
      '  border: 1px solid var(--st-border); background: var(--st-surface-2); color: var(--st-ink);',
      '  font: inherit; font-size: 0.8rem; outline: none;',
      '}',
      '#' + DRAWER_ID + ' .jdn-nd-search:focus { border-color: var(--st-accent); }',
      '#' + DRAWER_ID + ' .jdn-nd-new {',
      '  appearance: none; border: 0; border-radius: 8px; padding: 6px 11px;',
      '  background: var(--st-accent); color: var(--st-accent-ink);',
      '  font: inherit; font-size: 0.77rem; font-weight: 700; cursor: pointer;',
      '}',
      '#' + DRAWER_ID + ' .jdn-nd-body {',
      '  flex: 1 1 auto; overflow-y: auto; padding: 12px 14px 24px; display: flex; flex-direction: column; gap: 10px;',
      '}',
      '#' + DRAWER_ID + ' .jdn-nd-group-label {',
      '  font-size: 0.71rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase;',
      '  color: var(--st-muted); margin: 4px 0 0 2px;',
      '}',
      '#' + DRAWER_ID + ' .jdn-nd-empty {',
      '  padding: 22px 14px; text-align: center; color: var(--st-muted); font-size: 0.83rem; line-height: 1.5;',
      '  border: 1px dashed var(--st-border); border-radius: var(--st-radius);',
      '}',

      /* Bookmark Cards inside Drawer */
      '#' + DRAWER_ID + ' .jdn-bm-card {',
      '  padding: 10px 11px; border-radius: calc(var(--st-radius) - 3px);',
      '  background: var(--st-surface-2); border: 1px solid var(--st-border);',
      '  display: flex; flex-direction: column; gap: 5px;',
      '}',
      '#' + DRAWER_ID + ' .jdn-bm-card.is-current { border-left: 3px solid var(--st-accent); }',
      '#' + DRAWER_ID + ' .jdn-bm-title {',
      '  font-size: 0.84rem; font-weight: 700; line-height: 1.3; color: var(--st-ink);',
      '}',
      '#' + DRAWER_ID + ' .jdn-bm-sec {',
      '  font-size: 0.76rem; color: var(--st-muted); line-height: 1.35;',
      '}',
      '#' + DRAWER_ID + ' .jdn-bm-row {',
      '  display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 3px;',
      '}',
      '#' + DRAWER_ID + ' .jdn-bm-meta {',
      '  display: inline-flex; align-items: center; gap: 7px; font-size: 0.72rem; color: var(--st-muted);',
      '}',
      '#' + DRAWER_ID + ' .jdn-bm-pct {',
      '  padding: 1px 6px; border-radius: 999px; font-weight: 700;',
      '  background: var(--st-accent); color: var(--st-accent-ink);',
      '}',
      '#' + DRAWER_ID + ' .jdn-bm-actions { display: inline-flex; align-items: center; gap: 6px; }',
      '#' + DRAWER_ID + ' .jdn-bm-act {',
      '  appearance: none; border: 1px solid var(--st-border); background: var(--st-surface); color: var(--st-ink);',
      '  padding: 4px 9px; border-radius: 7px; font: inherit; font-size: 0.74rem; font-weight: 600;',
      '  cursor: pointer; text-decoration: none; display: inline-flex; align-items: center;',
      '}',
      '#' + DRAWER_ID + ' .jdn-bm-act.is-primary {',
      '  background: var(--st-accent); color: var(--st-accent-ink); border-color: transparent;',
      '}',
      '#' + DRAWER_ID + ' .jdn-bm-act.is-del:hover { color: #ef4444; border-color: rgba(239, 68, 68, 0.5); }',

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
      '  cursor: pointer; max-width: 215px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;',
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
    if (state.timerIntervalId !== null) {
      clearInterval(state.timerIntervalId);
      state.timerIntervalId = null;
    }
    Object.keys(state.saveTimers).forEach(function (k) {
      clearTimeout(state.saveTimers[k]);
    });
    state.saveTimers = {};
    state.client = null;
    state.user = null;
    state.allBookmarks = [];
    state.pageBookmarks = [];
    state.notes = [];
    state.allProgress = [];
    state.currentProgress = null;
    state.allSessions = [];
    state.todayPageSeconds = 0;
    state.totalPageSeconds = 0;
    state.pendingSeconds = 0;
    state.activeSecondsOnPage = 0;
    state.autoMarkedInProgress = false;
    state.drawerOpen = false;
    state.bookmarkFilter = '';
    removeEl(BAR_ID);
    removeEl(RESUME_ID);
    removeEl(DRAWER_ID);
    removeEl(BACKDROP_ID);
    removeEl(CONTINUE_ID);
    removeEl(DASHBOARD_ID);
    removeEl(PROGRESS_STRIP_ID);
    var injected = document.querySelectorAll('.jdn-card-status, .jdn-unit-progress');
    for (var i = 0; i < injected.length; i++) injected[i].remove();
  }

  /* ==================== STUDY TIMER SYNC ==================== */

  function isNavbarTimerRunning() {
    if (document.visibilityState !== 'visible') return false;
    var widget = document.querySelector('[data-study-timer]');
    if (!widget) return true;
    return !widget.classList.contains('is-paused');
  }

  function updateTimerTooltip() {
    var widget = document.querySelector('[data-study-timer]');
    if (widget) {
      widget.title =
        'Synced today (this page): ' +
        formatStudyTime(state.todayPageSeconds + state.pendingSeconds) +
        ' · All-time (this page): ' +
        formatStudyTime(state.totalPageSeconds + state.pendingSeconds);
    }
    var meta = document.querySelector('#' + PROGRESS_STRIP_ID + ' [data-ps-time]');
    if (meta) {
      var todayStr = formatStudyTime(state.todayPageSeconds + state.pendingSeconds);
      var totalStr = formatStudyTime(state.totalPageSeconds + state.pendingSeconds);
      meta.textContent = '⏱ ' + todayStr + ' today · ' + totalStr + ' total';
    }
  }

  function flushStudySeconds(useKeepalive) {
    if (!state.client || !state.user || state.pendingSeconds <= 0) return;
    var delta = Math.floor(state.pendingSeconds);
    if (delta <= 0) return;
    state.pendingSeconds = 0;

    var payload = {
      p_page_path: state.pagePath,
      p_unit_key: state.unitKey,
      p_study_date: getLocalDateString(),
      p_delta_seconds: delta
    };

    if (useKeepalive) {
      var cfg = window.__JDN_AUTH_CONFIG__;
      var auth = window.__JDN_AUTH__;
      var token = auth && auth.session && auth.session.access_token ? auth.session.access_token : '';
      if (cfg && cfg.url && cfg.key && token && typeof fetch === 'function') {
        try {
          fetch(cfg.url.replace(/\/+$/, '') + '/rest/v1/rpc/add_study_seconds', {
            method: 'POST',
            keepalive: true,
            headers: {
              'Content-Type': 'application/json',
              'apikey': cfg.key,
              'Authorization': 'Bearer ' + token
            },
            body: JSON.stringify(payload)
          });
          state.todayPageSeconds += delta;
          state.totalPageSeconds += delta;
          updateTimerTooltip();
          return;
        } catch (_) {}
      }
    }

    state.client
      .rpc('add_study_seconds', payload)
      .then(function (res) {
        if (res.error) {
          state.pendingSeconds += delta;
          return;
        }
        state.todayPageSeconds += delta;
        state.totalPageSeconds += delta;
        updateTimerTooltip();
      })
      .catch(function () {
        state.pendingSeconds += delta;
      });
  }

  function startStudyTimerSync() {
    if (!state.isStudyPage) return;
    if (state.timerIntervalId !== null) clearInterval(state.timerIntervalId);

    state.timerIntervalId = setInterval(function () {
      if (!state.user || !isNavbarTimerRunning()) return;
      state.pendingSeconds += 1;
      state.activeSecondsOnPage += 1;
      if (state.pendingSeconds >= 30) {
        flushStudySeconds(false);
      }
      if (!state.currentProgress && !state.autoMarkedInProgress && state.activeSecondsOnPage >= 30) {
        state.autoMarkedInProgress = true;
        saveChapterProgress('in_progress', true);
      }
      if (state.activeSecondsOnPage % 10 === 0) {
        updateTimerTooltip();
      }
    }, 1000);

    if (!state.timerHooksAttached) {
      state.timerHooksAttached = true;

      var toggleBtn = document.querySelector('[data-timer-toggle]');
      if (toggleBtn) {
        toggleBtn.addEventListener('click', function () {
          flushStudySeconds(false);
        });
      }
      var resetBtn = document.querySelector('[data-timer-reset]');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          flushStudySeconds(false);
        });
      }

      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') {
          flushStudySeconds(true);
        }
      });

      window.addEventListener('pagehide', function () {
        flushStudySeconds(true);
      });

      var scrollCheckScheduled = false;
      window.addEventListener(
        'scroll',
        function () {
          if (state.currentProgress || state.autoMarkedInProgress || scrollCheckScheduled) return;
          scrollCheckScheduled = true;
          setTimeout(function () {
            scrollCheckScheduled = false;
            if (!state.currentProgress && !state.autoMarkedInProgress && getScrollPct() >= 15) {
              state.autoMarkedInProgress = true;
              saveChapterProgress('in_progress', true);
            }
          }, 400);
        },
        { passive: true }
      );
    }
  }

  /* ==================== CHAPTER PROGRESS ==================== */

  function statusDisplayLabel(status) {
    if (status === 'completed') return 'Completed ✓';
    if (status === 'needs_review') return 'Needs Review';
    if (status === 'in_progress') return 'In Progress';
    return 'Not started';
  }

  function renderChapterProgressStrip() {
    if (!state.isStudyPage) return;
    removeEl(PROGRESS_STRIP_ID);

    var strip = document.createElement('div');
    strip.id = PROGRESS_STRIP_ID;
    strip.setAttribute('role', 'region');
    strip.setAttribute('aria-label', 'Chapter progress status');

    var left = document.createElement('div');
    left.className = 'jdn-ps-left';

    var label = document.createElement('span');
    label.className = 'jdn-ps-label';
    var currentStatus = state.currentProgress ? state.currentProgress.status : 'not_started';
    label.textContent = 'Progress: ' + statusDisplayLabel(currentStatus);
    left.appendChild(label);

    var timeMeta = document.createElement('span');
    timeMeta.className = 'jdn-ps-meta';
    timeMeta.setAttribute('data-ps-time', 'true');
    timeMeta.textContent =
      '⏱ ' +
      formatStudyTime(state.todayPageSeconds + state.pendingSeconds) +
      ' today · ' +
      formatStudyTime(state.totalPageSeconds + state.pendingSeconds) +
      ' total';
    left.appendChild(timeMeta);

    var btns = document.createElement('div');
    btns.className = 'jdn-ps-btns';

    var choices = [
      { key: 'in_progress', label: 'In Progress' },
      { key: 'needs_review', label: 'Needs Review' },
      { key: 'completed', label: 'Completed ✓' }
    ];

    choices.forEach(function (ch) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'jdn-ps-btn' + (currentStatus === ch.key ? ' is-active' : '');
      b.setAttribute('data-status', ch.key);
      b.setAttribute('aria-pressed', currentStatus === ch.key ? 'true' : 'false');
      b.textContent = ch.label;
      b.addEventListener('click', function () {
        saveChapterProgress(ch.key, false);
      });
      btns.appendChild(b);
    });

    strip.appendChild(left);
    strip.appendChild(btns);

    var header = document.querySelector('.chapter-article .chapter-header');
    if (header && header.parentNode) {
      header.parentNode.insertBefore(strip, header.nextSibling);
    } else {
      var article = document.querySelector('.chapter-article');
      if (article) {
        article.insertBefore(strip, article.firstChild);
      } else {
        var wbBar = document.querySelector('.bar');
        if (wbBar && wbBar.parentNode) {
          wbBar.parentNode.insertBefore(strip, wbBar.nextSibling);
        }
      }
    }
  }

  function saveChapterProgress(nextStatus, isAuto) {
    if (!state.client || !state.user || !state.isStudyPage) return;
    if (isAuto && state.currentProgress) return;

    var now = new Date().toISOString();
    var payload = {
      user_id: state.user.id,
      page_path: state.pagePath,
      unit_key: state.unitKey,
      page_title: getPageTitle(),
      status: nextStatus,
      completed_at: nextStatus === 'completed' ? now : null,
      updated_at: now
    };

    // Optimistic update
    state.currentProgress = payload;
    state.autoMarkedInProgress = true;
    renderChapterProgressStrip();

    state.client
      .from('chapter_progress')
      .upsert(payload, { onConflict: 'user_id,page_path' })
      .select()
      .single()
      .then(function (res) {
        if (!res.error && res.data) {
          state.currentProgress = res.data;
          renderChapterProgressStrip();
        }
      });
  }

  /* ==================== HOME DASHBOARD & HUB BADGES ==================== */

  function renderHomeDashboard() {
    removeEl(DASHBOARD_ID);
    if (!state.isHome) return;

    var hubShell = document.querySelector('main.hub-shell') || document.querySelector('main');
    if (!hubShell) return;

    var todayStr = getLocalDateString();
    var todaySec = 0;
    var totalSec = 0;
    for (var i = 0; i < state.allSessions.length; i++) {
      var s = Number(state.allSessions[i].seconds_spent) || 0;
      totalSec += s;
      if (state.allSessions[i].study_date === todayStr) todaySec += s;
    }

    var streak = computeDailyStreak(state.allSessions);
    var completedCount = 0;
    var reviewCount = 0;
    for (var j = 0; j < state.allProgress.length; j++) {
      if (state.allProgress[j].status === 'completed') completedCount += 1;
      else if (state.allProgress[j].status === 'needs_review') reviewCount += 1;
    }

    var card = document.createElement('section');
    card.id = DASHBOARD_ID;
    card.setAttribute('aria-label', 'Study Overview');

    var head = document.createElement('div');
    head.className = 'jdn-dash-head';

    var title = document.createElement('h2');
    title.className = 'jdn-dash-title';
    title.textContent = '📊 Study Overview';
    head.appendChild(title);

    var sub = document.createElement('span');
    sub.className = 'jdn-dash-sub';
    sub.textContent = 'Synced across devices';
    head.appendChild(sub);

    card.appendChild(head);

    var grid = document.createElement('div');
    grid.className = 'jdn-dash-grid';

    var stats = [
      {
        k: 'Daily Streak',
        v: '🔥 ' + streak + (streak === 1 ? ' day' : ' days'),
        n: streak > 0 ? 'Keep the momentum going' : 'Study today to start a streak'
      },
      {
        k: "Today's Study",
        v: formatStudyTime(todaySec),
        n: todayStr
      },
      {
        k: 'Total Study Time',
        v: formatStudyTime(totalSec),
        n: 'All chapters & sessions'
      },
      {
        k: 'Chapters Completed',
        v: completedCount + ' / ' + LIVE_CHAPTERS_FALLBACK,
        n: reviewCount > 0 ? reviewCount + ' marked Needs Review' : 'Live interactive lessons'
      }
    ];

    stats.forEach(function (st) {
      var box = document.createElement('div');
      box.className = 'jdn-dash-stat';

      var kEl = document.createElement('div');
      kEl.className = 'jdn-dash-k';
      kEl.textContent = st.k;
      box.appendChild(kEl);

      var vEl = document.createElement('div');
      vEl.className = 'jdn-dash-v';
      vEl.textContent = st.v;
      box.appendChild(vEl);

      var nEl = document.createElement('div');
      nEl.className = 'jdn-dash-note';
      nEl.textContent = st.n;
      box.appendChild(nEl);

      grid.appendChild(box);
    });

    card.appendChild(grid);

    var continueEl = document.getElementById(CONTINUE_ID);
    var portalGrid = hubShell.querySelector('.portal-grid');
    var anchor = continueEl || portalGrid;
    if (anchor && anchor.parentNode === hubShell) {
      hubShell.insertBefore(card, anchor);
    } else {
      hubShell.insertBefore(card, hubShell.firstChild);
    }
  }

  function makeUnitProgressBar(completed, total, secondsSpent) {
    var wrap = document.createElement('div');
    wrap.className = 'jdn-unit-progress';

    var meta = document.createElement('div');
    meta.className = 'jdn-up-meta';

    var left = document.createElement('span');
    left.textContent = total > 0
      ? completed + ' / ' + total + ' completed'
      : completed + ' completed';
    meta.appendChild(left);

    var right = document.createElement('span');
    right.textContent = formatStudyTime(secondsSpent) + ' studied';
    meta.appendChild(right);

    var track = document.createElement('div');
    track.className = 'jdn-up-track';

    var fill = document.createElement('div');
    fill.className = 'jdn-up-fill';
    var pct = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;
    fill.style.width = pct + '%';
    track.appendChild(fill);

    wrap.appendChild(meta);
    wrap.appendChild(track);
    return wrap;
  }

  function decorateHubPages() {
    if (state.isStudyPage) return;

    var progressByPath = {};
    var completedByUnit = {};
    for (var i = 0; i < state.allProgress.length; i++) {
      var p = state.allProgress[i];
      if (!p || !p.page_path) continue;
      progressByPath[p.page_path] = p;
      if (p.status === 'completed' && p.unit_key) {
        completedByUnit[p.unit_key] = (completedByUnit[p.unit_key] || 0) + 1;
      }
    }

    var secondsByUnit = {};
    for (var j = 0; j < state.allSessions.length; j++) {
      var s = state.allSessions[j];
      if (!s || !s.unit_key) continue;
      secondsByUnit[s.unit_key] = (secondsByUnit[s.unit_key] || 0) + (Number(s.seconds_spent) || 0);
    }

    // 1. Unit Hub chapter cards (*/index.html)
    var chapterCards = document.querySelectorAll('a.unit-chapter-card[href]');
    if (chapterCards.length > 0) {
      var uniqueLivePaths = {};
      var unitCompleted = 0;

      for (var c = 0; c < chapterCards.length; c++) {
        var card = chapterCards[c];
        var oldBadge = card.querySelector('.jdn-card-status');
        if (oldBadge) oldBadge.remove();

        var resolvedPath = '';
        try {
          resolvedPath = normalizePagePath(new URL(card.getAttribute('href'), window.location.href).pathname);
        } catch (_) {
          continue;
        }
        if (card.classList.contains('is-live')) {
          uniqueLivePaths[resolvedPath] = true;
        }

        var row = progressByPath[resolvedPath];
        if (!row || !row.status || row.status === 'not_started') continue;

        var badge = document.createElement('span');
        badge.className = 'jdn-card-status';
        badge.setAttribute('data-status', row.status);
        if (row.status === 'completed') badge.textContent = '✓ Completed';
        else if (row.status === 'needs_review') badge.textContent = '↻ Needs Review';
        else badge.textContent = '● In Progress';

        var topRow = card.querySelector('.unit-chapter-top');
        if (topRow) {
          topRow.appendChild(badge);
        } else {
          card.insertBefore(badge, card.firstChild);
        }
      }

      var liveKeys = Object.keys(uniqueLivePaths);
      for (var k = 0; k < liveKeys.length; k++) {
        var pr = progressByPath[liveKeys[k]];
        if (pr && pr.status === 'completed') unitCompleted += 1;
      }

      var hubHeaderCopy = document.querySelector('.hub-header-copy');
      if (hubHeaderCopy && liveKeys.length > 0) {
        var oldBar = hubHeaderCopy.querySelector('.jdn-unit-progress');
        if (oldBar) oldBar.remove();
        hubHeaderCopy.appendChild(
          makeUnitProgressBar(unitCompleted, liveKeys.length, secondsByUnit[state.unitKey] || 0)
        );
      }
    }

    // 2. Course Portal Bento Cards (adl.html, drl.html, special.html)
    var bentoCards = document.querySelectorAll('a.bento-card[data-unit]');
    for (var b = 0; b < bentoCards.length; b++) {
      var bCard = bentoCards[b];
      var oldBBar = bCard.querySelector('.jdn-unit-progress');
      if (oldBBar) oldBBar.remove();

      var uKey = bCard.getAttribute('data-unit');
      if (!uKey) continue;

      var totalLive = 0;
      var dotTrack = bCard.querySelector('.dot-track');
      if (dotTrack) {
        var m = String(dotTrack.textContent || '').match(/(\d+)\s*\/\s*(\d+)/);
        if (m) totalLive = parseInt(m[1], 10) || 0;
      }

      var comp = completedByUnit[uKey] || 0;
      var secs = secondsByUnit[uKey] || 0;
      if (comp > 0 || secs > 0 || totalLive > 0) {
        var barEl = makeUnitProgressBar(comp, totalLive, secs);
        var foot = bCard.querySelector('.bento-foot');
        if (foot && foot.parentNode === bCard) {
          bCard.insertBefore(barEl, foot);
        } else {
          bCard.appendChild(barEl);
        }
      }
    }
  }

  /* ==================== BOOKMARKS ==================== */

  function syncBookmarkDerivedViews() {
    state.pageBookmarks = state.allBookmarks.filter(function (b) {
      return b.page_path === state.pagePath;
    });
    updateCounts();
    renderResumeBar();
    if (state.isHome) {
      renderContinueReading(state.allBookmarks.slice(0, 12));
    }
    if (state.drawerOpen && state.activeTab === 'bookmarks') {
      renderDrawerContent();
    }
  }

  function updateCounts() {
    var bmBadge = document.querySelector('#' + BAR_ID + ' [data-st-bm-count]');
    if (bmBadge) bmBadge.textContent = String(state.allBookmarks.length);

    var notesBadge = document.querySelector('#' + BAR_ID + ' [data-st-notes-count]');
    if (notesBadge) notesBadge.textContent = String(state.notes.length);

    var bmTab = document.querySelector('#' + DRAWER_ID + ' [data-tab="bookmarks"]');
    if (bmTab) bmTab.textContent = 'Bookmarks (' + state.allBookmarks.length + ')';

    var notesTab = document.querySelector('#' + DRAWER_ID + ' [data-tab="notes"]');
    if (notesTab) notesTab.textContent = 'Sticky Notes (' + state.notes.length + ')';
  }

  function renderResumeBar() {
    removeEl(RESUME_ID);
    var latest = state.pageBookmarks[0];
    if (!latest || !state.isStudyPage) return;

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
    var headingLabel = latest.heading_text || latest.page_title || 'Saved position';
    var pct = typeof latest.scroll_pct === 'number' ? latest.scroll_pct : 0;
    strong.textContent = headingLabel + ' (' + pct + '%)';
    textWrap.appendChild(strong);

    var actions = document.createElement('div');
    actions.className = 'jdn-resume-actions';

    var jumpBtn = document.createElement('button');
    jumpBtn.type = 'button';
    jumpBtn.className = 'jdn-res-btn is-primary';
    jumpBtn.textContent = 'Jump';
    jumpBtn.addEventListener('click', function () {
      jumpToTarget(latest.heading_id, latest.scroll_pct);
    });

    var clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'jdn-res-btn';
    clearBtn.textContent = 'Clear';
    clearBtn.addEventListener('click', function () {
      deleteBookmark(latest);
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

  function flashAddBookmarkButton(text) {
    var btn = document.querySelector('#' + BAR_ID + ' [data-st-add-bm]');
    if (!btn) return;
    btn.textContent = text;
    if (text !== '+ Bookmark') {
      setTimeout(function () {
        var b = document.querySelector('#' + BAR_ID + ' [data-st-add-bm]');
        if (b) b.textContent = '+ Bookmark';
      }, 1700);
    }
  }

  function upsertLocalBookmark(row) {
    if (!row) return;
    var filtered = state.allBookmarks.filter(function (b) {
      if (row.id && b.id) return b.id !== row.id;
      return !(b.page_path === row.page_path && (b.heading_id || '') === (row.heading_id || ''));
    });
    filtered.unshift(row);
    state.allBookmarks = filtered;
    syncBookmarkDerivedViews();
  }

  function saveCurrentBookmark() {
    if (!state.client || !state.user) return;
    var h = findNearestVisibleHeading();
    var pct = getScrollPct();
    var now = new Date().toISOString();
    var payload = {
      user_id: state.user.id,
      page_path: state.pagePath,
      page_title: getPageTitle(),
      heading_id: h.id || '',
      heading_text: h.text || getPageTitle(),
      scroll_pct: pct,
      updated_at: now
    };

    flashAddBookmarkButton('Saving…');

    var exactMatch = null;
    for (var i = 0; i < state.pageBookmarks.length; i++) {
      if ((state.pageBookmarks[i].heading_id || '') === payload.heading_id) {
        exactMatch = state.pageBookmarks[i];
        break;
      }
    }

    var onDone = function (res) {
      if (res.error) {
        flashAddBookmarkButton('Save failed');
        return;
      }
      upsertLocalBookmark(res.data || payload);
      flashAddBookmarkButton('✓ Bookmarked!');
    };

    if (exactMatch && exactMatch.id) {
      state.client
        .from('reading_bookmarks')
        .update({
          page_title: payload.page_title,
          heading_text: payload.heading_text,
          scroll_pct: payload.scroll_pct,
          updated_at: now
        })
        .eq('id', exactMatch.id)
        .eq('user_id', state.user.id)
        .select()
        .single()
        .then(onDone)
        .catch(function () { flashAddBookmarkButton('Save failed'); });
      return;
    }

    state.client
      .from('reading_bookmarks')
      .insert(payload)
      .select()
      .single()
      .then(function (res) {
        var err = res.error;
        if (
          err &&
          (err.code === '23505' ||
            String(err.message || '').toLowerCase().indexOf('duplicate') !== -1 ||
            String(err.message || '').toLowerCase().indexOf('unique') !== -1)
        ) {
          return state.client
            .from('reading_bookmarks')
            .upsert(payload, { onConflict: 'user_id,page_path' })
            .select()
            .single()
            .then(onDone);
        }
        onDone(res);
      })
      .catch(function () {
        flashAddBookmarkButton('Save failed');
      });
  }

  function deleteBookmark(row) {
    if (!state.client || !state.user || !row) return;
    var q = state.client
      .from('reading_bookmarks')
      .delete()
      .eq('user_id', state.user.id);

    if (row.id) {
      q = q.eq('id', row.id);
    } else {
      q = q.eq('page_path', row.page_path);
    }

    q.then(function (res) {
      if (!res.error) {
        state.allBookmarks = state.allBookmarks.filter(function (b) {
          if (row.id && b.id) return b.id !== row.id;
          return b.page_path !== row.page_path;
        });
        syncBookmarkDerivedViews();
      }
    });
  }

  function maybeAutoJumpFromQuery() {
    if (state.handledBmParam) return;
    state.handledBmParam = true;
    var params;
    try {
      params = new URLSearchParams(window.location.search || '');
    } catch (_) {
      return;
    }
    var bmId = params.get('bm');
    if (!bmId) return;

    var match = null;
    for (var i = 0; i < state.pageBookmarks.length; i++) {
      if (String(state.pageBookmarks[i].id) === String(bmId)) {
        match = state.pageBookmarks[i];
        break;
      }
    }
    if (!match) match = state.pageBookmarks[0];
    if (match) {
      setTimeout(function () {
        jumpToTarget(match.heading_id, match.scroll_pct);
      }, 120);
    }
    try {
      params.delete('bm');
      var qs = params.toString();
      var cleanUrl = window.location.pathname + (qs ? '?' + qs : '') + (window.location.hash || '');
      window.history.replaceState(null, '', cleanUrl);
    } catch (_) {}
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

      var link = document.createElement('a');
      link.className = 'jdn-cont-link';
      link.setAttribute('href', buildBookmarkHref(row));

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
        deleteBookmark(row);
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

  /* ==================== STICKY NOTES ==================== */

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
          updateCounts();
          if (state.drawerOpen && state.activeTab === 'notes') {
            renderDrawerContent();
          }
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
        updateCounts();
        renderDrawerContent(res.data.id);
      });
  }

  /* ==================== UNIFIED 2-TAB STUDY DRAWER ==================== */

  function setDrawerOpen(open, tab) {
    if (tab === 'bookmarks' || tab === 'notes') {
      state.activeTab = tab;
    }
    state.drawerOpen = !!open;
    var drawer = document.getElementById(DRAWER_ID);
    var backdrop = document.getElementById(BACKDROP_ID);
    if (drawer) {
      drawer.classList.toggle('is-open', state.drawerOpen);
      var tabs = drawer.querySelectorAll('.jdn-nd-tab');
      for (var i = 0; i < tabs.length; i++) {
        var isActive = tabs[i].getAttribute('data-tab') === state.activeTab;
        tabs[i].classList.toggle('is-active', isActive);
        tabs[i].setAttribute('aria-selected', isActive ? 'true' : 'false');
      }
    }
    if (backdrop) backdrop.classList.toggle('is-open', state.drawerOpen);
    if (state.drawerOpen) {
      renderDrawerContent();
    }
  }

  function buildBookmarkCard(row, isCurrentPage) {
    var card = document.createElement('div');
    card.className = 'jdn-bm-card' + (isCurrentPage ? ' is-current' : '');

    var title = document.createElement('div');
    title.className = 'jdn-bm-title';
    title.textContent = isCurrentPage
      ? (row.heading_text || row.page_title || 'Saved position')
      : (row.page_title || row.page_path || 'Saved Page');
    card.appendChild(title);

    if (!isCurrentPage && row.heading_text) {
      var sec = document.createElement('div');
      sec.className = 'jdn-bm-sec';
      sec.textContent = '§ ' + row.heading_text;
      card.appendChild(sec);
    }

    var bottom = document.createElement('div');
    bottom.className = 'jdn-bm-row';

    var meta = document.createElement('div');
    meta.className = 'jdn-bm-meta';

    var pct = document.createElement('span');
    pct.className = 'jdn-bm-pct';
    pct.textContent = (typeof row.scroll_pct === 'number' ? row.scroll_pct : 0) + '%';
    meta.appendChild(pct);

    var ts = document.createElement('span');
    ts.textContent = formatRelativeTime(row.updated_at);
    meta.appendChild(ts);

    var actions = document.createElement('div');
    actions.className = 'jdn-bm-actions';

    if (isCurrentPage) {
      var jumpBtn = document.createElement('button');
      jumpBtn.type = 'button';
      jumpBtn.className = 'jdn-bm-act is-primary';
      jumpBtn.textContent = 'Jump';
      jumpBtn.addEventListener('click', function () {
        if (window.innerWidth < 768) setDrawerOpen(false);
        jumpToTarget(row.heading_id, row.scroll_pct);
      });
      actions.appendChild(jumpBtn);
    } else {
      var openLink = document.createElement('a');
      openLink.className = 'jdn-bm-act is-primary';
      openLink.setAttribute('href', buildBookmarkHref(row));
      openLink.textContent = 'Open';
      actions.appendChild(openLink);
    }

    var delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'jdn-bm-act is-del';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', function () {
      delBtn.disabled = true;
      deleteBookmark(row);
    });
    actions.appendChild(delBtn);

    bottom.appendChild(meta);
    bottom.appendChild(actions);
    card.appendChild(bottom);
    return card;
  }

  function renderBookmarksTab(subbar, body) {
    var countText = state.isStudyPage
      ? state.pageBookmarks.length + ' on this page · ' + state.allBookmarks.length + ' total'
      : state.allBookmarks.length + ' total saved';

    var summary = document.createElement('span');
    summary.textContent = countText;
    subbar.appendChild(summary);

    if (state.isStudyPage) {
      var addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'jdn-nd-new';
      addBtn.textContent = '+ Bookmark Here';
      addBtn.addEventListener('click', saveCurrentBookmark);
      subbar.appendChild(addBtn);
    }

    var search = document.createElement('input');
    search.type = 'search';
    search.className = 'jdn-nd-search';
    search.placeholder = 'Filter bookmarks by chapter or section…';
    search.value = state.bookmarkFilter;
    search.addEventListener('input', function () {
      state.bookmarkFilter = search.value || '';
      renderBookmarksListOnly(body);
    });
    subbar.appendChild(search);

    renderBookmarksListOnly(body);
  }

  function renderBookmarksListOnly(body) {
    body.innerHTML = '';
    var q = (state.bookmarkFilter || '').trim().toLowerCase();

    var matches = function (b) {
      if (!q) return true;
      var hay = ((b.page_title || '') + ' ' + (b.heading_text || '') + ' ' + (b.page_path || '')).toLowerCase();
      return hay.indexOf(q) !== -1;
    };

    var thisPage = state.pageBookmarks.filter(matches);
    var others = state.allBookmarks.filter(function (b) {
      return b.page_path !== state.pagePath && matches(b);
    });

    if (thisPage.length === 0 && others.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'jdn-nd-empty';
      empty.textContent = q
        ? 'No bookmarks match "' + state.bookmarkFilter + '".'
        : 'No saved bookmarks yet. Open any chapter and click "+ Bookmark" to save your exact reading spot.';
      body.appendChild(empty);
      return;
    }

    if (state.isStudyPage && thisPage.length > 0) {
      var lbl1 = document.createElement('div');
      lbl1.className = 'jdn-nd-group-label';
      lbl1.textContent = 'This Page (' + thisPage.length + ')';
      body.appendChild(lbl1);
      thisPage.forEach(function (row) {
        body.appendChild(buildBookmarkCard(row, true));
      });
    }

    var allList = state.isStudyPage ? others : state.allBookmarks.filter(matches);
    if (allList.length > 0) {
      var lbl2 = document.createElement('div');
      lbl2.className = 'jdn-nd-group-label';
      lbl2.textContent = (state.isStudyPage ? 'Other Chapters (' : 'All Saved Bookmarks (') + allList.length + ')';
      body.appendChild(lbl2);
      allList.forEach(function (row) {
        body.appendChild(buildBookmarkCard(row, false));
      });
    }
  }

  function renderNotesTab(subbar, body, focusNoteId) {
    var summary = document.createElement('span');
    summary.textContent = state.isStudyPage
      ? state.notes.length + (state.notes.length === 1 ? ' note on this page' : ' notes on this page')
      : 'Page-scoped sticky notes';
    subbar.appendChild(summary);

    if (state.isStudyPage) {
      var newBtn = document.createElement('button');
      newBtn.type = 'button';
      newBtn.className = 'jdn-nd-new';
      newBtn.textContent = '+ New Note';
      newBtn.addEventListener('click', createNewNote);
      subbar.appendChild(newBtn);
    }

    if (!state.isStudyPage) {
      var hint = document.createElement('div');
      hint.className = 'jdn-nd-empty';
      hint.textContent = 'Open any lesson or workbook chapter to create and view sticky notes tagged to sections.';
      body.appendChild(hint);
      return;
    }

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

  function renderDrawerContent(focusNoteId) {
    var subbar = document.querySelector('#' + DRAWER_ID + ' .jdn-nd-subbar');
    var body = document.querySelector('#' + DRAWER_ID + ' .jdn-nd-body');
    if (!subbar || !body) return;
    subbar.innerHTML = '';
    body.innerHTML = '';

    if (state.activeTab === 'notes') {
      renderNotesTab(subbar, body, focusNoteId);
    } else {
      renderBookmarksTab(subbar, body);
    }
  }

  function mountStudyUI() {
    if (!document.getElementById(BAR_ID)) {
      var bar = document.createElement('div');
      bar.id = BAR_ID;
      bar.setAttribute('role', 'toolbar');
      bar.setAttribute('aria-label', 'Study bookmarks and sticky notes');

      if (state.isStudyPage) {
        var addBmBtn = document.createElement('button');
        addBmBtn.type = 'button';
        addBmBtn.className = 'jdn-st-btn is-accent';
        addBmBtn.setAttribute('data-st-add-bm', 'true');
        addBmBtn.textContent = '+ Bookmark';
        addBmBtn.addEventListener('click', saveCurrentBookmark);
        bar.appendChild(addBmBtn);
      }

      var bmListBtn = document.createElement('button');
      bmListBtn.type = 'button';
      bmListBtn.className = 'jdn-st-btn';
      bmListBtn.setAttribute('data-st-bm-toggle', 'true');
      bmListBtn.appendChild(document.createTextNode('🔖 Bookmarks '));
      var bmBadge = document.createElement('span');
      bmBadge.className = 'jdn-st-badge';
      bmBadge.setAttribute('data-st-bm-count', 'true');
      bmBadge.textContent = '0';
      bmListBtn.appendChild(bmBadge);
      bmListBtn.addEventListener('click', function () {
        if (state.drawerOpen && state.activeTab === 'bookmarks') {
          setDrawerOpen(false);
        } else {
          setDrawerOpen(true, 'bookmarks');
        }
      });
      bar.appendChild(bmListBtn);

      if (state.isStudyPage) {
        var notesBtn = document.createElement('button');
        notesBtn.type = 'button';
        notesBtn.className = 'jdn-st-btn';
        notesBtn.setAttribute('data-st-notes-toggle', 'true');
        notesBtn.appendChild(document.createTextNode('📝 Notes '));
        var notesBadge = document.createElement('span');
        notesBadge.className = 'jdn-st-badge';
        notesBadge.setAttribute('data-st-notes-count', 'true');
        notesBadge.textContent = '0';
        notesBtn.appendChild(notesBadge);
        notesBtn.addEventListener('click', function () {
          if (state.drawerOpen && state.activeTab === 'notes') {
            setDrawerOpen(false);
          } else {
            setDrawerOpen(true, 'notes');
          }
        });
        bar.appendChild(notesBtn);
      }

      document.body.appendChild(bar);
    }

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
      drawer.setAttribute('aria-label', 'Bookmarks and Sticky Notes');

      var top = document.createElement('div');
      top.className = 'jdn-nd-top';

      var tabs = document.createElement('div');
      tabs.className = 'jdn-nd-tabs';
      tabs.setAttribute('role', 'tablist');

      var tabBm = document.createElement('button');
      tabBm.type = 'button';
      tabBm.className = 'jdn-nd-tab is-active';
      tabBm.setAttribute('data-tab', 'bookmarks');
      tabBm.setAttribute('role', 'tab');
      tabBm.setAttribute('aria-selected', 'true');
      tabBm.textContent = 'Bookmarks (0)';
      tabBm.addEventListener('click', function () { setDrawerOpen(true, 'bookmarks'); });

      var tabNotes = document.createElement('button');
      tabNotes.type = 'button';
      tabNotes.className = 'jdn-nd-tab';
      tabNotes.setAttribute('data-tab', 'notes');
      tabNotes.setAttribute('role', 'tab');
      tabNotes.setAttribute('aria-selected', 'false');
      tabNotes.textContent = 'Sticky Notes (0)';
      tabNotes.addEventListener('click', function () { setDrawerOpen(true, 'notes'); });

      tabs.appendChild(tabBm);
      tabs.appendChild(tabNotes);

      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'jdn-nd-close';
      closeBtn.setAttribute('aria-label', 'Close study drawer');
      closeBtn.textContent = '×';
      closeBtn.addEventListener('click', function () { setDrawerOpen(false); });

      top.appendChild(tabs);
      top.appendChild(closeBtn);

      var subbar = document.createElement('div');
      subbar.className = 'jdn-nd-subbar';

      var body = document.createElement('div');
      body.className = 'jdn-nd-body';

      drawer.appendChild(top);
      drawer.appendChild(subbar);
      drawer.appendChild(body);
      document.body.appendChild(drawer);
    }
  }

  function loadAllData() {
    if (!state.client || !state.user) return;

    // 1. All bookmarks across all chapters
    state.client
      .from('reading_bookmarks')
      .select('id, page_path, page_title, heading_id, heading_text, scroll_pct, updated_at')
      .eq('user_id', state.user.id)
      .order('updated_at', { ascending: false })
      .limit(100)
      .then(function (res) {
        if (!res.error && Array.isArray(res.data)) {
          state.allBookmarks = res.data;
          syncBookmarkDerivedViews();
          if (state.isStudyPage) {
            maybeAutoJumpFromQuery();
          }
        }
      });

    // 2. Study page: sticky notes + current chapter progress + page sessions
    if (state.isStudyPage) {
      state.client
        .from('sticky_notes')
        .select('id, page_path, section_id, section_label, content, color, created_at, updated_at')
        .eq('user_id', state.user.id)
        .eq('page_path', state.pagePath)
        .order('updated_at', { ascending: false })
        .then(function (res) {
          if (!res.error && Array.isArray(res.data)) {
            state.notes = res.data;
            updateCounts();
            if (state.drawerOpen && state.activeTab === 'notes') {
              renderDrawerContent();
            }
          }
        });

      state.client
        .from('chapter_progress')
        .select('id, page_path, unit_key, page_title, status, completed_at, updated_at')
        .eq('user_id', state.user.id)
        .eq('page_path', state.pagePath)
        .maybeSingle()
        .then(function (res) {
          if (!res.error && res.data) {
            state.currentProgress = res.data;
            state.autoMarkedInProgress = true;
          }
          renderChapterProgressStrip();
        });

      state.client
        .from('study_sessions')
        .select('study_date, seconds_spent')
        .eq('user_id', state.user.id)
        .eq('page_path', state.pagePath)
        .then(function (res) {
          if (!res.error && Array.isArray(res.data)) {
            var todayStr = getLocalDateString();
            var todaySum = 0;
            var totalSum = 0;
            for (var i = 0; i < res.data.length; i++) {
              var sec = Number(res.data[i].seconds_spent) || 0;
              totalSum += sec;
              if (res.data[i].study_date === todayStr) todaySum += sec;
            }
            state.todayPageSeconds = todaySum;
            state.totalPageSeconds = totalSum;
            updateTimerTooltip();
          }
        });
    } else {
      // 3. Hub / Home pages: load all chapter_progress + all study_sessions
      Promise.all([
        state.client
          .from('chapter_progress')
          .select('page_path, unit_key, status, completed_at, updated_at')
          .eq('user_id', state.user.id),
        state.client
          .from('study_sessions')
          .select('study_date, page_path, unit_key, seconds_spent')
          .eq('user_id', state.user.id)
      ]).then(function (results) {
        var progRes = results[0];
        var sessRes = results[1];
        if (progRes && !progRes.error && Array.isArray(progRes.data)) {
          state.allProgress = progRes.data;
        }
        if (sessRes && !sessRes.error && Array.isArray(sessRes.data)) {
          state.allSessions = sessRes.data;
        }
        if (state.isHome) {
          renderHomeDashboard();
        }
        decorateHubPages();
      });
    }
  }

  function initWithAuth(auth) {
    if (!auth || !auth.client || !auth.user) return;
    if (state.user && state.user.id === auth.user.id && state.client === auth.client) return;

    teardownAll();
    injectStyles();

    state.client = auth.client;
    state.user = auth.user;
    state.pagePath = normalizePagePath(window.location.pathname);
    state.unitKey = deriveUnitKey(state.pagePath);
    state.rootPrefix = computeRootPrefix(state.pagePath);

    var kind = detectPageKind(state.pagePath);
    state.isHome = kind.isHome;
    state.isStudyPage = kind.isStudyPage;

    mountStudyUI();
    if (state.isStudyPage) {
      renderChapterProgressStrip();
      startStudyTimerSync();
    }
    loadAllData();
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

  if (window.__JDN_AUTH__ && window.__JDN_AUTH__.client && window.__JDN_AUTH__.user) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { initWithAuth(window.__JDN_AUTH__); }, { once: true });
    } else {
      initWithAuth(window.__JDN_AUTH__);
    }
  }
})();
