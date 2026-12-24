// Dino Room games (v18). For a child under 3: pictures only, taps, no reading, no timers, no losing.
// API: DinoGames.start(id, board, {dinos, img(id), say(key), ding(), boing()}) / DinoGames.stop()
// data-answer="1" marks every correct next tap (used by scripts/dino_ar/play_test.py).
(() => {
  const list = ["puzzle", "pairs", "shadow", "feed", "odd", "colour"];
  // Dinos whose shapes are easy to tell apart at a glance.
  const SHAPES = ["trex", "stego", "brachio", "ptera", "trike", "para", "ankylo"];
  const css = `
  .dg{position:absolute;inset:0;overflow:hidden;touch-action:none}
  .dg .hit{position:absolute;display:flex;align-items:center;justify-content:center;padding:10px;margin:0;border:0;border-radius:32px;background:#fff8e7;box-shadow:0 7px 0 #0005;touch-action:none}
  .dg .hit img{width:100%;height:100%;object-fit:contain;pointer-events:none}
  .dg .hit svg{width:80%;height:80%;pointer-events:none}
  .dg .selected{outline:10px solid #ffc84a}
  .dg .pulse{animation:dgp .7s ease-in-out infinite alternate}
  .dg .wiggle{animation:dgw .4s ease-in-out}
  .dg .gone{visibility:hidden}
  .dg .eat{animation:dge .8s ease-in-out}
  .dg .stars{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:130px;pointer-events:none;z-index:9;animation:dgs .8s ease-out}
  @keyframes dgp{to{transform:scale(1.07);box-shadow:0 0 0 12px #ffc84a}}
  @keyframes dgw{25%{transform:translateX(-14px)}75%{transform:translateX(14px)}}
  @keyframes dge{30%,70%{transform:scale(1.12) rotate(-3deg)}50%{transform:scale(.95) rotate(3deg)}}
  @keyframes dgs{from{transform:scale(.2);opacity:0}}`;
  const style = document.createElement("style"); style.textContent = css; document.head.append(style);

  const timers = new Set(), level = {};
  let gen = 0, board = null, api = null, current = "", won = false, misses = 0;
  const later = (fn, ms) => { const g = gen; const t = setTimeout(() => { timers.delete(t); if (g === gen) fn(); }, ms); timers.add(t); };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const some = (n, from) => shuffle((from || api.dinos).slice()).slice(0, n);
  const shapes = n => some(n, api.dinos.filter(d => SHAPES.includes(d.id)));
  function box(x, y, w, h, html, parent) {
    const b = document.createElement("button");
    b.className = "hit"; b.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    b.innerHTML = html || ""; (parent || board).append(b); return b;
  }
  const pic = id => `<img src="${api.img(id)}" alt="" draggable="false">`;
  const answers = nodes => { board.querySelectorAll("[data-answer]").forEach(n => delete n.dataset.answer); nodes.forEach(n => n.dataset.answer = "1"); };
  // One finger only; ignore taps while the win stars are up.
  const tap = (node, fn) => node.addEventListener("pointerdown", e => { if (e.isPrimary && !won) { e.preventDefault(); fn(e); } });
  function miss(node, right) { // gentle wiggle; after 2 misses the right place pulses
    api.boing(); node.classList.remove("wiggle"); void node.offsetWidth; node.classList.add("wiggle");
    if (++misses >= 2) right.forEach(n => n.classList.add("pulse"));
  }
  function good() { misses = 0; api.ding(); board.querySelectorAll(".pulse,.wiggle").forEach(n => n.classList.remove("pulse", "wiggle")); }
  function win() {
    if (won) return; won = true; answers([]); level[current] = (level[current] || 0) + 1;
    const s = document.createElement("div"); s.className = "stars"; s.textContent = "⭐🌟⭐"; board.append(s);
    api.say("win"); later(() => start(current, board, api), 3200);
  }

  // Puzzle picture drawn on the spot: sky, sun, grass and the dino, so no two pieces look the same.
  function scene(dino, w, h, done) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d"), sky = x.createLinearGradient(0, 0, w, h);
    sky.addColorStop(0, "#8fd0f4"); sky.addColorStop(1, "#fbe6ad"); x.fillStyle = sky; x.fillRect(0, 0, w, h);
    x.fillStyle = "#ffc84a"; x.beginPath(); x.arc(w * .14, h * .18, h * .11, 0, 7); x.fill();
    x.fillStyle = "#4f8f55"; x.beginPath(); x.moveTo(0, h); x.lineTo(0, h * .82); x.quadraticCurveTo(w * .5, h * .66, w, h * .88); x.lineTo(w, h); x.fill();
    const im = new Image(), g = gen;
    im.onload = () => { if (g !== gen) return; x.drawImage(im, w * .02, h * .02, w * .96, h * .96); done(c.toDataURL()); };
    im.src = api.img(dino.id);
  }
  function puzzle(n) {
    const W = board.clientWidth, H = board.clientHeight, cols = n > 1 ? 3 : 2, rows = 2;
    const pw = Math.min(W * .46, (H - 40) * 4 / 3), ph = pw * 3 / 4, sw = pw / cols, sh = ph / rows;
    const bx = W * .03, by = (H - ph) / 2;
    scene(some(1)[0], Math.round(pw), Math.round(ph), url => {
      const art = i => `background:url(${url}) ${-(i % cols) * sw}px ${-(i / cols | 0) * sh}px/${pw}px ${ph}px`;
      const guide = document.createElement("div");
      guide.style.cssText = `position:absolute;left:${bx}px;top:${by}px;width:${pw}px;height:${ph}px;background:url(${url}) 0 0/100% 100%;opacity:.28;border-radius:12px`;
      board.append(guide);
      const slots = [], pieces = []; let held = null;
      for (let i = 0; i < cols * rows; i++) {
        const s = document.createElement("div"); s.dataset.slot = i;
        s.style.cssText = `position:absolute;left:${bx + (i % cols) * sw}px;top:${by + (i / cols | 0) * sh}px;width:${sw}px;height:${sh}px;box-sizing:border-box;border:4px dashed #fff8e7`;
        board.append(s); slots.push(s);
        tap(s, () => { if (held) place(held, +s.dataset.slot); });
      }
      const rx = bx + pw + 30, rw = W - rx - 15, k = Math.min(1, (rw / 2 - 16) / sw, (H / Math.ceil(cols * rows / 2) - 16) / sh);
      const homes = shuffle(slots.map((_, i) => i));
      homes.forEach((i, at) => {
        const p = document.createElement("div"); p.dataset.piece = i; p.className = "hit";
        const x = rx + (at % 2) * (rw / 2) + (rw / 2 - sw * k) / 2, rowH = H / Math.ceil(cols * rows / 2), y = (at / 2 | 0) * rowH + (rowH - sh * k) / 2;
        p.style.cssText = `left:${x}px;top:${y}px;width:${sw}px;height:${sh}px;padding:0;border-radius:10px;transform-origin:0 0;transform:scale(${k});${art(i)}`;
        board.append(p); pieces.push(p);
        let from = null;
        tap(p, e => {
          if (p.dataset.done) return;
          held = p; pieces.forEach(q => q.classList.toggle("selected", q === p)); answers([slots[i]]);
          from = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }; p.setPointerCapture?.(e.pointerId);
        });
        p.addEventListener("pointermove", e => {
          if (!from || e.pointerId !== from.id || p.dataset.done) return;
          const dx = e.clientX - from.x, dy = e.clientY - from.y;
          if (!from.moved && Math.hypot(dx, dy) < 25) return;
          from.moved = true; p.style.zIndex = 5; p.style.transform = `translate(${dx}px,${dy}px) scale(${k})`;
        });
        const up = e => {
          if (!from || e.pointerId !== from.id) return;
          const moved = from.moved; from = null;
          if (!moved || p.dataset.done || won) return;
          const r = p.getBoundingClientRect(), t = slots[i].getBoundingClientRect();
          // generous: the middle of the piece within 60% of a slot from its own place
          if (Math.abs(r.x + r.width / 2 - t.x - t.width / 2) < sw * .6 && Math.abs(r.y + r.height / 2 - t.y - t.height / 2) < sh * .6) place(p, i);
          else { p.style.transform = `scale(${k})`; miss(p, [slots[i]]); }
        };
        p.addEventListener("pointerup", up); p.addEventListener("pointercancel", up);
      });
      function place(p, slot) {
        const i = +p.dataset.piece;
        if (i !== slot) return miss(p, [slots[i]]);
        held = null; p.dataset.done = "1"; p.classList.remove("selected"); good();
        p.style.cssText += `;left:${bx + (i % cols) * sw}px;top:${by + (i / cols | 0) * sh}px;transform:none;box-shadow:none;border-radius:0;z-index:1;pointer-events:none`;
        const left = pieces.filter(q => !q.dataset.done);
        if (left.length) answers(left); else { guide.style.opacity = 1; win(); }
      }
      answers(pieces);
    });
  }

  function pairs(n) {
    const count = n ? 3 : 2, W = board.clientWidth, H = board.clientHeight;
    const w = Math.min(320, W / count - 30), h = Math.min(260, H / 2 - 30);
    const x0 = (W - count * (w + 24) + 24) / 2, y0 = (H - 2 * h - 24) / 2;
    let first = null;
    const cards = shuffle(shapes(count).flatMap(d => [d.id, d.id])).map((id, i) => {
      const c = box(x0 + (i % count) * (w + 24), y0 + (i / count | 0) * (h + 24), w, h, pic(id));
      c.dataset.id = id; return c;
    });
    const rest = () => cards.filter(c => !c.classList.contains("gone"));
    cards.forEach(c => tap(c, () => {
      if (c.classList.contains("gone") || c === first) return;
      const twin = () => rest().filter(q => q !== first && q.dataset.id === first.dataset.id);
      if (!first) { first = c; c.classList.add("selected"); answers(twin()); return; }
      if (c.dataset.id !== first.dataset.id) return miss(c, twin());
      good(); [first, c].forEach(q => q.classList.add("gone")); first.classList.remove("selected"); first = null;
      if (rest().length) answers(rest()); else win();
    }));
    answers(cards);
  }

  function shadow(n) {
    const count = n ? 3 : 2, W = board.clientWidth, H = board.clientHeight;
    const w = Math.min(340, W / count - 30), h = Math.min(270, H / 2 - 30);
    const x = i => (W - count * (w + 24) + 24) / 2 + i * (w + 24);
    const ds = shapes(count);
    let chosen = null;
    const dark = shuffle(ds.slice()).map((d, i) => {
      const s = box(x(i), H / 2 - h - 12, w, h, pic(d.id));
      s.dataset.shadow = d.id; s.firstChild.style.filter = "brightness(0) opacity(.75)"; return s;
    });
    const real = ds.map((d, i) => { const r = box(x(i), H / 2 + 12, w, h, pic(d.id)); r.dataset.id = d.id; return r; });
    const open = () => real.filter(r => !r.classList.contains("gone"));
    const pick = r => { chosen = r; real.forEach(q => q.classList.toggle("selected", q === r)); answers(dark.filter(s => s.dataset.shadow === r.dataset.id)); };
    real.forEach(r => tap(r, () => { if (!r.classList.contains("gone")) pick(r); }));
    dark.forEach(s => tap(s, () => {
      if (s.dataset.done) return;
      if (!chosen) return miss(s, open());
      if (chosen.dataset.id !== s.dataset.shadow) return miss(s, dark.filter(q => q.dataset.shadow === chosen.dataset.id));
      good(); s.dataset.done = "1"; s.firstChild.style.filter = ""; chosen.classList.add("gone"); chosen.classList.remove("selected"); chosen = null;
      if (open().length) answers(open()); else win();
    }));
    answers(real);
  }

  const FOOD = {
    plants: '<svg viewBox="0 0 100 100"><path d="M15 80Q8 18 90 12Q92 82 15 80Z" fill="#4f9d4a"/><path d="M15 88L65 37" stroke="#1f3b2c" stroke-width="5" stroke-linecap="round" fill="none"/></svg>',
    meat: '<svg viewBox="0 0 100 100"><path d="M60 62L82 84" stroke="#f3ead2" stroke-width="13" stroke-linecap="round"/><circle cx="87" cy="80" r="9" fill="#f3ead2"/><circle cx="79" cy="89" r="9" fill="#f3ead2"/><path d="M14 22Q42 -2 66 28Q86 56 62 68Q42 78 20 58Q0 40 14 22Z" fill="#a84a2c"/></svg>',
    fish: '<svg viewBox="0 0 100 100"><path d="M8 50Q38 12 72 50Q38 88 8 50Z" fill="#3f8fd0"/><path d="M66 50L94 26V74Z" fill="#3f8fd0"/><circle cx="28" cy="43" r="6" fill="#12233a"/></svg>'
  };
  let lastFed = "";
  function feed() {
    const W = board.clientWidth, H = board.clientHeight;
    const d = some(1, api.dinos.filter(x => FOOD[x.food] && x.id !== lastFed))[0]; lastFed = d.id;
    // never two animal foods side by side: the choice is always "leaf or not"
    const other = d.food === "plants" ? "meat" : "plants";
    const fh = Math.min(230, H * .36), fw = Math.min(300, W * .3);
    const dino = box(W * .22, 8, W * .56, H - fh - 40, pic(d.id)); dino.disabled = true; dino.dataset.dino = d.id;
    const foods = shuffle([d.food, other]).map((f, i) => { const b = box(W / 2 + (i ? 30 : -30 - fw), H - fh - 14, fw, fh, FOOD[f]); b.dataset.food = f; return b; });
    const right = foods.find(b => b.dataset.food === d.food);
    foods.forEach(b => tap(b, () => {
      if (b !== right) return miss(b, [right]);
      good(); won = true; answers([]);
      const from = b.getBoundingClientRect(), to = dino.getBoundingClientRect();
      b.style.transition = "transform .7s, opacity .7s"; b.style.zIndex = 5;
      b.style.transform = `translate(${to.x + to.width / 2 - from.x - from.width / 2}px,${to.y + to.height / 2 - from.y - from.height / 2}px) scale(.3)`; b.style.opacity = 0;
      later(() => { dino.classList.add("eat"); won = false; win(); }, 700);
    }));
    answers([right]);
  }

  function odd(n) {
    const count = n > 1 ? 4 : 3, W = board.clientWidth, H = board.clientHeight;
    const [same, other] = shapes(2), w = Math.min(380, W / count - 30), h = Math.min(340, H - 60);
    const at = Math.random() * count | 0;
    const all = Array.from({ length: count }, (_, i) => {
      const b = box((W - count * (w + 24) + 24) / 2 + i * (w + 24), (H - h) / 2, w, h, pic((i === at ? other : same).id));
      if (i === at) b.dataset.odd = "1"; return b;
    });
    all.forEach(b => tap(b, () => { if (!b.dataset.odd) return miss(b, [all[at]]); good(); b.classList.add("eat"); win(); }));
    answers([all[at]]);
  }

  // Colouring: a few big areas each. class="ink" is drawing only.
  const PAGES = [
    // long-neck
    '<rect x="74" y="214" width="38" height="66" rx="18"/><rect x="246" y="214" width="38" height="66" rx="18"/><path d="M95 190Q30 190 12 250Q60 225 110 232Z"/><rect x="112" y="220" width="46" height="72" rx="20"/><rect x="200" y="220" width="46" height="72" rx="20"/><path d="M230 190Q250 90 268 45L312 52Q290 120 285 215Z"/><ellipse cx="180" cy="205" rx="112" ry="55"/><ellipse cx="305" cy="45" rx="42" ry="30"/><circle class="ink" cx="318" cy="38" r="7"/><path class="ink" style="fill:none" d="M298 58Q320 70 340 52"/>',
    // back plates
    '<rect x="156" y="222" width="40" height="68" rx="18"/><rect x="264" y="214" width="36" height="66" rx="18"/><path d="M80 185L8 145L40 215L95 225Z"/><path d="M95 165L125 70L160 140Z"/><path d="M150 145L190 40L230 142Z"/><path d="M220 148L258 75L285 175Z"/><rect x="100" y="215" width="48" height="76" rx="20"/><rect x="215" y="215" width="48" height="76" rx="20"/><ellipse cx="180" cy="195" rx="115" ry="62"/><ellipse cx="310" cy="220" rx="44" ry="35"/><circle class="ink" cx="322" cy="210" r="7"/><path class="ink" style="fill:none" d="M314 232Q330 244 348 226"/>',
    // big head, two legs
    '<path d="M130 195Q60 200 10 255Q85 245 150 240Z"/><rect x="140" y="220" width="50" height="72" rx="20"/><rect x="205" y="220" width="50" height="72" rx="20"/><ellipse cx="185" cy="185" rx="78" ry="70"/><path d="M175 130Q165 20 260 22Q345 25 345 90L270 100L340 115Q330 160 250 155Z"/><ellipse cx="255" cy="185" rx="30" ry="17"/><circle class="ink" cx="250" cy="60" r="11"/>',
    // flying
    '<path d="M150 150Q80 40 8 60Q60 110 55 150Q110 140 160 195Z"/><path d="M210 150Q280 40 352 60Q300 110 305 150Q250 140 200 195Z"/><ellipse cx="180" cy="185" rx="48" ry="72"/><path d="M150 248L130 292L175 262Z"/><path d="M210 248L230 292L185 262Z"/><path d="M160 112Q95 45 75 52L148 88Q155 55 195 62Q235 75 215 115Q190 135 160 112Z"/><path d="M212 82L300 108L214 108Z"/><circle class="ink" cx="190" cy="88" r="7"/>'
  ];
  const PAINT = ["#e8553d", "#ffc84a", "#4f9d4a", "#3f8fd0", "#9b6fd0", "#b0744a"];
  function colour(n) {
    const W = board.clientWidth, H = board.clientHeight, pot = Math.min(140, (H - 50) / 3);
    const page = document.createElement("div");
    page.style.cssText = `position:absolute;left:16px;top:10px;width:${W - 2 * pot - 80}px;height:${H - 20}px`;
    page.innerHTML = `<svg viewBox="0 0 360 300" width="100%" height="100%"><rect width="360" height="300" rx="24" fill="#fff8e7"/><g stroke="#1f3b2c" stroke-width="5" stroke-linejoin="round" fill="#fff">${PAGES[n % PAGES.length]}</g></svg>`;
    board.append(page);
    const areas = [...page.querySelectorAll("g > :not(.ink)")];
    page.querySelectorAll(".ink").forEach(e => { e.setAttribute("fill", "#1f3b2c"); e.style.pointerEvents = "none"; });
    let paint = PAINT[0];
    const pots = PAINT.map((c, i) => {
      const b = box(W - 2 * pot - 40 + (i % 2) * (pot + 20), (H - 3 * pot - 30) / 2 + (i / 2 | 0) * (pot + 15), pot, pot);
      b.style.background = c; b.style.outlineColor = "#fff"; b.style.borderRadius = "50%"; b.dataset.paint = c; return b;
    });
    const choose = b => { paint = b.dataset.paint; pots.forEach(q => q.classList.toggle("selected", q === b)); api.ding(); };
    pots.forEach(b => tap(b, () => choose(b)));
    pots[0].classList.add("selected");
    areas.forEach(a => tap(a, () => {
      a.setAttribute("fill", paint); a.dataset.done = "1"; api.ding();
      const left = areas.filter(x => !x.dataset.done);
      if (left.length) answers(left); else { won = true; answers([]); later(() => { won = false; win(); }, 900); }
    }));
    answers(areas);
  }

  const GAMES = { puzzle, pairs, shadow, feed, odd, colour };
  function start(id, el, a) {
    stop(); board = el; api = a; current = id; won = false; misses = 0;
    board.classList.add("dg"); board.dataset.game = id;
    api.say(id); GAMES[id](level[id] || 0);
  }
  function stop() {
    gen++; timers.forEach(clearTimeout); timers.clear();
    if (board) { board.innerHTML = ""; delete board.dataset.game; }
  }
  window.DinoGames = { list, start, stop };
})();
