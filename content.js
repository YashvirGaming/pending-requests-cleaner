(async () => {
  'use strict';

  if (window.top !== window.self) return;

  const existing = document.getElementById('fbsc-panel');
  if (existing) {
    existing.style.display = existing.style.display === 'none' ? '' : 'none';
    return;
  }

  const DEFAULTS = {
    minDelay: 5,
    maxDelay: 11,
    batchSize: 20,
    batchPauseMin: 60,
    batchPauseMax: 150,
    maxTotal: 0,
    maxFails: 5
  };

  const CANCEL_LABELS = ['cancel request', 'annuler la demande', 'annuler l’invitation', 'cancelar solicitud', 'anular pedido'];
  const OPEN_LABELS = ['view sent requests', 'voir les demandes envoyées', 'ver solicitudes enviadas'];
  const DIALOG_TITLES = ['sent requests', 'demandes envoyées', 'solicitudes enviadas'];
  const BLOCK_PHRASES = [
    'temporarily blocked', 'we limit how often', 'try again later', 'action blocked',
    'temporairement bloqué', 'réessayez plus tard', 'temporalmente bloqueado'
  ];

  const loadCfg = () => new Promise(resolve => {
    try {
      chrome.storage.local.get('cfg', r => resolve((r && r.cfg) || {}));
    } catch (e) {
      resolve({});
    }
  });

  const saveCfg = value => {
    try {
      chrome.storage.local.set({ cfg: value });
    } catch (e) {}
  };

  const cfg = Object.assign({}, DEFAULTS, await loadCfg());
  const state = { running: false, stop: false, cancelled: 0, failed: 0, startedAt: 0 };

  const rand = (a, b) => a + Math.random() * (b - a);
  const norm = s => (s || '').replace(/\s+/g, ' ').trim().toLowerCase();

  const css = `
    #fbsc-panel{position:fixed;top:70px;left:16px;width:300px;z-index:2147483647;background:linear-gradient(160deg,#8b1116 0%,#5a0a0e 55%,#2e0508 100%);color:#fff1f1;font:13px/1.4 Segoe UI,system-ui,sans-serif;border:1px solid #ef4444;border-radius:12px;box-shadow:0 10px 30px rgba(120,0,0,.6);user-select:none}
    #fbsc-panel *{box-sizing:border-box}
    #fbsc-head{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;cursor:move;background:linear-gradient(90deg,#dc2626,#991b1b);border-radius:11px 11px 0 0;font-weight:700;color:#fff;letter-spacing:.02em}
    #fbsc-head button{background:none;border:0;color:#ffe4e4;font-size:16px;cursor:pointer;padding:0 4px}
    #fbsc-body{padding:12px}
    #fbsc-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px}
    .fbsc-stat{background:rgba(0,0,0,.28);border:1px solid rgba(248,113,113,.35);border-radius:8px;padding:6px;text-align:center}
    .fbsc-stat b{display:block;font-size:17px;color:#fff}
    .fbsc-stat span{font-size:10px;color:#fecaca;text-transform:uppercase;letter-spacing:.04em}
    #fbsc-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 8px;margin-bottom:10px}
    #fbsc-grid label{display:flex;flex-direction:column;font-size:10px;color:#fecaca;text-transform:uppercase;letter-spacing:.04em}
    #fbsc-grid input{margin-top:2px;background:rgba(0,0,0,.35);border:1px solid rgba(248,113,113,.5);color:#fff;border-radius:6px;padding:4px 6px;font-size:13px;width:100%}
    #fbsc-grid input:focus{outline:none;border-color:#fca5a5;box-shadow:0 0 0 2px rgba(252,165,165,.25)}
    #fbsc-btns{display:flex;gap:8px;margin-bottom:8px}
    #fbsc-btns button{flex:1;border:0;border-radius:8px;padding:8px;font-weight:700;font-size:13px;cursor:pointer}
    #fbsc-open{background:#fff1f1;color:#991b1b}
    #fbsc-open:hover{background:#fff}
    #fbsc-start{background:#16a34a;color:#fff}
    #fbsc-start:hover{background:#22c55e}
    #fbsc-start:disabled{background:#14532d;color:#86a894;cursor:not-allowed}
    #fbsc-stop{background:#0b0b0b;color:#fff;border:1px solid #ef4444 !important}
    #fbsc-stop:hover{background:#1c1c1c}
    #fbsc-stop:disabled{background:#2a1214;color:#7a5558;cursor:not-allowed}
    #fbsc-status{font-size:12px;color:#fca5a5;margin-bottom:6px;min-height:17px}
    #fbsc-log{height:110px;overflow:auto;background:rgba(0,0,0,.45);border:1px solid rgba(248,113,113,.25);border-radius:8px;padding:6px 8px;font:11px/1.45 Consolas,monospace;color:#f5c2c2;user-select:text}
    #fbsc-credits{width:100%;margin-top:8px;background:transparent;border:1px solid #f87171;color:#fecaca;border-radius:8px;padding:6px;font-weight:600;font-size:12px;cursor:pointer}
    #fbsc-credits:hover{background:rgba(248,113,113,.18);color:#fff}
    #fbsc-panel.fbsc-min #fbsc-body{display:none}
  `;

  const styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  const panel = document.createElement('div');
  panel.id = 'fbsc-panel';
  const h = (tag, attrs, kids) => {
    const n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(k => {
      if (k === 'text') n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(c => n.appendChild(c));
    return n;
  };
  const stat = (id, label, init) => h('div', { class: 'fbsc-stat' }, [h('b', { id: 'fbsc-' + id, text: init }), h('span', { text: label })]);
  const field = (id, label, extra) => h('label', { text: label }, [h('input', Object.assign({ id: 'fbsc-' + id, type: 'number' }, extra || {}))]);

  panel.appendChild(h('div', { id: 'fbsc-head' }, [
    h('span', { text: 'Pending Requests Cleaner' }),
    h('button', { id: 'fbsc-min', title: 'Minimize', text: '–' })
  ]));
  panel.appendChild(h('div', { id: 'fbsc-body' }, [
    h('div', { id: 'fbsc-stats' }, [stat('n-ok', 'Cancelled', '0'), stat('n-fail', 'Failed', '0'), stat('n-time', 'Elapsed', '0:00')]),
    h('div', { id: 'fbsc-grid' }, [
      field('minDelay', 'Min delay (s)', { min: '1', step: '0.5' }),
      field('maxDelay', 'Max delay (s)', { min: '1', step: '0.5' }),
      field('batchSize', 'Batch size', { min: '1' }),
      field('maxTotal', 'Stop after (0 = all)', { min: '0' }),
      field('batchPauseMin', 'Batch pause min (s)', { min: '5' }),
      field('batchPauseMax', 'Batch pause max (s)', { min: '5' })
    ]),
    h('div', { id: 'fbsc-btns' }, [
      h('button', { id: 'fbsc-open', text: 'Open list' }),
      h('button', { id: 'fbsc-start', text: 'Start' }),
      h('button', { id: 'fbsc-stop', text: 'Stop', disabled: '' })
    ]),
    h('div', { id: 'fbsc-status', text: 'Press Open list, then Start.' }),
    h('div', { id: 'fbsc-log' }),
    h('button', { id: 'fbsc-credits', text: 'Credits' })
  ]));
  document.body.appendChild(panel);

  const $ = id => panel.querySelector('#fbsc-' + id);
  const logEl = $('log');

  const log = msg => {
    const t = new Date().toLocaleTimeString();
    const line = document.createElement('div');
    line.textContent = `[${t}] ${msg}`;
    logEl.appendChild(line);
    while (logEl.childNodes.length > 200) logEl.removeChild(logEl.firstChild);
    logEl.scrollTop = logEl.scrollHeight;
  };

  const setStatus = msg => { $('status').textContent = msg; };

  const fmtTime = ms => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };

  const refreshStats = () => {
    $('n-ok').textContent = state.cancelled;
    $('n-fail').textContent = state.failed;
    $('n-time').textContent = state.startedAt ? fmtTime(Date.now() - state.startedAt) : '0:00';
  };

  const numericKeys = ['minDelay', 'maxDelay', 'batchSize', 'maxTotal', 'batchPauseMin', 'batchPauseMax'];

  numericKeys.forEach(k => { $(k).value = cfg[k]; });

  const readCfg = () => {
    numericKeys.forEach(k => {
      const v = parseFloat($(k).value);
      if (!isNaN(v) && v >= 0) cfg[k] = v;
    });
    if (cfg.maxDelay < cfg.minDelay) cfg.maxDelay = cfg.minDelay;
    if (cfg.batchPauseMax < cfg.batchPauseMin) cfg.batchPauseMax = cfg.batchPauseMin;
    if (cfg.batchSize < 1) cfg.batchSize = 1;
    numericKeys.forEach(k => { $(k).value = cfg[k]; });
    saveCfg(cfg);
  };

  $('min').addEventListener('click', () => {
    panel.classList.toggle('fbsc-min');
    $('min').textContent = panel.classList.contains('fbsc-min') ? '+' : '–';
  });

  (() => {
    const head = $('head');
    let drag = null;
    head.addEventListener('mousedown', e => {
      if (e.target.tagName === 'BUTTON') return;
      const r = panel.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      e.preventDefault();
    });
    document.addEventListener('mousemove', e => {
      if (!drag) return;
      panel.style.left = Math.max(0, e.clientX - drag.dx) + 'px';
      panel.style.top = Math.max(0, e.clientY - drag.dy) + 'px';
    });
    document.addEventListener('mouseup', () => { drag = null; });
  })();

  const sleep = async (ms, label) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (state.stop) return false;
      if (label) setStatus(`${label} ${Math.ceil((end - Date.now()) / 1000)}s`);
      refreshStats();
      await new Promise(r => setTimeout(r, Math.min(250, Math.max(0, end - Date.now()))));
    }
    return !state.stop;
  };

  const isVisible = el => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);

  const getDialog = () => {
    const dialogs = [...document.querySelectorAll('[role="dialog"]')];
    return dialogs.find(d => {
      const t = norm(d.textContent);
      return DIALOG_TITLES.some(x => t.includes(x));
    }) || null;
  };

  const labelOf = el => norm(el.getAttribute('aria-label') || el.textContent);

  const describeButtons = dialog => [...dialog.querySelectorAll('[role="button"], button, [tabindex]')]
    .slice(0, 6)
    .map(el => '"' + (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40) + '"')
    .join(', ') || 'none';

  const nextButton = dialog => {
    const all = [...dialog.querySelectorAll('*')].filter(el =>
      (CANCEL_LABELS.includes(norm(el.textContent)) || CANCEL_LABELS.includes(norm(el.getAttribute('aria-label')))) &&
      !el.hasAttribute('data-fbsc') &&
      isVisible(el)
    );
    const inner = all.filter(el => !all.some(o => o !== el && el.contains(o)));
    return inner.find(el => {
      const b = el.closest('[role="button"], button');
      return !b || b.getAttribute('aria-disabled') !== 'true';
    }) || null;
  };

  const findScroller = dialog => {
    let best = null;
    dialog.querySelectorAll('*').forEach(el => {
      if (el.scrollHeight > el.clientHeight + 20) {
        const oy = getComputedStyle(el).overflowY;
        if (/(auto|scroll)/.test(oy) && (!best || el.scrollHeight > best.scrollHeight)) best = el;
      }
    });
    return best;
  };

  const isBlocked = () => {
    const sent = getDialog();
    const nodes = [...document.querySelectorAll('[role="dialog"], [role="alert"], [role="alertdialog"]')]
      .filter(n => n !== sent && !(sent && sent.contains(n)) && !n.contains(panel) && n !== panel);
    return nodes.some(n => {
      const t = norm(n.textContent);
      return BLOCK_PHRASES.some(p => t.includes(p));
    });
  };

  const realClick = el => {
    const opts = { bubbles: true, cancelable: true };
    ['pointerdown', 'mousedown', 'pointerup', 'mouseup'].forEach(type => {
      try {
        const Ctor = type.startsWith('pointer') && typeof PointerEvent === 'function' ? PointerEvent : MouseEvent;
        el.dispatchEvent(new Ctor(type, opts));
      } catch (e) {}
    });
    el.click();
  };

  const waitForChange = async (btn, original) => {
    const end = Date.now() + 7000;
    while (Date.now() < end) {
      if (state.stop) return true;
      if (!btn.isConnected || labelOf(btn) !== original || !isVisible(btn)) return true;
      await new Promise(r => setTimeout(r, 200));
    }
    return false;
  };

  const openSent = async () => {
    if (getDialog()) return true;
    const link = [...document.querySelectorAll('a, [role="button"], [role="link"]')]
      .find(e => OPEN_LABELS.includes(norm(e.textContent)) && isVisible(e));
    if (!link) return false;
    link.click();
    const end = Date.now() + 8000;
    while (Date.now() < end) {
      if (getDialog()) return true;
      await new Promise(r => setTimeout(r, 250));
    }
    return false;
  };

  const finish = reason => {
    state.running = false;
    state.stop = false;
    $('start').disabled = false;
    $('stop').disabled = true;
    setStatus(reason);
    log(reason);
    refreshStats();
  };

  const runInner = async () => {
    readCfg();
    state.running = true;
    state.stop = false;
    state.cancelled = 0;
    state.failed = 0;
    state.startedAt = Date.now();
    $('start').disabled = true;
    $('stop').disabled = false;
    log(`Started. Delay ${cfg.minDelay}-${cfg.maxDelay}s, batch ${cfg.batchSize}, pause ${cfg.batchPauseMin}-${cfg.batchPauseMax}s`);

    let sinceBatch = 0;
    let idleScrolls = 0;
    let consecutiveFails = 0;
    let noBtnRounds = 0;

    while (!state.stop) {
      if (isBlocked()) return finish('Facebook warning detected. Stopped to protect your account. Wait a few hours before retrying.');

      let dialog = getDialog();
      if (!dialog) {
        setStatus('Opening sent requests...');
        if (!(await openSent())) return finish('Could not open Sent requests. Click "View sent requests" and press Start again.');
        if (!(await sleep(2500))) break;
        dialog = getDialog();
        if (!dialog) continue;
      }

      if (cfg.maxTotal > 0 && state.cancelled >= cfg.maxTotal) return finish(`Reached limit of ${cfg.maxTotal}. Done.`);

      const btn = nextButton(dialog);

      if (!btn) {
        noBtnRounds++;
        if (noBtnRounds === 1) log('No Cancel button matched yet. Sample: ' + describeButtons(dialog));
        if (noBtnRounds >= 8) return finish(state.cancelled ? `No more requests found. Cancelled ${state.cancelled}.` : 'No Cancel request buttons detected. Facebook may have changed its layout.');
        const sc = findScroller(dialog);
        if (!sc || idleScrolls >= 6) return finish(`No more requests found. Cancelled ${state.cancelled}.`);
        const before = sc.scrollHeight;
        sc.scrollTop = sc.scrollHeight;
        setStatus('Loading more requests...');
        if (!(await sleep(rand(1800, 3200)))) break;
        idleScrolls = sc.scrollHeight > before ? 0 : idleScrolls + 1;
        continue;
      }

      idleScrolls = 0;
      noBtnRounds = 0;
      btn.scrollIntoView({ block: 'center' });
      if (!(await sleep(rand(250, 700)))) break;

      const original = labelOf(btn);
      btn.setAttribute('data-fbsc', '1');
      realClick(btn);

      const changed = await waitForChange(btn, original);
      if (state.stop) break;

      if (changed) {
        state.cancelled++;
        sinceBatch++;
        consecutiveFails = 0;
        log(`Cancelled #${state.cancelled}`);
      } else {
        state.failed++;
        consecutiveFails++;
        log(`No response from click (${consecutiveFails}/${cfg.maxFails})`);
        if (consecutiveFails >= cfg.maxFails) return finish('Too many consecutive failures. Facebook may be limiting you. Stopped.');
      }
      refreshStats();

      if (sinceBatch >= cfg.batchSize) {
        sinceBatch = 0;
        const pause = rand(cfg.batchPauseMin, cfg.batchPauseMax) * 1000;
        log(`Batch done. Pausing ${Math.round(pause / 1000)}s`);
        if (!(await sleep(pause, 'Batch pause'))) break;
      } else {
        let delay = rand(cfg.minDelay, cfg.maxDelay) * 1000;
        if (Math.random() < 0.12) delay += rand(3000, 9000);
        if (!(await sleep(delay, 'Next in'))) break;
      }
    }

    finish(`Stopped. Cancelled ${state.cancelled}.`);
  };

  const run = () => runInner().catch(e => finish('Error: ' + (e && e.message ? e.message : e)));

  $('start').addEventListener('click', () => {
    if (state.running) return;
    if (!window.confirm('Cancel your pending Facebook friend requests using the settings shown? This cannot be undone. You can press Stop at any time.')) return;
    run();
  });
  $('open').addEventListener('click', async () => {
    setStatus('Opening sent requests...');
    const ok = await openSent();
    setStatus(ok ? 'Sent requests open. Press Start.' : 'Link not found. Go to facebook.com/friends/requests first.');
  });
  $('stop').addEventListener('click', () => {
    if (state.running) {
      state.stop = true;
      setStatus('Stopping...');
    }
  });

  $('credits').addEventListener('click', () => {
    try {
      chrome.runtime.sendMessage({ type: 'open-credits' });
    } catch (e) {}
  });

  setInterval(() => { if (state.running) refreshStats(); }, 1000);
  log('Loaded v1.3.4');
})();