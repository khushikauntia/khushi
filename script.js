(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- hero: type the tagline like someone typing it ---- */
  const tag = document.querySelector('[data-type]');
  if (tag && !reduce) {
    const caret = tag.querySelector('.caret');
    tag.style.minHeight = tag.offsetHeight + 'px';            // hold the space so nothing below jumps
    const nodes = [];
    for (const n of [...tag.childNodes]) {
      if (n === caret) continue;
      if (n.nodeType === 3) { const span = document.createElement('span'); const text = n.textContent; n.replaceWith(span); nodes.push({ span, text }); }
      else if (n.nodeType === 1) { n.classList.add("pending"); nodes.push({ el: n }); }
    }
    let i = 0, c = 0;
    const place = (after) => after.after(caret);
    caret.classList.add('typing');
    const step = () => {
      const item = nodes[i];
      if (!item) { caret.classList.remove('typing'); return; }
      if (item.el) { item.el.classList.remove("pending"); place(item.el); i++; return setTimeout(step, 220); }
      if (c === 0) place(item.span);
      c++; item.span.textContent = item.text.slice(0, c);
      const ch = item.text[c - 1];
      if (c >= item.text.length) { i++; c = 0; }
      const base = 38 + Math.random() * 34;                 // uneven, like real keystrokes
      setTimeout(step, ch === '.' || ch === '?' ? 320 : ch === ',' ? 200 : ch === ' ' ? base + 18 : base);
    };
    setTimeout(step, 600);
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

  /* ---- wave breaks: keep still for reduced motion ---- */
  if (reduce) document.querySelectorAll('.ripple svg').forEach(s => s.pauseAnimations && s.pauseAnimations());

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
    let row = 2, cur = '', over = false;
    const score = (g) => {
      const res = Array(5).fill('x'); const pool = ANSWER.split('');
      for (let i = 0; i < 5; i++) if (g[i] === ANSWER[i]) { res[i] = 'g'; pool[i] = null; }
      for (let i = 0; i < 5; i++) if (res[i] !== 'g') { const k = pool.indexOf(g[i]); if (k > -1) { res[i] = 'y'; pool[k] = null; } }
      return res;
    };
    const paintKeys = () => keys.forEach(k => { const s = keyState[k.dataset.k]; k.classList.remove('g', 'y', 'x'); if (s) k.classList.add(s); });
    const rowEl = (r) => board.children[r];
    const addRow = () => { const d = document.createElement('div'); d.className = 'w-row'; d.innerHTML = '<span class="w-tile"></span>'.repeat(5); board.append(d); };
    // pre-filled guesses
    ['CREAM', 'DANCE'].forEach((g, r) => {
      const s = score(g);
      [...rowEl(r).children].forEach((t, i) => { t.textContent = g[i]; t.classList.add(s[i]); const p = keyState[g[i]]; if (!p || rank[s[i]] > rank[p]) keyState[g[i]] = s[i]; });
    });
    paintKeys();
    const draw = () => { [...rowEl(row).children].forEach((t, i) => { t.textContent = cur[i] || ''; t.classList.toggle('filled', !!cur[i]); t.classList.toggle('cur', i === cur.length && !over); }); };
    const say = (a, b) => { msg.innerHTML = `<span>${a}</span>${b ? `<b>${b}</b>` : ''}`; };
    const submit = () => {
      if (cur.length < 5) { const r = rowEl(row); r.classList.remove('shake'); void r.offsetWidth; r.classList.add('shake'); say('Five letters, please.', 'Guess ' + (row + 1) + ' is yours.'); return; }
      const s = score(cur); const tiles = [...rowEl(row).children];
      tiles.forEach((t, i) => setTimeout(() => { t.classList.remove('filled', 'cur'); t.classList.add(s[i], 'flip'); }, reduce ? 0 : i * 140));
      cur.split('').forEach((ch, i) => { const p = keyState[ch]; if (!p || rank[s[i]] > rank[p]) keyState[ch] = s[i]; });
      setTimeout(() => {
        paintKeys();
        if (cur === ANSWER) { over = true; say(`RAMEN, in ${row + 1}/6.`, row + 1 <= 3 ? 'You tied me. Ramen’s on me.' : 'Coffee’s still on me.'); return; }
        if (row === 5) { over = true; say('It was RAMEN.', 'My lunch, most days.'); return; }
        row++; cur = ''; addRow(); draw(); say('Not quite.', 'Guess ' + (row + 1) + ' is yours.');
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
