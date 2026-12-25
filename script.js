(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- tagline: type a word, then swap it for its picture, one after another ---- */
  const swaps = [...document.querySelectorAll('.swap')];
  if (swaps.length) {
    if (reduce || !document.body.classList.contains('js-swap')) swaps.forEach(s => s.classList.add('done'));
    else {
      const wait = (ms) => new Promise(r => setTimeout(r, ms));
      let busy = false, again = false, visible = false;
      const run = async () => {
        if (busy) { again = true; return; } busy = true; again = false;
        swaps.forEach(s => s.classList.remove('done'));
        await wait(900);
        for (const s of swaps) {
          const w = s.querySelector('.sw-word'); const word = w.textContent;
          w.classList.add('typing');
          await wait(700);
          for (let i = word.length - 1; i >= 0; i--) { w.textContent = word.slice(0, i); await wait(70); }
          w.classList.remove('typing'); w.textContent = word;
          s.classList.add('done');
          await wait(550);
        }
        busy = false;
        if (again && visible) run();
      };
      /* plays each time the line comes into view */
      const line = swaps[0].closest('p') || swaps[0];
      if ('IntersectionObserver' in window) {
        /* plays once per page load, when the line is first on screen */
        new IntersectionObserver((es, io) => es.forEach(e => {
          if (e.isIntersecting) { io.disconnect(); run(); }
        }), { threshold: 0.9 }).observe(line);
      } else run();
    }
  }

  /* ---- cover: the character's feet line up with the last line of the intro ---- */
  const fig = document.querySelector('.hero.has-intro .hero-figure');
  const lastLine = document.querySelector('.hero.has-intro .intro p:last-of-type');
  if (fig && lastLine) {
    const FEET = 821 / 875; /* where the shoes end inside each pose image */
    const place = () => {
      const hero = fig.offsetParent || fig.parentElement;
      if (innerWidth <= 1320) { fig.style.top = ''; hero.style.minHeight = ''; return; }
      const hb = hero.getBoundingClientRect(); const lb = lastLine.getBoundingClientRect();
      hero.style.minHeight = Math.round(lb.bottom - hb.top + 40) + 'px'; /* no empty band under the cover */
      const figH = fig.getBoundingClientRect().height;
      fig.style.top = Math.round(lb.bottom - hb.top - figH * FEET) + 'px';
    };
    place(); addEventListener('resize', place);
    if (document.fonts) document.fonts.ready.then(place);
    addEventListener('load', place);
  }

  /* ---- sticky header: nav stays where it is; the white bar and wave fade in once the page moves ---- */
  const head = document.querySelector('.site-head');
  if (head) {
    const onScroll = () => head.classList.toggle('stuck', window.scrollY > 8);
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  /* ---- work: cards scroll normally; the right rail follows the card in view ---- */
  const rail = document.querySelector('.work-toc');
  if (rail) {
    const work = document.getElementById('work');
    const cards = [...document.querySelectorAll('.work-list .card')];
    const dashes = [...rail.querySelectorAll('a')];
    const update = () => {
      const mid = innerHeight / 2;
      const w = work.getBoundingClientRect();
      rail.classList.toggle('show', w.top < mid && w.bottom > mid);
      let best = 0, bd = Infinity;
      cards.forEach((c, i) => { const r = c.getBoundingClientRect(); const d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = i; } });
      dashes.forEach((d, k) => d.classList.toggle('on', k === best));
    };
    let ticking = false;
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; update(); }); } }, { passive: true });
    addEventListener('resize', update); update();
    dashes.forEach((d, i) => d.addEventListener('click', (e) => {
      e.preventDefault();
      const c = cards[i]; if (!c) return;
      const top = c.getBoundingClientRect().top + scrollY - Math.max(96, (innerHeight - c.offsetHeight) / 2);
      scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    }));
  }

  /* ---- motion only plays while it's on screen (and never with reduced motion) ---- */
  const movers = [...document.querySelectorAll('.hero-figure, .ripple, .tile.decks, .tile.landing, .tile.illos, .marquee')];
  const setStill = (el, still) => {
    el.classList.toggle('still', still);
    el.querySelectorAll('svg').forEach(s => { if (s.pauseAnimations) still ? s.pauseAnimations() : s.unpauseAnimations(); });
  };
  movers.forEach(el => setStill(el, true));
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => setStill(e.target, !e.isIntersecting)), { rootMargin: '0px 0px -10% 0px' });
    movers.forEach(el => io.observe(el));
  }

  /* ---- visual play: open a tile full screen ---- */
  const tiles = document.querySelectorAll('.tile[data-lb]');
  if (tiles.length && window.HTMLDialogElement) {
    const dlg = document.createElement('dialog'); dlg.className = 'lbx';
    dlg.innerHTML = '<div class="lbx-in"><div class="lbx-top"><p></p><button class="lbx-x" type="button" aria-label="Close">×</button></div><div class="lbx-body"></div></div>';
    document.body.append(dlg);
    const body = dlg.querySelector('.lbx-body'), title = dlg.querySelector('.lbx-top p');
    let opener = null;
    const open = (t) => {
      opener = t; title.textContent = t.dataset.lb; body.innerHTML = '';
      if (t.dataset.lbSet === 'deck') {
        const g = document.createElement('div'); g.className = 'lbx-grid';
        for (let i = 1; i <= 7; i++) { const im = new Image(); im.src = `assets/deck-${i}.webp`; im.alt = `Deck slide ${i}`; g.append(im); }
        body.append(g);
      } else {
        const src = t.querySelector('img'); const im = new Image(); im.src = src.currentSrc || src.src; im.alt = src.alt; body.append(im);
      }
      dlg.showModal();
    };
    tiles.forEach(t => {
      t.addEventListener('click', () => open(t));
      t.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(t); } });
    });
    dlg.querySelector('.lbx-x').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => opener && opener.focus({ preventScroll: true }));
  }

  /* ---- landing pages: fit the 624×320 scene like object-fit: cover, then scroll each page slowly ---- */
  const land = document.querySelector('.tile.land');
  if (land) {
    const stage = land.querySelector('.land-stage');
    const fit = () => { const r = land.getBoundingClientRect(); if (r.width > 0 && r.height > 0) stage.style.setProperty('--k', Math.max(r.width / 624, r.height / 320)); };
    fit(); if ('ResizeObserver' in window) new ResizeObserver(fit).observe(land); else addEventListener('resize', fit);
    if (!reduce) {
      const pages = [...land.querySelectorAll('.lp')].map(el => ({ img: el.querySelector('img'), lo: +el.dataset.min, hi: +el.dataset.max, y: 0, dir: -1, wait: 0 }));
      let speed = 0, target = 18, last = performance.now();
      land.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') target = 70; });
      land.addEventListener('pointerleave', () => { target = 18; });
      const step = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (!land.classList.contains('still')) {
          speed += (target - speed) * Math.min(1, dt * 4);
          pages.forEach(p => {
            if (p.wait > 0) { p.wait -= dt; return; }
            p.y += p.dir * speed * dt;
            if (p.y <= p.lo) { p.y = p.lo; p.dir = 1; p.wait = 1.2; }      // reached the footer: pause, then head back up
            if (p.y >= p.hi) { p.y = p.hi; p.dir = -1; p.wait = 1.2; }
            p.img.style.transform = `translateY(${p.y.toFixed(1)}px)`;
          });
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }

  /* ---- decks: whichever slide passes the middle grows ~3% with a deeper shadow ---- */
  const deckTile = document.querySelector('.tile.decks');
  if (deckTile && !reduce) {
    const slides = [...deckTile.querySelectorAll('.deck-set img')];
    // hover: the track pauses and the middle slide eases up to ~12% bigger
    let hov = 0, hovTo = 0;
    deckTile.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hovTo = 1; });
    deckTile.addEventListener('pointerleave', () => { hovTo = 0; });
    const tick = () => {
      hov += (hovTo - hov) * 0.12;
      if (!deckTile.classList.contains('still')) {
        const r = deckTile.getBoundingClientRect(), mid = r.left + r.width / 2;
        slides.forEach(s => {
          const b = s.getBoundingClientRect(); const d = Math.abs(b.left + b.width / 2 - mid);
          const k = Math.max(0, 1 - d / (b.width * 0.9)); const e = k * k * (3 - 2 * k);
          s.style.transform = `scale(${1 + (0.03 + 0.09 * hov) * e})`;
          s.style.zIndex = e > 0.5 ? 2 : 1; s.style.position = 'relative';
          s.style.boxShadow = `0 ${4.5 + 2.5 * e}cqh ${9 + 5 * e}cqh rgba(31,64,102,${0.22 + (0.12 + 0.08 * hov) * e})`;
        });
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---- in-page jumps (e.g. "Jump to the final screens"): land exactly, even while images are still loading ---- */
  document.querySelectorAll('a[href^="#c"]').forEach(a => a.addEventListener('click', (e) => {
    const t = document.getElementById(a.getAttribute('href').slice(1)); if (!t) return;
    e.preventDefault();
    const off = () => (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + 104;   // leave the wave divider above the chapter in view
    const go = (behavior) => scrollTo({ top: t.getBoundingClientRect().top + scrollY - off(), behavior });
    // load every image above the target first, so nothing shifts the page mid-scroll
    const imgs = [...document.querySelectorAll('img[loading="lazy"]')].filter(i => i.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING);
    imgs.forEach(i => { i.loading = 'eager'; });
    go(reduce ? 'instant' : 'smooth');
    let n = 0; const fix = () => { if (Math.abs(t.getBoundingClientRect().top - off()) > 4) go('instant'); if (++n < 6) setTimeout(fix, 400); };
    setTimeout(fix, 700);
    document.querySelectorAll('.toc a').forEach(l => l.classList.toggle('on', l.getAttribute('href') === a.getAttribute('href')));
    history.replaceState(null, '', a.getAttribute('href'));
  }));

  /* ---- going Back returns you to where you were; a reload starts at the top ---- */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const KEY = 'scroll:' + location.pathname;
  const save = () => { try { sessionStorage.setItem(KEY, String(scrollY)); } catch (e) {} };
  addEventListener('pagehide', save);
  document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href]'); if (a && !a.getAttribute('href').startsWith('#')) save(); }, true);
  const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  const restore = () => {
    let y = null; try { y = sessionStorage.getItem(KEY); } catch (e) {}
    if (y === null) return;
    const target = +y; let n = 0;
    const step = () => { scrollTo({ top: target, behavior: 'instant' }); if (Math.abs(scrollY - target) > 2 && ++n < 20) setTimeout(step, 100); };
    step();
  };
  if (nav && nav.type === 'back_forward' && !location.hash) restore();
  /* a reload always starts at the top of the page */
  if (nav && nav.type === 'reload') {
    try { sessionStorage.removeItem(KEY); } catch (e) {}
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    scrollTo({ top: 0, behavior: 'instant' });
    addEventListener('load', () => scrollTo({ top: 0, behavior: 'instant' }));
  }
  addEventListener('pageshow', (e) => { if (e.persisted && !location.hash) restore(); });

  /* ---- resume: print to PDF (A4 print styles in styles.css) ---- */
  document.querySelectorAll('[data-print]').forEach(b => b.addEventListener('click', () => window.print()));

  /* ---- copy email ---- */
  document.querySelectorAll('[data-copy]').forEach((b) => {
    b.addEventListener('click', () => {
      const v = b.getAttribute('data-copy');
      const done = () => { const t = b.textContent; b.textContent = 'Copied'; setTimeout(() => (b.textContent = t), 1400); };
      if (navigator.clipboard) navigator.clipboard.writeText(v).then(done).catch(() => sel(v));
      else sel(v);
    });
  });
  function sel(v) { const r = document.createRange(); const el = [...document.querySelectorAll('a')].find(a => a.textContent.trim() === v); if (el) { r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } }

  /* ---- table of contents dashes ---- */
  document.querySelectorAll('.toc').forEach(toc => {
    const links = [...toc.querySelectorAll('a')];
    const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((es) => {
      es.forEach(e => { if (e.isIntersecting) { links.forEach(l => l.classList.remove('on')); map.get(e.target.id)?.classList.add('on'); } });
    }, { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  });

  /* ---- accordions: rows glide open and shut; opening one closes the others ---- */
  document.querySelectorAll('.acc').forEach(acc => {
    const rows = [...acc.querySelectorAll('details')];
    const dur = reduce ? 0 : 400;
    const close = (d) => {
      const w = d.querySelector('.acc-wrap');
      d.classList.remove('is-open');
      if (!w || !dur) { d.open = false; return; }
      w.style.height = w.offsetHeight + 'px'; void w.offsetHeight;
      w.style.height = '0px';
      clearTimeout(d._t); d._t = setTimeout(() => { if (!d.classList.contains('is-open')) d.open = false; w.style.height = ''; }, dur);
    };
    const open = (d) => {
      const w = d.querySelector('.acc-wrap');
      clearTimeout(d._t); d.open = true; d.classList.add('is-open');
      if (!w || !dur) return;
      w.style.height = '0px'; void w.offsetHeight;
      w.style.height = w.scrollHeight + 'px';
      d._t = setTimeout(() => { w.style.height = ''; }, dur);
    };
    rows.forEach(d => d.querySelector('summary').addEventListener('click', (e) => {
      e.preventDefault();
      if (d.classList.contains('is-open')) return close(d);
      rows.forEach(o => { if (o !== d && o.classList.contains('is-open')) close(o); });
      open(d);
    }));
  });

  /* ---- marquee: duplicate the strip so it loops ---- */
  document.querySelectorAll('.marquee-track').forEach(t => { t.append(...[...t.children].map(n => { const c = n.cloneNode(true); c.setAttribute('aria-hidden', 'true'); return c; })); });

  /* ---- wordle: guess 3 is yours ---- */
  const W = document.querySelector('.wordle');
  if (W) {
    const ANSWER = 'RAMEN';
    const board = W.querySelector('.w-board');
    const msg = W.querySelector('.w-msg');
    const keys = W.querySelectorAll('.w-key');
    const rank = { x: 1, y: 2, g: 3 };
    const keyState = {};
    let row = 0, cur = '', over = false;
    const score = (g) => {
      const res = Array(5).fill('x'); const pool = ANSWER.split('');
      for (let i = 0; i < 5; i++) if (g[i] === ANSWER[i]) { res[i] = 'g'; pool[i] = null; }
      for (let i = 0; i < 5; i++) if (res[i] !== 'g') { const k = pool.indexOf(g[i]); if (k > -1) { res[i] = 'y'; pool[k] = null; } }
      return res;
    };
    const paintKeys = () => keys.forEach(k => { const s = keyState[k.dataset.k]; k.classList.remove('g', 'y', 'x'); if (s) k.classList.add(s); });
    const rowEl = (r) => board.children[r];
    const addRow = () => {};
    const draw = () => { [...rowEl(row).children].forEach((t, i) => { t.textContent = cur[i] || ''; t.classList.toggle('filled', !!cur[i]); t.classList.toggle('cur', i === cur.length && !over); }); W.dispatchEvent(new CustomEvent('wtype', { detail: { row, cur } })); };
    const say = (a, b) => { msg.innerHTML = a ? `<span>${a}</span>${b ? `<b>${b}</b>` : ''}` : ''; };
    const submit = () => {
      if (cur.length < 5) { const r = rowEl(row); r.classList.remove('shake'); void r.offsetWidth; r.classList.add('shake'); say('Five letters, please.'); return; }
      const s = score(cur); const tiles = [...rowEl(row).children];
      W.dispatchEvent(new CustomEvent('wscore', { detail: { row, word: cur, s } }));
      tiles.forEach((t, i) => setTimeout(() => { t.classList.remove('filled', 'cur'); t.classList.add(s[i], 'flip'); }, reduce ? 0 : i * 140));
      cur.split('').forEach((ch, i) => { const p = keyState[ch]; if (!p || rank[s[i]] > rank[p]) keyState[ch] = s[i]; });
      setTimeout(() => {
        paintKeys();
        if (cur === ANSWER) { over = true; say(`RAMEN, in ${row + 1}/6.`, row + 1 <= 3 ? 'You tied me. Ramen’s on me.' : 'Coffee’s still on me.'); return; }
        if (row === 5) { over = true; say('It was RAMEN.', 'My lunch, most days.'); return; }
        row++; cur = ''; addRow(); draw(); say('');
      }, reduce ? 0 : 760);
    };
    const press = (k) => {
      if (over) return;
      if (k === 'ENTER') return submit();
      if (k === 'BACK') { cur = cur.slice(0, -1); return draw(); }
      if (/^[A-Z]$/.test(k) && cur.length < 5) { cur += k; draw(); }
    };
    keys.forEach(b => b.addEventListener('click', () => press(b.dataset.k)));
    let wVisible = false;
    new IntersectionObserver(es => es.forEach(e => (wVisible = e.isIntersecting)), { threshold: 0.3 }).observe(W);
    document.addEventListener('keydown', (e) => {
      if (!wVisible && !W.contains(document.activeElement)) return;
      if (e.target.closest && e.target.closest('input, textarea, [contenteditable]')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key === 'Enter' ? 'ENTER' : e.key === 'Backspace' ? 'BACK' : e.key.toUpperCase();
      if (k === 'ENTER' || k === 'BACK' || /^[A-Z]$/.test(k)) { e.preventDefault(); press(k); }
    });
    // tapping the board opens the phone's own keyboard via a hidden field
    const inp = W.querySelector('.w-input');
    if (inp) {
      board.addEventListener('click', () => { if (!over) inp.focus({ preventScroll: true }); });
      inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); press('ENTER'); } else if (e.key === 'Backspace') { e.preventDefault(); press('BACK'); } });
      inp.addEventListener('input', () => { for (const ch of inp.value.toUpperCase()) if (/[A-Z]/.test(ch)) press(ch); inp.value = ''; });
    }
    draw();
  }
})();

