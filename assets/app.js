/**
 * Advanced Deep Learning (CAI602C) — Shared Textbook Runtime
 * - Live Study Timer (auto-start, Pause/Resume, Reset, auto-pause on tab switch)
 * - Reading Progress Bar
 * - Proof Drawer & Viva Checkpoint Enhancements
 * - One-Click Copy-Code Buttons
 * - Active TOC Scroll Spy
 * - KaTeX Auto-Render Initialization
 */

(function () {
  'use strict';

  /* ========================================================================
     1. Live Study Timer
     ======================================================================== */
  const TIMER_STORAGE_KEY = 'cai602c_study_timer_seconds';

  function formatDuration(totalSeconds) {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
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
      if (displayEl) {
        displayEl.textContent = formatDuration(elapsedSeconds);
      }
      widget.classList.toggle('is-paused', !isRunning);
      if (toggleBtn) {
        toggleBtn.textContent = isRunning ? 'Pause' : 'Resume';
        toggleBtn.setAttribute('aria-pressed', String(!isRunning));
      }
      widget.title = pausedByVisibility
        ? 'Study Timer paused automatically while tab was inactive'
        : isRunning
          ? 'Live Study Timer (auto-pauses on tab switch)'
          : 'Study Timer paused';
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
        if (isRunning) {
          startTicking();
        } else {
          stopTicking();
        }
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

    // Auto-pause on tab switch, auto-resume on return if it was running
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

    // Auto-start if tab is visible
    if (!document.hidden) {
      startTicking();
    } else {
      isRunning = false;
      pausedByVisibility = true;
    }
    render();
  }

  /* ========================================================================
     2. Reading Progress Bar
     ======================================================================== */
  function initReadingProgress() {
    const bar = document.querySelector('[data-reading-progress]');
    if (!bar) return;

    let ticking = false;

    function updateProgress() {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      bar.style.width = `${pct.toFixed(2)}%`;
      ticking = false;
    }

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          window.requestAnimationFrame(updateProgress);
          ticking = true;
        }
      },
      { passive: true }
    );
    window.addEventListener('resize', updateProgress, { passive: true });
    updateProgress();
  }

  /* ========================================================================
     3. Copy-Code Buttons
     ======================================================================== */
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }

  function initCopyCodeButtons() {
    const blocks = document.querySelectorAll('.code-block');
    blocks.forEach((block) => {
      const codeEl = block.querySelector('pre code');
      if (!codeEl) return;

      let btn = block.querySelector('.copy-code-btn');
      if (!btn) {
        let header = block.querySelector('.code-header');
        if (!header) {
          header = document.createElement('div');
          header.className = 'code-header';
          header.innerHTML = '<span class="code-title">Code</span>';
          block.insertBefore(header, block.firstChild);
        }
        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'copy-code-btn';
        btn.textContent = 'Copy';
        header.appendChild(btn);
      }

      btn.addEventListener('click', async () => {
        const original = btn.textContent;
        try {
          await copyText(codeEl.textContent || '');
          btn.textContent = 'Copied ✓';
          btn.classList.add('copied');
          window.setTimeout(() => {
            btn.textContent = original;
            btn.classList.remove('copied');
          }, 1800);
        } catch (err) {
          btn.textContent = 'Copy Failed';
          window.setTimeout(() => {
            btn.textContent = original;
          }, 1800);
        }
      });
    });
  }

  /* ========================================================================
     4. Proof Drawers, Warm-Up Cards & Viva Checkpoints
     ======================================================================== */
  function initProofDrawers() {
    document.querySelectorAll('details.proof, details.viva-card, details.warmup-card').forEach((drawer) => {
      drawer.addEventListener('toggle', () => {
        if (drawer.open && typeof window.renderMathInElement === 'function') {
          window.renderMathInElement(drawer, {
            delimiters: [
              { left: '$$', right: '$$', display: true },
              { left: '\\[', right: '\\]', display: true },
              { left: '$', right: '$', display: false },
              { left: '\\(', right: '\\)', display: false },
            ],
            throwOnError: false,
          });
        }
      });
    });
  }

  /* ========================================================================
     5. Active Table of Contents Highlighting
     ======================================================================== */
  function initTocScrollSpy() {
    const tocLinks = Array.from(document.querySelectorAll('.toc-list a[href^="#"]'));
    if (!tocLinks.length || typeof IntersectionObserver === 'undefined') return;

    const sections = tocLinks
      .map((link) => {
        const id = link.getAttribute('href').slice(1);
        const el = document.getElementById(id);
        return el ? { link, el } : null;
      })
      .filter(Boolean);

    if (!sections.length) return;

    const setActive = (activeLink) => {
      tocLinks.forEach((l) => l.classList.toggle('active', l === activeLink));
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          const match = sections.find((s) => s.el === visible[0].target);
          if (match) setActive(match.link);
        }
      },
      { rootMargin: '-80px 0px -60% 0px', threshold: 0.05 }
    );

    sections.forEach((s) => observer.observe(s.el));
    setActive(sections[0].link);
  }

  /* ========================================================================
     6. KaTeX Auto-Render Initialization
     ======================================================================== */
  function initKaTeX() {
    if (typeof window.renderMathInElement === 'function') {
      window.renderMathInElement(document.body, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '\\[', right: '\\]', display: true },
          { left: '$', right: '$', display: false },
          { left: '\\(', right: '\\)', display: false },
        ],
        throwOnError: false,
        strict: false,
      });
    }
  }

  /* ========================================================================
     7. Interactive Glossary Tooltips (Hover + Tap + Viewport Clamping)
     ======================================================================== */
  function initGlossaryTooltips() {
    const terms = Array.from(document.querySelectorAll('.glossary-term[data-def]'));
    if (!terms.length) return;

    const popover = document.createElement('div');
    popover.className = 'glossary-popover';
    popover.setAttribute('role', 'tooltip');
    popover.innerHTML =
      '<div class="glossary-popover-title"><span data-gp-title></span><span class="glossary-popover-hint">Plain English</span></div><div data-gp-body></div>';
    document.body.appendChild(popover);

    const titleEl = popover.querySelector('[data-gp-title]');
    const bodyEl = popover.querySelector('[data-gp-body]');

    let activeTerm = null;
    let hideTimer = null;

    function positionPopover(target) {
      const rect = target.getBoundingClientRect();
      const pad = 12;
      const gap = 8;

      // Temporarily ensure measurable dimensions
      popover.style.left = '0px';
      popover.style.top = '0px';
      const popW = Math.min(330, window.innerWidth - pad * 2);
      popover.style.maxWidth = `${popW}px`;
      const pRect = popover.getBoundingClientRect();

      let left = rect.left + rect.width / 2 - pRect.width / 2;
      left = Math.max(pad, Math.min(window.innerWidth - pRect.width - pad, left));

      // Prefer above; flip below if near top navbar
      let top = rect.top - pRect.height - gap;
      if (top < 74) {
        top = rect.bottom + gap;
      }
      if (top + pRect.height > window.innerHeight - pad) {
        top = Math.max(pad, window.innerHeight - pRect.height - pad);
      }

      popover.style.left = `${Math.round(left)}px`;
      popover.style.top = `${Math.round(top)}px`;
    }

    function show(term) {
      if (hideTimer) {
        window.clearTimeout(hideTimer);
        hideTimer = null;
      }
      if (activeTerm && activeTerm !== term) {
        activeTerm.classList.remove('is-active');
      }
      activeTerm = term;
      term.classList.add('is-active');
      titleEl.textContent = term.getAttribute('data-title') || term.textContent.trim();
      bodyEl.textContent = term.getAttribute('data-def') || '';
      popover.classList.add('is-visible');
      positionPopover(term);
    }

    function hide(immediate) {
      if (hideTimer) window.clearTimeout(hideTimer);
      const doHide = () => {
        if (activeTerm) {
          activeTerm.classList.remove('is-active');
          activeTerm = null;
        }
        popover.classList.remove('is-visible');
      };
      if (immediate) {
        doHide();
      } else {
        hideTimer = window.setTimeout(doHide, 140);
      }
    }

    terms.forEach((term) => {
      if (!term.hasAttribute('tabindex')) term.setAttribute('tabindex', '0');

      term.addEventListener('mouseenter', () => show(term));
      term.addEventListener('mouseleave', () => hide(false));
      term.addEventListener('focus', () => show(term));
      term.addEventListener('blur', () => hide(false));

      term.addEventListener('click', (evt) => {
        evt.stopPropagation();
        if (activeTerm === term && popover.classList.contains('is-visible')) {
          hide(true);
        } else {
          show(term);
        }
      });
    });

    popover.addEventListener('mouseenter', () => {
      if (hideTimer) {
        window.clearTimeout(hideTimer);
        hideTimer = null;
      }
    });
    popover.addEventListener('mouseleave', () => hide(false));

    document.addEventListener('click', (evt) => {
      if (activeTerm && !popover.contains(evt.target) && !activeTerm.contains(evt.target)) {
        hide(true);
      }
    });

    document.addEventListener('keydown', (evt) => {
      if (evt.key === 'Escape') hide(true);
    });

    window.addEventListener('scroll', () => {
      if (activeTerm && popover.classList.contains('is-visible')) {
        positionPopover(activeTerm);
      }
    }, { passive: true });

    window.addEventListener('resize', () => {
      if (activeTerm && popover.classList.contains('is-visible')) {
        positionPopover(activeTerm);
      }
    }, { passive: true });
  }

  /* ========================================================================
     Bootstrap
     ======================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    initStudyTimer();
    initReadingProgress();
    initCopyCodeButtons();
    initProofDrawers();
    initTocScrollSpy();
    initKaTeX();
    initGlossaryTooltips();
  });
})();
