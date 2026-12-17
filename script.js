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

  /* ---- résumé: print to PDF (A4 print styles in styles.css) ---- */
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

/* hero character: cycle through her poses, one per second */
(() => {
  const fig = document.querySelector('.hero-figure');
  if (!fig || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const poses = [...fig.querySelectorAll('img')];
  if (poses.length < 3) return;
  fig.classList.add('cycle');
  let i = 0; poses[0].classList.add('on');
  setInterval(() => { poses[i].classList.remove('on'); i = (i + 1) % poses.length; poses[i].classList.add('on'); }, 1000);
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

/* off the clock: tick the weekend list one by one */
(() => {
  const note = document.querySelector('.wk-note:not(.wk-chat)');
  if (!note || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  document.body.classList.add('js-weekend');
  const items = [...note.querySelectorAll('.wk-list li')];
  new IntersectionObserver((es, io) => es.forEach(e => {
    if (!e.isIntersecting) return; io.disconnect();
    items.forEach((li, i) => setTimeout(() => li.classList.add('done'), 500 + i * 650));
  }), { threshold: .7 }).observe(note);
})();

/* about: timeline draws down, entries follow */
(() => {
  const tl = document.querySelector('.timeline');
  if (!tl || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  document.body.classList.add('js-tl');
  tl.querySelectorAll('li').forEach((li, i) => li.style.transitionDelay = (150 + i * 210) + 'ms');
  new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { tl.classList.add('on'); io.disconnect(); } }), { threshold: .2 }).observe(tl);
})();

/* about: the timeline opens a year when you hover, tap or tab to it (no autoplay) */
(() => {
  const tl = document.querySelector('.tlx'); if (!tl) return;
  const cols = [...tl.querySelectorAll('.tx')];
  const open = n => cols.forEach((c, k) => c.classList.toggle('on', k === n));
  cols.forEach((c, k) => {
    c.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover)').matches) open(k); });
    c.addEventListener('click', () => open(k));
    c.addEventListener('focus', () => open(k));
    c.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); cols[(k + 1) % cols.length].focus(); } if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); cols[(k - 1 + cols.length) % cols.length].focus(); } });
  });
})();

/* cover: the wordle squares in "after hours" take you to the game */
(() => {
  const sq = document.querySelector('.swap[data-w="Wordle"]'), game = document.querySelector('.nyt-game');
  if (!sq || !game) return;
  sq.setAttribute('title', 'play my wordle');
  sq.addEventListener('click', () => { if (!sq.classList.contains('done')) return; game.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => document.querySelector('.wordle')?.focus({ preventScroll: true }), 700); });
})();



/* visual play: one big in colour, the rest small and grey; the next one swaps in every few seconds */
(() => {
  const vp = document.querySelector('.vplay'); if (!vp) return;
  const tiles = [...vp.querySelectorAll('.vt')], DUR = 4000;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = 0, timer = null, hold = false;
  const apply = n => {
    tiles.forEach(t => t.classList.toggle('big', +t.dataset.i === n));
    const big = tiles.find(t => +t.dataset.i === n);
    vp.prepend(big);
    tiles.filter(t => t !== big).sort((a, b) => ((+a.dataset.i - n + 4) % 4) - ((+b.dataset.i - n + 4) % 4)).forEach(t => vp.append(t));
    const r = big.querySelector('.prg'); if (r) { r.style.animation = 'none'; r.offsetWidth; r.style.animation = ''; }
  };
  const set = n => { cur = n; if (document.startViewTransition && !still) document.startViewTransition(() => apply(n)); else apply(n); };
  const run = () => { clearInterval(timer); if (still) return; vp.classList.add('run'); timer = setInterval(() => { if (!hold) set((cur + 1) % tiles.length); }, DUR); };
  tiles.forEach(t => {
    t.addEventListener('click', () => { if (+t.dataset.i !== cur) { set(+t.dataset.i); run(); } });
    t.addEventListener('mouseenter', () => { if (t.classList.contains('big')) { hold = true; vp.classList.add('paused'); } });
    t.addEventListener('mouseleave', () => { if (hold) { hold = false; vp.classList.remove('paused'); apply(cur); run(); } });
  });
  cur = 3; apply(3); /* webinar decks first */
  if ('IntersectionObserver' in window) new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { io.disconnect(); run(); } }), { threshold: .35 }).observe(vp);
  else run();
})();