/* scroll windows (full-page previews): start just below the part already shown above */
document.querySelectorAll('.scrollwin').forEach(w => {
  const img = w.querySelector('img'); const f = +w.dataset.start || 0;
  const set = () => { w.scrollTop = img.offsetHeight * f; };
  if (img.complete && img.naturalWidth) set(); else img.addEventListener('load', set, { once: true });
});

/* full-bleed preview: as it comes into view it widens to the whole window and the page dims to its dark; reverses on the way out */
document.querySelectorAll('.bleed').forEach(el => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let on = false;
  const tick = () => {
    const r = el.getBoundingClientRect(), vh = innerHeight;
    const enter = (vh - r.top) / (vh * 0.7), leave = r.bottom / (vh * 0.7);
    const p = Math.max(0, Math.min(1, enter, leave));
    const e = p * p * (3 - 2 * p);
    el.style.setProperty('--p', e.toFixed(4));
    on = false;
  };
  addEventListener('scroll', () => { if (!on) { on = true; requestAnimationFrame(tick); } }, { passive: true });
  addEventListener('resize', tick); tick();
});

/* hero character: plays through her poses once, one a second (squash swap), settles on thumbs up, then reacts to the nav */
(() => {
  const fig = document.querySelector('.hero-figure');
  if (!fig || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const poses = [...fig.querySelectorAll('img:not(.ch-burst)')];
  if (poses.length < 3) return;
  fig.classList.add('cycle');
  const letter = p => (p.src.match(/character-([a-h])/) || [])[1];
  const idx = l => Math.max(0, poses.findIndex(p => letter(p) === l));
  let i = 0, t = null, back = null, settled = false;
  const show = n => { n = (n + poses.length) % poses.length; if (n === i && poses[i].classList.contains('on')) return; poses[i].classList.remove('on'); i = n; poses[i].classList.add('on'); };
  const home = idx('g');
  poses[home].classList.add('on'); i = home;
  let steps = 0;
  t = setInterval(() => { show(i + 1); if (++steps >= poses.length) { clearInterval(t); show(home); settled = true; } }, 1000);
  const map = ['h', 'f', 'e', 'd', 'h'];
  document.querySelectorAll('.nav-stickers > a').forEach((a, n) => {
    a.addEventListener('mouseenter', () => { clearInterval(t); settled = true; clearTimeout(back); show(idx(map[n] || 'g')); });
    a.addEventListener('mouseleave', () => { clearTimeout(back); back = setTimeout(() => show(home), 500); });
  });
  fig.addEventListener('click', () => { clearInterval(t); settled = true; clearTimeout(back); show(i + 1); });
})();

/* nav stickers: split into separate stickers so each can lift on hover */
(() => {
  const nav = document.querySelector('.nav-stickers'); if (!nav) return;
  const P = { me: [3.049, 9.375, 18.537], resume: [22.195, 9.896, 20.854], play: [44.39, 5.208, 30], work: [44.634, 46.354, 28.902], sayhi: [76.707, 4.167, 22.805] };
  const wrap = document.createElement('div'); wrap.className = 'nav-parts'; wrap.setAttribute('aria-hidden', 'true');
  let loaded = 0; const keys = ['me', 'resume', 'play', 'work', 'sayhi'];
  for (const k of ['me', 'resume', 'play', 'sayhi', 'work']) {
    const im = document.createElement('img'); im.alt = ''; im.dataset.k = k; im.decoding = 'async';
    im.style.cssText = `left:${P[k][0]}%;top:${P[k][1]}%;width:${P[k][2]}%`; if (k === 'resume' || k === 'work') im.classList.add('r');
    im.onload = () => { if (++loaded === 5) nav.classList.add('parts'); };
    im.src = 'assets/nav-' + k + '.webp?v=' + (k === 'sayhi' ? 'c24f4fc8' : '1'); wrap.append(im);
  }
  nav.append(wrap);
  nav.querySelectorAll(':scope > a').forEach((a, n) => {
    const part = wrap.querySelector(`[data-k="${keys[n]}"]`); if (!part) return;
    const up = () => part.classList.add('up'), down = () => part.classList.remove('up');
    a.addEventListener('mouseenter', up); a.addEventListener('mouseleave', down); a.addEventListener('focus', up); a.addEventListener('blur', down);
  });
})();

/* about timeline (laptop): the section pins while you scroll; each scroll draws the next stretch of line and brings in its meme */
(() => {
  const sec = document.getElementById('about'), tl = document.querySelector('.dktl');
  if (!sec || !tl || !tl.querySelector('.dk-ruler')) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const wide = matchMedia('(min-width: 1025px)');
  const items = [...tl.querySelectorAll(':scope > li.dk')];
  const gaps = [...tl.querySelectorAll('.dk-ruler .gap')];
  const parts = [...tl.querySelectorAll('.dk-ruler .seg, .dk-ruler .lab')];
  const lines = [...tl.querySelectorAll('.dk-ruler .ln')];
  const N = items.length, STEP = 0.5;
  let stage = -1, on = false;
  const bounds = () => gaps.map(g => { const r = g.getBoundingClientRect(); return r.left + r.width / 2; });
  const tag = () => { const b = bounds(); parts.forEach(p => { const r = p.getBoundingClientRect(), cx = r.left + r.width / 2; let ch = 0; while (ch < b.length && cx > b[ch]) ch++; p.dataset.ch = ch; }); };
  const set = s => {
    if (s === stage) return; stage = s;
    sec.style.setProperty('--stage', s);
    items.forEach((li, i) => li.classList.toggle('tl-on', i <= s));
    parts.forEach(p => p.classList.toggle('tl-on', +p.dataset.ch <= s));
    const b = bounds();
    lines.forEach(l => { const r = l.getBoundingClientRect(); const edge = s >= N - 1 ? r.right : b[s]; l.style.clipPath = `inset(-20px ${Math.max(0, r.right - edge)}px -20px 0)`; });
  };
  const size = () => {
    if (!wide.matches) { off(); return; }
    on = true; document.documentElement.classList.add('tl-scrolly');
    const inner = sec.querySelector('.wrap');
    sec.style.height = ''; const h = inner.offsetHeight;
    sec.style.setProperty('--pin-top', Math.max(72, (innerHeight - h) / 2) + 'px');
    sec.style.height = (h + N * STEP * innerHeight + 120) + "px";
    tag(); stage = -1; tick();
  };
  const off = () => { on = false; document.documentElement.classList.remove('tl-scrolly'); sec.style.height = ''; lines.forEach(l => l.style.clipPath = ''); items.forEach(li => li.classList.remove('tl-on')); parts.forEach(p => p.classList.remove('tl-on')); };
  const tick = () => {
    if (!on) return;
    const r = sec.getBoundingClientRect(), top = parseFloat(getComputedStyle(sec).getPropertyValue('--pin-top')) || 80;
    const travelled = top - r.top + 60;
    set(Math.max(0, Math.min(N - 1, Math.floor(travelled / (STEP * innerHeight)))));
  };
  let raf = 0;
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; tick(); }); }, { passive: true });
  addEventListener('resize', size); wide.addEventListener('change', size);
  if (document.fonts) document.fonts.ready.then(size);
  addEventListener('load', size); size();
})();

