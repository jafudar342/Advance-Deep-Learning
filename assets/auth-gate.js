/* ==========================================================================
   Jafar's Deep Notes — Fail-Closed Supabase Auth Gate
   Loads synchronously in <head> right after supabase-js and auth-config.js.
   Blocks all page content until a valid Supabase session is verified.
   ========================================================================== */
(function () {
  'use strict';

  var GATE_ID = 'jdn-auth-gate';
  var STYLE_ID = 'jdn-auth-gate-style';
  var LOCK_CLASS = 'jdn-auth-locked';
  var LOGOUT_ATTR = 'data-auth-logout';

  // 1. Fail-closed immediately before <body> paints.
  var rootEl = document.documentElement;
  rootEl.classList.add(LOCK_CLASS);

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      'html.' + LOCK_CLASS + ' { overflow: hidden !important; background: #070b14; }',
      'html.' + LOCK_CLASS + ' body { overflow: hidden !important; margin: 0 !important; }',
      'html.' + LOCK_CLASS + ' body > *:not(#' + GATE_ID + ') { display: none !important; }',
      '#' + GATE_ID + ' {',
      '  position: fixed; inset: 0; z-index: 2147483647;',
      '  display: flex; align-items: center; justify-content: center;',
      '  padding: 20px; box-sizing: border-box;',
      '  background: radial-gradient(circle at 20% 15%, rgba(56, 189, 248, 0.14), transparent 45%),',
      '              radial-gradient(circle at 80% 85%, rgba(129, 140, 248, 0.14), transparent 45%),',
      '              #070b14;',
      '  color: #eef2ff;',
      '  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;',
      '}',
      '[data-theme="light"] #' + GATE_ID + ' {',
      '  background: radial-gradient(circle at 20% 15%, rgba(37, 99, 235, 0.08), transparent 45%),',
      '              radial-gradient(circle at 80% 85%, rgba(13, 148, 136, 0.08), transparent 45%),',
      '              #f8fafc;',
      '  color: #0f172a;',
      '}',
      '[data-theme="cyberpunk"] #' + GATE_ID + ' {',
      '  background: radial-gradient(circle at 20% 15%, rgba(255, 0, 60, 0.16), transparent 45%),',
      '              radial-gradient(circle at 80% 85%, rgba(0, 240, 255, 0.14), transparent 45%),',
      '              #06050b;',
      '  color: #eef4ff;',
      '}',
      '[data-theme="mw"] #' + GATE_ID + ' {',
      '  background: radial-gradient(circle at 50% 30%, rgba(57, 255, 122, 0.08), transparent 55%), #070a08;',
      '  color: #e6efe8;',
      '}',
      '#' + GATE_ID + ' .jdn-auth-card {',
      '  width: 100%; max-width: 410px; box-sizing: border-box;',
      '  padding: 28px 26px 24px; border-radius: 16px;',
      '  background: rgba(15, 23, 42, 0.94);',
      '  border: 1px solid rgba(148, 163, 184, 0.24);',
      '  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);',
      '  backdrop-filter: blur(16px);',
      '}',
      '[data-theme="light"] #' + GATE_ID + ' .jdn-auth-card {',
      '  background: #ffffff; border-color: #cbd5e1;',
      '  box-shadow: 0 20px 50px rgba(15, 23, 42, 0.12);',
      '}',
      '[data-theme="cyberpunk"] #' + GATE_ID + ' .jdn-auth-card {',
      '  background: #0d1021; border: 1px solid rgba(0, 240, 255, 0.45); border-radius: 2px;',
      '  box-shadow: 0 0 36px rgba(0, 240, 255, 0.16), inset 0 2px 0 #fcee0a;',
      '}',
      '[data-theme="mw"] #' + GATE_ID + ' .jdn-auth-card {',
      '  background: #0d130f; border: 1px solid rgba(57, 255, 122, 0.36); border-radius: 4px;',
      '  box-shadow: 0 0 32px rgba(57, 255, 122, 0.12);',
      '}',
      '#' + GATE_ID + ' .jdn-auth-brand {',
      '  display: flex; align-items: center; gap: 10px; margin-bottom: 14px;',
      '}',
      '#' + GATE_ID + ' .jdn-auth-emblem {',
      '  width: 34px; height: 34px; border-radius: 9px;',
      '  display: inline-flex; align-items: center; justify-content: center;',
      '  font-weight: 800; font-size: 13px; letter-spacing: 0.04em;',
      '  background: linear-gradient(135deg, #4f46e5, #0d9488); color: #ffffff;',
      '}',
      '[data-theme="cyberpunk"] #' + GATE_ID + ' .jdn-auth-emblem {',
      '  background: #fcee0a; color: #06050b; border-radius: 2px;',
      '}',
      '[data-theme="mw"] #' + GATE_ID + ' .jdn-auth-emblem {',
      '  background: #39ff7a; color: #060a07; border-radius: 3px;',
      '}',
      '#' + GATE_ID + ' .jdn-auth-title {',
      '  margin: 0; font-size: 1.15rem; font-weight: 700; line-height: 1.25;',
      '}',
      '#' + GATE_ID + ' .jdn-auth-sub {',
      '  margin: 4px 0 18px; font-size: 0.86rem; line-height: 1.45; opacity: 0.78;',
      '}',
      '#' + GATE_ID + ' .jdn-auth-tabs {',
      '  display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-bottom: 16px;',
      '  padding: 4px; border-radius: 10px; background: rgba(148, 163, 184, 0.12);',
      '}',
      '#' + GATE_ID + ' .jdn-auth-tab {',
      '  appearance: none; border: 0; background: transparent; color: inherit;',
      '  font: inherit; font-size: 0.78rem; font-weight: 600; padding: 7px 6px;',
      '  border-radius: 7px; cursor: pointer; opacity: 0.72; transition: all 0.15s ease;',
      '}',
      '#' + GATE_ID + ' .jdn-auth-tab.is-active {',
      '  background: rgba(99, 102, 241, 0.25); opacity: 1;',
      '  box-shadow: inset 0 0 0 1px rgba(129, 140, 248, 0.45);',
      '}',
      '[data-theme="light"] #' + GATE_ID + ' .jdn-auth-tab.is-active {',
      '  background: #ffffff; color: #1e293b; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.12);',
      '}',
      '[data-theme="cyberpunk"] #' + GATE_ID + ' .jdn-auth-tab.is-active {',
      '  background: #fcee0a; color: #06050b; box-shadow: none; border-radius: 2px;',
      '}',
      '[data-theme="mw"] #' + GATE_ID + ' .jdn-auth-tab.is-active {',
      '  background: rgba(57, 255, 122, 0.2); color: #39ff7a;',
      '  box-shadow: inset 0 0 0 1px rgba(57, 255, 122, 0.5); border-radius: 2px;',
      '}',
      '#' + GATE_ID + ' .jdn-auth-field { margin-bottom: 12px; }',
      '#' + GATE_ID + ' .jdn-auth-label {',
      '  display: block; font-size: 0.78rem; font-weight: 600; margin-bottom: 5px; opacity: 0.85;',
      '}',
      '#' + GATE_ID + ' .jdn-auth-input {',
      '  width: 100%; box-sizing: border-box; padding: 10px 12px; border-radius: 9px;',
      '  border: 1px solid rgba(148, 163, 184, 0.32);',
      '  background: rgba(15, 23, 42, 0.65); color: inherit;',
      '  font: inherit; font-size: 0.92rem; outline: none;',
      '}',
      '[data-theme="light"] #' + GATE_ID + ' .jdn-auth-input {',
      '  background: #f8fafc; border-color: #cbd5e1; color: #0f172a;',
      '}',
      '#' + GATE_ID + ' .jdn-auth-input:focus {',
      '  border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2);',
      '}',
      '[data-theme="cyberpunk"] #' + GATE_ID + ' .jdn-auth-input:focus {',
      '  border-color: #00f0ff; box-shadow: 0 0 0 2px rgba(0, 240, 255, 0.25);',
      '}',
      '[data-theme="mw"] #' + GATE_ID + ' .jdn-auth-input:focus {',
      '  border-color: #39ff7a; box-shadow: 0 0 0 2px rgba(57, 255, 122, 0.22);',
      '}',
      '#' + GATE_ID + ' .jdn-auth-btn {',
      '  width: 100%; margin-top: 6px; padding: 11px 14px; border: 0; border-radius: 10px;',
      '  background: linear-gradient(135deg, #4f46e5, #0284c7); color: #ffffff;',
      '  font: inherit; font-size: 0.92rem; font-weight: 700; cursor: pointer;',
      '  transition: opacity 0.15s ease, transform 0.1s ease;',
      '}',
      '#' + GATE_ID + ' .jdn-auth-btn:hover { opacity: 0.93; }',
      '#' + GATE_ID + ' .jdn-auth-btn:disabled { opacity: 0.55; cursor: wait; }',
      '[data-theme="cyberpunk"] #' + GATE_ID + ' .jdn-auth-btn {',
      '  background: #fcee0a; color: #06050b; border-radius: 2px; text-transform: uppercase;',
      '}',
      '[data-theme="mw"] #' + GATE_ID + ' .jdn-auth-btn {',
      '  background: #39ff7a; color: #060a07; border-radius: 3px; text-transform: uppercase;',
      '}',
      '#' + GATE_ID + ' .jdn-auth-msg {',
      '  margin-top: 12px; padding: 10px 12px; border-radius: 9px;',
      '  font-size: 0.82rem; line-height: 1.45; display: none;',
      '}',
      '#' + GATE_ID + ' .jdn-auth-msg.is-error {',
      '  display: block; background: rgba(239, 68, 68, 0.14);',
      '  border: 1px solid rgba(239, 68, 68, 0.45); color: #fca5a5;',
      '}',
      '[data-theme="light"] #' + GATE_ID + ' .jdn-auth-msg.is-error {',
      '  color: #b91c1c; background: #fef2f2; border-color: #fca5a5;',
      '}',
      '#' + GATE_ID + ' .jdn-auth-msg.is-ok {',
      '  display: block; background: rgba(16, 185, 129, 0.14);',
      '  border: 1px solid rgba(16, 185, 129, 0.45); color: #6ee7b7;',
      '}',
      '[data-theme="light"] #' + GATE_ID + ' .jdn-auth-msg.is-ok {',
      '  color: #047857; background: #ecfdf5; border-color: #6ee7b7;',
      '}',
      '#' + GATE_ID + ' .jdn-auth-spinner {',
      '  display: flex; align-items: center; gap: 10px; padding: 12px 0; font-size: 0.9rem; opacity: 0.85;',
      '}',
      '#' + GATE_ID + ' .jdn-auth-dot {',
      '  width: 10px; height: 10px; border-radius: 50%; background: #38bdf8;',
      '  animation: jdnAuthPulse 1s ease-in-out infinite;',
      '}',
      '@keyframes jdnAuthPulse { 0%, 100% { opacity: 0.3; transform: scale(0.85); } 50% { opacity: 1; transform: scale(1.1); } }',
      '.jdn-logout-btn {',
      '  display: inline-flex; align-items: center; justify-content: center;',
      '  width: 34px; height: 34px; padding: 0; border-radius: 999px; cursor: pointer;',
      '  flex-shrink: 0; background: transparent; color: inherit;',
      '  border: 1px solid rgba(148, 163, 184, 0.32);',
      '  transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease, opacity 0.15s ease;',
      '}',
      '.jdn-logout-btn:hover { border-color: rgba(239, 68, 68, 0.72); color: #ef4444; background: rgba(239, 68, 68, 0.1); }',
      '.jdn-logout-btn:disabled { opacity: 0.5; cursor: wait; }',
      '[data-theme="cyberpunk"] .jdn-logout-btn { border-radius: 2px; border-color: rgba(0, 240, 255, 0.4); }',
      '[data-theme="mw"] .jdn-logout-btn { border-radius: 3px; border-color: rgba(57, 255, 122, 0.35); }'
    ].join('\n');
    (document.head || rootEl).appendChild(style);
  }

  injectStyles();

  // 2. Read Supabase config safely (supports both window.__JDN_AUTH_CONFIG__ and top-level consts).
  function readConfig() {
    var cfg = window.__JDN_AUTH_CONFIG__;
    var url = cfg && typeof cfg.url === 'string' ? cfg.url.trim() : '';
    var key = cfg && typeof cfg.key === 'string' ? cfg.key.trim() : '';

    if (!url && typeof SUPABASE_URL !== 'undefined' && typeof SUPABASE_URL === 'string') {
      url = SUPABASE_URL.trim();
    }
    if (!key && typeof SUPABASE_PUBLISHABLE_KEY !== 'undefined' && typeof SUPABASE_PUBLISHABLE_KEY === 'string') {
      key = SUPABASE_PUBLISHABLE_KEY.trim();
    }

    return { url: url, key: key };
  }

  function ensureGateElement() {
    var existing = document.getElementById(GATE_ID);
    if (existing) return existing;
    var el = document.createElement('div');
    el.id = GATE_ID;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Sign in to Jafar\'s Deep Notes');
    document.body.appendChild(el);
    return el;
  }

  function renderFatalError(title, detail) {
    rootEl.classList.add(LOCK_CLASS);
    var gate = ensureGateElement();
    gate.innerHTML = '';

    var card = document.createElement('div');
    card.className = 'jdn-auth-card';

    var brand = document.createElement('div');
    brand.className = 'jdn-auth-brand';
    brand.innerHTML = '<span class="jdn-auth-emblem">JD</span><h1 class="jdn-auth-title">Jafar\'s Deep Notes</h1>';
    card.appendChild(brand);

    var msg = document.createElement('div');
    msg.className = 'jdn-auth-msg is-error';
    msg.textContent = title + ' ' + detail;
    card.appendChild(msg);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'jdn-auth-btn';
    btn.style.marginTop = '14px';
    btn.textContent = 'Retry';
    btn.addEventListener('click', function () {
      window.location.reload();
    });
    card.appendChild(btn);

    gate.appendChild(card);
  }

  function renderLoading() {
    rootEl.classList.add(LOCK_CLASS);
    var gate = ensureGateElement();
    gate.innerHTML =
      '<div class="jdn-auth-card">' +
        '<div class="jdn-auth-brand">' +
          '<span class="jdn-auth-emblem">JD</span>' +
          '<h1 class="jdn-auth-title">Jafar\'s Deep Notes</h1>' +
        '</div>' +
        '<div class="jdn-auth-spinner">' +
          '<span class="jdn-auth-dot" aria-hidden="true"></span>' +
          '<span>Verifying session…</span>' +
        '</div>' +
      '</div>';
  }

  function removeLogoutButtons() {
    var btns = document.querySelectorAll('[' + LOGOUT_ATTR + ']');
    for (var i = 0; i < btns.length; i++) {
      btns[i].remove();
    }
  }

  function mountLogoutButton(client, user) {
    if (document.querySelector('[' + LOGOUT_ATTR + ']')) return;
    var host = document.querySelector('.nav-actions') || document.querySelector('.bar');
    if (!host) return;

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'jdn-logout-btn';
    btn.setAttribute(LOGOUT_ATTR, 'true');
    btn.setAttribute('aria-label', 'Sign out');
    btn.title = user && user.email ? 'Sign out (' + user.email + ')' : 'Sign out';
    btn.innerHTML =
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>' +
        '<polyline points="16 17 21 12 16 7"/>' +
        '<line x1="21" y1="12" x2="9" y2="12"/>' +
      '</svg>';

    btn.addEventListener('click', function () {
      btn.disabled = true;
      btn.title = 'Signing out…';
      client.auth.signOut().catch(function () {
        renderLoginForm(client, 'Sign-out encountered an error. Please refresh.');
      });
    });

    host.appendChild(btn);
  }

  var lastReadyUserId = null;

  function unlockPage(client, session) {
    var user = session && session.user ? session.user : null;
    var gate = document.getElementById(GATE_ID);
    if (gate) gate.remove();
    rootEl.classList.remove(LOCK_CLASS);
    mountLogoutButton(client, user);
    window.__JDN_AUTH__ = {
      client: client,
      session: session || null,
      user: user
    };
    var uid = user ? user.id : null;
    if (uid && uid !== lastReadyUserId) {
      lastReadyUserId = uid;
      try {
        window.dispatchEvent(new CustomEvent('jdn:auth-ready', { detail: window.__JDN_AUTH__ }));
      } catch (_) {}
    }
  }

  function clearAuthState() {
    var hadAuth = !!window.__JDN_AUTH__ || lastReadyUserId !== null;
    window.__JDN_AUTH__ = null;
    lastReadyUserId = null;
    if (hadAuth) {
      try {
        window.dispatchEvent(new CustomEvent('jdn:auth-cleared'));
      } catch (_) {}
    }
  }

  function renderLoginForm(client, initialError) {
    rootEl.classList.add(LOCK_CLASS);
    removeLogoutButtons();
    clearAuthState();
    var gate = ensureGateElement();
    var mode = 'signin';

    gate.innerHTML =
      '<div class="jdn-auth-card">' +
        '<div class="jdn-auth-brand">' +
          '<span class="jdn-auth-emblem">JD</span>' +
          '<h1 class="jdn-auth-title">Jafar\'s Deep Notes</h1>' +
        '</div>' +
        '<p class="jdn-auth-sub">Sign in to access the interactive M.Tech AI textbooks and notebooks.</p>' +
        '<div class="jdn-auth-tabs" role="tablist" aria-label="Authentication method">' +
          '<button type="button" class="jdn-auth-tab is-active" data-mode="signin" role="tab" aria-selected="true">Sign In</button>' +
          '<button type="button" class="jdn-auth-tab" data-mode="magic" role="tab" aria-selected="false">Magic Link</button>' +
          '<button type="button" class="jdn-auth-tab" data-mode="signup" role="tab" aria-selected="false">Sign Up</button>' +
        '</div>' +
        '<form id="jdn-auth-form" novalidate>' +
          '<div class="jdn-auth-field">' +
            '<label class="jdn-auth-label" for="jdn-auth-email">Email</label>' +
            '<input id="jdn-auth-email" class="jdn-auth-input" type="email" autocomplete="email" placeholder="you@example.com" required />' +
          '</div>' +
          '<div class="jdn-auth-field" id="jdn-auth-pass-wrap">' +
            '<label class="jdn-auth-label" for="jdn-auth-password">Password</label>' +
            '<input id="jdn-auth-password" class="jdn-auth-input" type="password" autocomplete="current-password" placeholder="••••••••" required />' +
          '</div>' +
          '<button type="submit" class="jdn-auth-btn" id="jdn-auth-submit">Sign In</button>' +
          '<div id="jdn-auth-msg" class="jdn-auth-msg" role="status" aria-live="polite"></div>' +
        '</form>' +
      '</div>';

    var form = document.getElementById('jdn-auth-form');
    var emailInput = document.getElementById('jdn-auth-email');
    var passWrap = document.getElementById('jdn-auth-pass-wrap');
    var passInput = document.getElementById('jdn-auth-password');
    var submitBtn = document.getElementById('jdn-auth-submit');
    var msgBox = document.getElementById('jdn-auth-msg');
    var tabs = gate.querySelectorAll('.jdn-auth-tab');

    function setMessage(text, kind) {
      if (!text) {
        msgBox.textContent = '';
        msgBox.className = 'jdn-auth-msg';
        return;
      }
      msgBox.textContent = text;
      msgBox.className = 'jdn-auth-msg ' + (kind === 'ok' ? 'is-ok' : 'is-error');
    }

    if (initialError) {
      setMessage(initialError, 'error');
    }

    function updateMode(nextMode) {
      mode = nextMode;
      setMessage('', '');
      for (var i = 0; i < tabs.length; i++) {
        var active = tabs[i].getAttribute('data-mode') === mode;
        tabs[i].classList.toggle('is-active', active);
        tabs[i].setAttribute('aria-selected', active ? 'true' : 'false');
      }
      if (mode === 'magic') {
        passWrap.style.display = 'none';
        passInput.required = false;
        submitBtn.textContent = 'Send Magic Link';
      } else if (mode === 'signup') {
        passWrap.style.display = '';
        passInput.required = true;
        passInput.setAttribute('autocomplete', 'new-password');
        submitBtn.textContent = 'Create Account';
      } else {
        passWrap.style.display = '';
        passInput.required = true;
        passInput.setAttribute('autocomplete', 'current-password');
        submitBtn.textContent = 'Sign In';
      }
    }

    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function (ev) {
        updateMode(ev.currentTarget.getAttribute('data-mode'));
      });
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var email = (emailInput.value || '').trim();
      var password = passInput.value || '';

      if (!email) {
        setMessage('Please enter your email address.', 'error');
        emailInput.focus();
        return;
      }
      if (mode !== 'magic' && password.length < 6) {
        setMessage('Please enter a password (at least 6 characters).', 'error');
        passInput.focus();
        return;
      }

      submitBtn.disabled = true;
      setMessage('', '');
      var redirectTo = window.location.href.split('#')[0];

      var req;
      if (mode === 'magic') {
        req = client.auth.signInWithOtp({
          email: email,
          options: { emailRedirectTo: redirectTo }
        });
      } else if (mode === 'signup') {
        req = client.auth.signUp({
          email: email,
          password: password,
          options: { emailRedirectTo: redirectTo }
        });
      } else {
        req = client.auth.signInWithPassword({
          email: email,
          password: password
        });
      }

      req
        .then(function (res) {
          submitBtn.disabled = false;
          if (res.error) {
            setMessage(res.error.message || 'Authentication failed.', 'error');
            return;
          }
          if (mode === 'magic') {
            setMessage('Magic link sent! Check your email and open the link on this device.', 'ok');
            return;
          }
          if (mode === 'signup' && !(res.data && res.data.session)) {
            setMessage('Account created! Check your email to confirm your address, then sign in.', 'ok');
            return;
          }
          if (res.data && res.data.session) {
            unlockPage(client, res.data.session);
          }
        })
        .catch(function (err) {
          submitBtn.disabled = false;
          setMessage((err && err.message) || 'Network error while signing in. Please try again.', 'error');
        });
    });

    emailInput.focus();
  }

  function bootAuthGate() {
    renderLoading();

    var cfg = readConfig();
    if (!cfg.url || !cfg.key || cfg.url.indexOf('https://') !== 0) {
      renderFatalError(
        'Authentication configuration is missing.',
        'Could not load valid Supabase credentials from assets/auth-config.js.'
      );
      return;
    }

    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      renderFatalError(
        'Authentication SDK failed to load.',
        'Check your network connection to cdn.jsdelivr.net and retry.'
      );
      return;
    }

    var client;
    try {
      client = window.supabase.createClient(cfg.url, cfg.key, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
    } catch (err) {
      renderFatalError(
        'Authentication client could not initialize.',
        (err && err.message) ? err.message : 'Invalid Supabase configuration.'
      );
      return;
    }

    window.__JDN_SUPABASE__ = client;

    client.auth.onAuthStateChange(function (_event, session) {
      if (session && session.user) {
        unlockPage(client, session);
      } else {
        renderLoginForm(client);
      }
    });

    client.auth
      .getSession()
      .then(function (res) {
        if (res.error) {
          renderLoginForm(client, res.error.message || 'Could not verify your session.');
          return;
        }
        if (res.data && res.data.session && res.data.session.user) {
          unlockPage(client, res.data.session);
        } else {
          renderLoginForm(client);
        }
      })
      .catch(function (err) {
        renderLoginForm(
          client,
          (err && err.message) || 'Unable to reach authentication server. Please try again.'
        );
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootAuthGate, { once: true });
  } else {
    bootAuthGate();
  }
})();