/* phone only: the weekend note sits after "my camera roll"; on wider screens it stays beside the wordle */
(() => {
  const note = document.querySelector('.wk-note'), slot = document.querySelector('.wk-slot .wrap'), home = document.querySelector('.off-desk');
  if (!note || !slot || !home) return;
  const mq = matchMedia('(max-width: 720px)');
  const place = () => { if (mq.matches) { if (note.parentElement !== slot) slot.appendChild(note); } else if (note.parentElement !== home) home.prepend(note); };
  place(); mq.addEventListener ? mq.addEventListener('change', place) : mq.addListener(place);
})();

/* weekend chat: messages pop in one by one when it comes into view */
(() => {
  const c = document.querySelector('.wk-chat'); if (!c) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  document.body.classList.add('js-chat');
  new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { io.disconnect(); c.classList.add('go'); } }), { threshold: .5 }).observe(c);
})();

/* weekend.app: the chat plays out message by message, with "typing…" before each reply from bestie */
(() => {
  const wa = document.querySelector('.wa'); if (!wa) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  document.body.classList.add('js-wa');
  const msgs = [...wa.querySelectorAll('.wa-m')], typing = wa.querySelector('.wa-typing'), feed = wa.querySelector('.wa-feed'), st = wa.querySelector('.wa-st');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const play = async () => {
    for (const m of msgs) {
      if (m.classList.contains('in')) { typing.classList.add('on'); st.textContent = 'bestie is typing…'; feed.appendChild(typing); await wait(1100); typing.classList.remove('on'); st.textContent = 'bestie, you'; }
      else await wait(650);
      feed.insertBefore(m, typing); m.classList.add('shown');
    }
  };
  new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { io.disconnect(); play(); } }), { threshold: .45 }).observe(wa);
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

/* ramen bowl: every letter found in its right spot drops that topping into the bowl
   (R nori, A egg, M chashu, E scallion, N naruto). yellows add steam. RAMEN brings the chopsticks. */
(() => {
  const bowl = document.querySelector('.og-bowl'), W = document.querySelector('.wordle');
  if (!bowl || !W) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, ANSWER = 'RAMEN';
  const found = new Set(); let steam = 0;
  const note = bowl.querySelector('.bw-note');
  W.addEventListener('wscore', e => {
    const { word, s } = e.detail;
    setTimeout(() => {
      let n = 0;
      [...word].forEach((ch, i) => {
        if (s[i] === 'g' && !found.has(i)) {
          found.add(i);
          setTimeout(() => { bowl.querySelector('.t' + i).classList.add('on'); const li = bowl.querySelector(`.bw-key li[data-i="${i}"]`); li.classList.add('on'); li.firstChild.textContent = ANSWER[i]; }, reduce ? 0 : n++ * 260);
        }
      });
      steam = Math.min(3, steam + s.filter(x => x === 'y').length);
      bowl.dataset.steam = Math.max(steam, found.size ? 1 : 0);
      if (word === ANSWER) { setTimeout(() => { bowl.classList.add('won'); note.textContent = 'lunch is served. it’s on me.'; }, reduce ? 0 : 1500); }
      else if (found.size) note.textContent = found.size + ' of 5 toppings in. keep going.';
    }, reduce ? 0 : 760);
  });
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

/* pill field around the Wordle: slides in once when the section comes into view */
(() => {
  const sec = document.querySelector('.off-games'); if (!sec || !sec.querySelector('.og-bg')) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  document.body.classList.add('js-og');
  new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { io.disconnect(); sec.classList.add('og-in'); } }), { threshold: .2 }).observe(sec);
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