/* off the clock: each thing i love pops up big over the photos, then settles small in the left corner */
(() => {
  const sec = document.getElementById('off');
  const chips = sec ? [...sec.querySelectorAll('.love')] : [];
  if (!chips.length || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  document.body.classList.add('js-loves');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const play = async () => {
    const stage = (sec.querySelector('.marquee') || sec).getBoundingClientRect();
    const cx = stage.left + stage.width / 2, cy = stage.top + stage.height / 2;
    for (const c of chips) {
      const r = c.getBoundingClientRect();
      const dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
      c.style.transition = 'none';
      c.style.transform = `translate(${dx}px, ${dy + 16}px) scale(2.4)`;
      c.style.opacity = '0';
      c.offsetWidth;
      c.style.transition = 'opacity .3s ease, transform .4s cubic-bezier(.2,.8,.2,1)';
      c.style.opacity = '1';
      c.style.transform = `translate(${dx}px, ${dy}px) scale(2.6) rotate(${(Math.random() * 6 - 3).toFixed(1)}deg)`;
      await wait(900);
      c.style.transition = 'transform .8s cubic-bezier(.65,0,.25,1)';
      c.style.transform = 'none';
      await wait(350);
    }
  };
  new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { io.disconnect(); play(); } }), { threshold: .45 }).observe(sec);
})();

/* visual play: one big in colour, the rest small and grey; the next one swaps in every few seconds */
(() => {
  const vp = document.querySelector('.vplay'); if (!vp) return;
  const tiles = [...vp.querySelectorAll('.vt')]; let DUR = 4000;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = 0, timer = null, hold = false, picked = false; /* once someone picks a tile, it stays */
  const apply = n => {
    tiles.forEach(t => t.classList.toggle('big', +t.dataset.i === n));
    const big = tiles.find(t => +t.dataset.i === n);
    vp.prepend(big);
    tiles.filter(t => t !== big).sort((a, b) => ((+a.dataset.i - n + 4) % 4) - ((+b.dataset.i - n + 4) % 4)).forEach(t => vp.append(t));
    const r = big.querySelector('.prg'); if (r) { r.style.animation = 'none'; r.offsetWidth; r.style.animation = ''; }
  };
  const set = n => {
    cur = n; if (still) { apply(n); return; }
    const before = new Map(tiles.map(t => [t, t.getBoundingClientRect()]));
    apply(n);
    tiles.forEach(t => {
      const a = before.get(t), b = t.getBoundingClientRect(); if (!a.width || !b.width) return;
      if (Math.abs(a.left - b.left) + Math.abs(a.top - b.top) + Math.abs(a.width - b.width) < 1) return;
      const s = Math.max(a.width / b.width, a.height / b.height);
      const iw = (b.width - a.width / s) / 2, ih = (b.height - a.height / s) / 2;
      const dx = a.left - b.left - s * iw, dy = a.top - b.top - s * ih;
      t.style.zIndex = t.classList.contains('big') ? 3 : 2;
      t.animate([
        { transformOrigin: '0 0', transform: `translate3d(${dx}px,${dy}px,0) scale(${s})`, clipPath: `inset(${ih}px ${iw}px round ${6 / s}px)` },
        { transformOrigin: '0 0', transform: 'translate3d(0,0,0) scale(1)', clipPath: 'inset(0px 0px round 6px)' }
      ], { duration: 700, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = () => { t.style.zIndex = ''; };
    });
  };

  const run = () => { clearInterval(timer); if (still || picked) { vp.classList.remove('run'); return; } vp.classList.add('run'); timer = setInterval(() => { if (!hold) set((cur + 1) % tiles.length); }, DUR); };
  tiles.forEach(t => {
    t.addEventListener('click', () => { picked = true; clearInterval(timer); vp.classList.remove('run'); if (+t.dataset.i !== cur) set(+t.dataset.i); });
    t.addEventListener('mouseenter', () => { if (t.classList.contains('big')) { hold = true; vp.classList.add('paused'); } });
    t.addEventListener('mouseleave', () => { if (hold) { hold = false; vp.classList.remove('paused'); apply(cur); run(); } });
    // keyboard: each tile is a button; Enter/Space brings it forward, and focus pauses the rotation
    const cap = (t.querySelector('.vt-cap') || {}).textContent || 'project';
    t.tabIndex = 0; t.setAttribute('role', 'button'); t.setAttribute('aria-label', 'Show ' + cap.trim());
    t.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t.click(); t.focus(); } });
  });
  vp.addEventListener('focusin', () => { hold = true; vp.classList.add('paused'); });
  vp.addEventListener('focusout', e => { if (!vp.contains(e.relatedTarget)) { hold = false; vp.classList.remove('paused'); run(); } });
  cur = 3; apply(3); /* webinar decks first */
  if ('IntersectionObserver' in window) new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { io.disconnect(); run(); } }), { threshold: .35 }).observe(vp);
  else run();
})();

/* about timeline: draw the dashed wave through the stops; on phones tap a label to pop its meme */
(() => {
  const tl = document.querySelector('.dktl'); if (!tl) return;
  const svg = tl.querySelector('.dk-wave'), path = svg && svg.querySelector('path'), stops = [...tl.querySelectorAll('.dk')];
  const draw = () => {
    if (!svg || innerWidth <= 720) return;
    const r = tl.getBoundingClientRect(), H = r.height, base = H * .74;
    const left = -r.left, W = document.documentElement.clientWidth;
    svg.style.left = left + 'px'; svg.style.width = W + 'px'; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const pts = stops.map(li => { const ring = li.querySelector('.dk-ring').getBoundingClientRect(); return [ring.left + ring.width / 2, ring.top + ring.height / 2 - r.top]; });
    const first = [0, base - 18], last = [W, pts[pts.length - 1][1] - 30];
    const all = [first, ...pts, last];
    let d = `M${all[0][0]},${all[0][1]}`;
    for (let i = 0; i < all.length - 1; i++) {
      const p0 = all[Math.max(0, i - 1)], p1 = all[i], p2 = all[i + 1], p3 = all[Math.min(all.length - 1, i + 2)];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    path.setAttribute('d', d);
  };
  draw(); addEventListener('resize', draw); addEventListener('load', draw); if (document.fonts) document.fonts.ready.then(draw);
  const close = () => stops.forEach(li => { li.classList.remove('open'); li.querySelector('.dk-yr').setAttribute('aria-expanded', 'false'); });
  stops.forEach(li => {
    const b = li.querySelector('.dk-yr');
    b.addEventListener('click', e => { if (innerWidth > 720) return; e.stopPropagation(); const was = li.classList.contains('open'); close(); if (!was) { li.classList.add('open'); b.setAttribute('aria-expanded', 'true'); } });
  });
  document.addEventListener('click', e => { if (!e.target.closest('.dk')) close(); });
})();

/* phone: if the speech bubble would cross the right content edge, move the character (bubble rides along) left instead */
(() => {
  const fig = document.querySelector('.hero.has-intro .hero-figure'), wrap = document.querySelector('.hero.has-intro');
  const says = fig && fig.querySelector('.says');
  if (!fig || !says) return;
  const fit = () => {
    fig.style.left = '';
    if (innerWidth > 720) return;
    const edge = wrap.getBoundingClientRect().right - 4;
    let right = 0; says.querySelectorAll('.bub').forEach(b => right = Math.max(right, b.getBoundingClientRect().right));
    const over = right - edge;
    if (over > 0) fig.style.left = (parseFloat(getComputedStyle(fig).left) || 0) - over + 'px';
  };
  fit(); addEventListener('resize', fit); addEventListener('load', fit);
  if (document.fonts) document.fonts.ready.then(fit);
  setTimeout(fit, 1500);
})();

/* timeline cards: tap to open the note on touch screens */
document.querySelectorAll('.dktl .dk-ob').forEach(f => f.addEventListener('click', () => { if (matchMedia('(hover: none)').matches) f.classList.toggle('open'); }));

/* phone timeline: a chapter opens once its label passes 60% of the screen and folds away once it has scrolled
   off the top. folding/opening above the screen happens instantly with the scroll position corrected, so the page
   never jumps; anything on screen eases open/closed. */
(() => {
  const lis = [...document.querySelectorAll('.dktl .dk')]; if (!lis.length) return;
  const mq = matchMedia('(max-width: 720px)'); let raf = 0;
  const snap = (li, open) => {
    const h0 = li.offsetHeight; li.classList.add('snap'); li.classList.toggle('on', open);
    const h1 = li.offsetHeight; if (h1 !== h0) scrollBy({ top: h1 - h0, behavior: 'instant' });
    requestAnimationFrame(() => requestAnimationFrame(() => li.classList.remove('snap')));
  };
  const pick = () => {
    raf = 0;
    if (!mq.matches) { lis.forEach(li => li.classList.remove('on')); return; }
    const vh = innerHeight;
    lis.forEach(li => {
      const r = li.getBoundingClientRect(), on = li.classList.contains('on');
      if (on) {
        if (r.top > vh * 0.66) li.classList.remove('on');   // scrolled back up above it: ease closed (only things below move)
      } else if (r.top < vh * 0.56 && r.top > -20) {
        li.classList.add('on');                              // label reached the middle: ease open below it
      }
    });
  };
  const req = () => { if (!raf) raf = requestAnimationFrame(pick); };
  addEventListener('scroll', req, { passive: true }); addEventListener('resize', req); pick();
})();

/* ¡Hola! pills: pop in once (random order), then lean away from the cursor */
(() => {
  const h = document.querySelector('.hola'); if (!h) return;
  const pills = [...h.querySelectorAll('.hp, .hc')];
  pills.forEach(p => p.style.setProperty('--d', (Math.random() * 900 | 0) + 'ms'));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  document.body.classList.add('js-hola');
  new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { io.disconnect(); h.classList.add('go'); } }), { threshold: .3 }).observe(h);
  const card = h.closest('.og-pair') || h;
  let raf = 0, mx = 0, my = 0;
  const lean = () => { raf = 0; pills.forEach(p => { const r = p.getBoundingClientRect(), dx = r.left + r.width / 2 - mx, dy = r.top + r.height / 2 - my, d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - d / 320) * 28; p.style.transform = `translate(${(dx / d * f).toFixed(1)}px, ${(dy / d * f).toFixed(1)}px)`; }); };
  card.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; if (!raf) raf = requestAnimationFrame(lean); });
  card.addEventListener('mouseleave', () => pills.forEach(p => p.style.transform = ''));
  // phones: a finger sliding over the pills pushes them the same way (page still scrolls normally)
  let rest = 0;
  const touch = e => { const t = e.touches[0]; if (!t) return; mx = t.clientX; my = t.clientY; clearTimeout(rest); if (!raf) raf = requestAnimationFrame(lean); };
  h.addEventListener('touchstart', touch, { passive: true });
  h.addEventListener('touchmove', touch, { passive: true });
  h.addEventListener('touchend', () => { rest = setTimeout(() => pills.forEach(p => p.style.transform = ''), 350); }, { passive: true });
})();

/* Wordle: winning row does a jump wave after it flips */
(() => {
  const W = document.querySelector('.wordle'); if (!W) return;
  W.addEventListener('wscore', e => { if (e.detail.word !== 'RAMEN') return; const row = W.querySelectorAll('.w-row')[e.detail.row]; setTimeout(() => row && row.classList.add('won'), 1500); });
})();

/* camera roll: keeps drifting on its own; grab and drag (or flick) to push it along, it carries on with momentum */
(() => {
  const m = document.querySelector('.off .marquee'), t = m && m.querySelector('.marquee-track'); if (!t) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('js-drag');
  let x = 0, v = 0, base = -0.35, down = false, lastX = 0, lastT = 0, hover = false, half = 0;
  const measure = () => { half = t.scrollWidth / 2; }; measure(); addEventListener('resize', measure);
  const loop = () => {
    if (!down) { const target = hover ? 0 : base; v += (target - v) * 0.04; x += v; }
    if (half) { while (x <= -half) x += half; while (x > 0) x -= half; }
    t.style.transform = `translateX(${x}px)`; requestAnimationFrame(loop);
  };
  m.addEventListener('pointerdown', e => { down = true; lastX = e.clientX; lastT = performance.now(); v = 0; m.classList.add('dragging'); m.setPointerCapture(e.pointerId); });
  m.addEventListener('pointermove', e => { if (!down) return; const now = performance.now(), dx = e.clientX - lastX; x += dx; v = dx / Math.max(1, now - lastT) * 16; lastX = e.clientX; lastT = now; });
  const up = () => { if (!down) return; down = false; m.classList.remove('dragging'); };
  m.addEventListener('pointerup', up); m.addEventListener('pointercancel', up);
  m.addEventListener('mouseenter', () => hover = true); m.addEventListener('mouseleave', () => { hover = false; up(); });
  requestAnimationFrame(loop);
})();

/* tile illustrations and merch notes: when the tile takes the big spot, its pieces appear one by one */
(() => {
  for (const [sel, item] of [['.vt.illos', '.drop']]) (() => {
  const tile = document.querySelector(sel); if (!tile) return;
  const drops = [...tile.querySelectorAll(item)].sort((a, b) => a.style.getPropertyValue('--k') - b.style.getPropertyValue('--k'));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let timers = [], was = false;
  const run = () => {
    timers.forEach(clearTimeout); timers = [];
    drops.forEach(d => d.classList.add('off'));
    drops.forEach((d, i) => timers.push(setTimeout(() => d.classList.remove('off'), 450 + i * 450)));
  };
  new MutationObserver(() => { const big = tile.classList.contains('big'); if (big && !was) run(); if (!big) { timers.forEach(clearTimeout); drops.forEach(d => d.classList.remove('off')); } was = big; }).observe(tile, { attributes: true, attributeFilter: ['class'] });
})();
})();

/* merch: once the photo is big, it walks through the kit piece by piece */
(() => {
  const tile = document.querySelector('.vt.brand'); if (!tile) return;
  const img = tile.querySelector('.vt-img'), gray = tile.querySelector('.mx-gray'), dim = tile.querySelector('.mx-dim');
  if (!tile.dataset.mx) tile.dataset.mx = 'tour';
  const items = [[40,15,22],[35,40,17],[20,64,19],[46,74,13],[70,60,25]];
  let timers = [], was = false;
  const clear = () => { timers.forEach(clearTimeout); timers = []; img.style.transform = ''; [gray, dim].forEach(el => { el.style.maskImage = el.style.webkitMaskImage = ''; }); };
  const holes = (list, r0) => list.map(([x, y, r]) => `radial-gradient(circle at ${x}% ${y}%, transparent ${r * r0}%, #000 ${r * r0 + 6}%)`).join(',');
  const setMask = (el, list, r0 = 1) => { const m = list.length ? holes(list, r0) : 'linear-gradient(#000,#000)'; el.style.maskImage = el.style.webkitMaskImage = m; el.style.maskComposite = 'intersect'; el.style.webkitMaskComposite = 'source-in'; };
  const run = () => {
    clear(); const mode = tile.dataset.mx, step = 650;
    if (mode === 'color') { setMask(gray, []); items.forEach((_, i) => timers.push(setTimeout(() => setMask(gray, items.slice(0, i + 1)), 400 + i * step))); }
    if (mode === 'spot') { setMask(dim, [items[0]]); items.forEach((it, i) => timers.push(setTimeout(() => setMask(dim, [it]), 300 + i * 800))); timers.push(setTimeout(() => { dim.style.maskImage = dim.style.webkitMaskImage = 'radial-gradient(circle, transparent 200%, #000 210%)'; }, 300 + items.length * 800)); }
    if (mode === 'tour') {
      const zoom = (x, y, z) => { const w = img.offsetWidth, h = img.offsetHeight, tw = tile.clientWidth, th = tile.clientHeight; const tx = tw / 2 - (x / 100) * w * z, ty = th / 2 - (y / 100) * h * z; img.style.transform = `translate(${Math.min(0, Math.max(tw - w * z, tx))}px, ${Math.min(0, Math.max(th - h * z, ty))}px) scale(${z})`; };
      items.forEach(([x, y], i) => timers.push(setTimeout(() => zoom(x, y, 1.7), 200 + i * 1100)));
      timers.push(setTimeout(() => { img.style.transform = ''; }, 200 + items.length * 1100));
    }
  };
  new MutationObserver(() => { const big = tile.classList.contains('big'); if (big && !was) run(); if (!big) clear(); was = big; }).observe(tile, { attributes: true, attributeFilter: ['class'] });
})();

/* hero: when the character stands beside the intro, she is sized to the text block (head a little above the first line) and her feet sit on the last line */
(() => {
  const fig = document.querySelector('.hero-figure'), copy = document.querySelector('.hero-copy'); if (!fig || !copy) return;
  const FEET = 822 / 875; const HEADROOM = () => innerWidth >= 1300 ? 272 : 44;   /* full-screen laptop: she stands a bit taller */
  let busy = false;
  const fit = () => {
    if (busy) return; busy = true;
    fig.style.translate = ''; fig.style.width = '';
    const img = fig.querySelector('img:not(.ch-burst)'), ps = copy.querySelectorAll('p');
    if (img && ps.length) {
      let f = img.getBoundingClientRect(); const c = copy.getBoundingClientRect();
      if (f.height && f.right <= c.left + 10) {             /* side by side (not the phone layout) */
        const first = ps[0].getBoundingClientRect(), last = ps[ps.length - 1].getBoundingClientRect();
        const visible = (last.bottom - first.top) + HEADROOM();          /* head-to-feet height we want */
        const w = Math.round(visible / FEET * 649 / 875);
        const base = f.width, cx = f.left + base / 2, limit = c.left - 24;   /* never grow into the text */
        const nw = Math.max(200, Math.min(w, base * (innerWidth >= 1300 ? 1.11 : 1.25), limit - 16));
        let dx = 0;
        if (Math.abs(nw - base) > 2) {
          fig.style.width = nw + 'px'; dx = Math.round((base - nw) / 2);
          const over = (cx + nw / 2) - limit; if (over > 0) dx -= Math.ceil(over);        /* grow towards the left edge instead */
          const left = f.left + dx; if (left < 16) dx += Math.ceil(16 - left);
          f = img.getBoundingClientRect();
        }
        const l2 = ps[ps.length - 1].getBoundingClientRect();
        const dy = Math.round(l2.bottom - 4 + (innerWidth >= 1300 ? 20 : 0) - (f.top + f.height * FEET));
        if (Math.abs(dy) > 2 || dx) fig.style.translate = `${dx}px ${dy}px`;
      }
    }
    requestAnimationFrame(() => { busy = false; });
  };
  addEventListener("load", fit); addEventListener("resize", fit); if (document.fonts) document.fonts.ready.then(fit); setTimeout(fit, 300);
  if (window.ResizeObserver) new ResizeObserver(() => fit()).observe(copy);
})();

/* footer (laptop): she stands on the very bottom of the page and her head rises over the wave above the footer */
(() => {
  const ch = document.querySelector('.fs-namaste'), foot = ch && ch.closest('footer'), sign = ch && ch.closest('.fsign'); if (!ch || !foot || !sign) return;
  const RISE = 241, FEET = 822 / 875;
  const fit = () => {
    ch.classList.remove('fs-abs'); ch.style.width = ch.style.left = ch.style.bottom = ch.style.height = '';
    if (innerWidth < 901) return;
    ch.classList.add('fs-abs');
    const fr = foot.getBoundingClientRect(), sr = sign.getBoundingClientRect(); if (!fr.height) return;
    const h = 0.95 * (fr.height + RISE) / FEET, w = h * 649 / 875;   /* 5% smaller than full height */
    ch.style.width = Math.round(w) + 'px';
    ch.style.left = Math.round(sr.left - fr.left + 145 - w * 272 / 649) + 'px';     /* her centre stays over the first column */
    ch.style.bottom = '0px'; ch.style.height = Math.round(h * FEET) + 'px';   /* cut off the empty space under her feet so nothing hangs below the page */
  };
  addEventListener('load', fit); addEventListener('resize', fit); setTimeout(fit, 400);
  if (window.ResizeObserver) new ResizeObserver(() => fit()).observe(sign);
})();

/* footer: she bows twice with her namaste when the footer first comes into view, then rests; hovering over her makes her bow again */
(() => {
  const ch = document.querySelector('.fs-namaste'); if (!ch) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const bow = () => { ch.classList.remove('bowing'); void ch.offsetWidth; ch.classList.add('bowing'); };   /* bows twice, then rests */
  const top = ch.querySelector('img.pose-bow');
  if (top) top.addEventListener('animationend', () => ch.classList.remove('bowing'));
  let seen = false;
  new IntersectionObserver(es => { if (es[0].isIntersecting && !seen) { seen = true; bow(); } }, { threshold: .4 }).observe(ch.closest('footer') || ch);
  const hit = document.createElement('span'); hit.className = 'bow-hit'; hit.setAttribute('aria-hidden', 'true'); ch.append(hit);   /* only her body, not the empty corners of the picture */
  hit.addEventListener('pointerenter', () => { if (!ch.classList.contains('bowing')) bow(); });
})();
