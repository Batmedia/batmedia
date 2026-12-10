/* Bat Media — main.js */
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouch = matchMedia("(hover: none), (pointer: coarse)").matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  if (reduced) document.documentElement.classList.add("reduced");
  $("#yr").textContent = new Date().getFullYear();

  /* ---------------- work data ---------------- */
  // live:false hides a project (e.g. while the site is down). Flip to true to show it again.
  const WORK = [
    { slug: "vacationvibez", name: "Vacation Vibez", cat: "Travel · Sri Lanka", url: "https://vacationvibez.com/", tier: "Signature", wide: true, live: true },
    { slug: "wishholdings", name: "Wish Holdings", cat: "Seafood · Maldives", url: "https://wishholdings.co/", tier: "Growth", live: true },
    { slug: "socioly", name: "Socioly", cat: "Social platform", url: "https://www.socioly.live/", tier: "Growth", live: false },
    { slug: "wishgroup", name: "Wish Group", cat: "Group of companies · UAE", url: "http://wishgroup.ae/", tier: "Growth", live: false },
    { slug: "yaqoot", name: "Yaqoot Fruits", cat: "Premium produce", url: "https://yaqootfruits.com/", tier: "Essential", live: true },
    { slug: "rda", name: "RDA Commercial", cat: "Commercial brokers · Dubai", url: "https://www.rdacommercial.com/en", tier: "Essential", live: true },
    { slug: "hayath", name: "Hayath", cat: "Fresh produce supply · UAE", url: "https://hayathsc.com/", tier: "Essential", live: true },
    { slug: "crescite", name: "Crescite Beauty", cat: "Beauty wholesale · Dubai", url: "https://www.crescitebeautywholesale.com/", tier: "Essential", live: true },
    { slug: "xshield", name: "X-Shield", cat: "Pest control · Dubai", url: "https://xshield-services.com/", tier: "Essential", live: true },
    { slug: "wishwaves", name: "Wish Waves Club", cat: "Lifestyle club", url: "https://www.wishwavesclub.com/", tier: "Essential", live: true },
    { slug: "ahtravel", name: "AH Travel & Tours", cat: "Travel agency", url: "https://www.ahtravelandtours.com/en", tier: "Essential", live: false },
  ];
  const track = $("#workTrack");
  const host = (u) => u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "");
  // keyboard rows (flex weights) for the CSS MacBook deck
  const KB = [
    [1.5, ...Array(12).fill(1), 1],
    [...Array(13).fill(1), 1.5],
    [1.5, ...Array(12).fill(1), 1],
    [1.8, ...Array(11).fill(1), 1.8],
    [2.3, ...Array(10).fill(1), 2.3],
    [1, 1, 1, 1.25, 5.4, 1.25, 1, "arrows"],
  ];
  const kbHTML = KB.map((r, ri) => `<div class="kb__row${ri === 0 ? " kb__row--fn" : ""}">${r.map((k) => k === "arrows"
    ? `<span class="kb__arrows"><i></i><i></i><i></i><i></i></span>` : `<span style="flex:${k}"></span>`).join("")}</div>`).join("");
  track.innerHTML = WORK.filter((w) => w.live).map((w, i) => `
    <a class="mbk-card is-closed${w.wide ? " mbk-card--wide" : ""}" href="${w.url}" target="_blank" rel="noopener" data-cursor="view" aria-label="${w.name} — visit ${host(w.url)}">
      <div class="mbk__stage">
        <div class="mbk" style="--d:${(i * 2.3) % 7}s">
          <div class="mbk__lid">
            <div class="mbk__face">
              <div class="mbk__screen">
                <i class="mbk__notch"></i>
                <div class="mbk__bar"><i></i><i></i><i></i><span>${host(w.url)}</span></div>
                <div class="mbk__view">
                  <img class="mbk__poster" src="assets/work/${w.slug}.jpg" alt="${w.name} website" ${i > 1 ? 'loading="lazy"' : ""}>
                  <img class="mbk__site" data-src="assets/work/${w.slug}-tall.jpg" alt="" aria-hidden="true">
                </div>
                <i class="mbk__glare"></i>
              </div>
            </div>
            <div class="mbk__back"><img src="assets/bat.png" alt=""></div>
          </div>
          <div class="mbk__base">
            <i class="mbk__shadow"></i>
            <i class="mbk__hinge"></i>
            <div class="mbk__deck">
              <i class="mbk__spk"></i>
              <div class="kb">${kbHTML}</div>
              <i class="mbk__spk"></i>
            </div>
            <i class="mbk__pad"></i>
            <i class="mbk__front"></i>
          </div>
        </div>
      </div>
      <div class="card__info">
        <div><h3 class="card__name">${w.name}</h3><p class="card__cat">${w.cat}</p></div>
        <div class="mbk__tags"><span class="card__tag card__tag--live"><i></i>Live · ${host(w.url)} ↗</span></div>
      </div>
    </a>`).join("") + `
    <div class="card__end"><p>Your brand<br><em>could be next.</em></p>
      <a href="#contact" class="btn btn--pill magnetic" data-hover><span>Start a project</span></a></div>`;

  /* ---------------- 3D MacBooks: open lid, auto-scroll screen, tilt ---------------- */
  (() => {
    const cards = $$(".mbk-card");
    const live = new Set();
    const load = (c) => { const im = $(".mbk__site", c); if (im.dataset.src) { im.onload = () => c.classList.add("is-loaded"); im.src = im.dataset.src; im.removeAttribute("data-src"); } };
    if (reduced || !("IntersectionObserver" in window)) { cards.forEach((c) => { c.classList.remove("is-closed"); load(c); }); return; }
    const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { load(e.target); near.unobserve(e.target); } }), { rootMargin: "60% 60%" });
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const c = e.target;
      if (e.isIntersecting) { load(c); live.add(c); c.classList.remove("is-closed"); c.classList.add("is-playing"); }
      else { live.delete(c); c.classList.remove("is-playing"); }
    }), { threshold: 0.3 });
    cards.forEach((c) => {
      c._m = { x: 0, y: 0, tx: 0, ty: 0, ry: 0, rx: 0 };
      near.observe(c); io.observe(c);
      if (!isTouch) {
        c.addEventListener("pointermove", (e) => { const r = c.getBoundingClientRect(); c._m.tx = (e.clientX - r.left) / r.width - .5; c._m.ty = (e.clientY - r.top) / r.height - .5; });
        c.addEventListener("pointerleave", () => { c._m.tx = c._m.ty = 0; });
      }
    });
    const tick = () => {
      requestAnimationFrame(tick);
      if (!live.size) return;
      const vw = innerWidth, vh = innerHeight, mobile = vw <= 900;
      live.forEach((c) => {
        const m = c._m, r = c.getBoundingClientRect();
        m.x += (m.tx - m.x) * .08; m.y += (m.ty - m.y) * .08;
        const nx = Math.max(-1, Math.min(1, (r.left + r.width / 2 - vw / 2) / (vw / 2)));
        const ny = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / (vh / 2)));
        const ry = mobile ? nx * -6 : nx * -22 + m.x * 16;
        const rx = mobile ? -20 + ny * 6 : -20 - m.y * 8;
        m.ry += (ry - m.ry) * .12; m.rx += (rx - m.rx) * .12;
        c.style.setProperty("--ry", m.ry.toFixed(2) + "deg");
        c.style.setProperty("--rx", m.rx.toFixed(2) + "deg");
      });
    };
    requestAnimationFrame(tick);
  })();

  /* ---------------- splitting ---------------- */
  function splitChars(el) {
    const walk = (node) => {
      for (const n of [...node.childNodes]) {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(document.createTextNode(" ")); return; }
            const w = document.createElement("span"); w.className = "word";
            for (const c of part) { const s = document.createElement("span"); s.className = "char"; s.textContent = c; w.append(s); }
            frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      }
    };
    walk(el);
  }
  function splitWords(el) {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="word">${w}</span>`).join(" ");
  }
  $$(".split").forEach(splitChars);
  $$("[data-words]").forEach(splitWords);
  // words in headings clip their chars for the rise animation
  $$(".h2 .word, .cta__title .word, .hero__title .word").forEach((w) => {
    w.style.overflow = "hidden"; w.style.verticalAlign = "top"; w.style.padding = "0 .06em .1em"; w.style.margin = "0 -.06em -.1em";
  });

  /* ---------------- no-library fallback ---------------- */
  if (!window.gsap) {
    document.body.classList.remove("is-loading");
    $(".loader").remove();
    $$(".reveal").forEach((r) => { r.style.opacity = 1; r.style.transform = "none"; });
    $$(".manifesto__text .word").forEach((w) => (w.style.opacity = 1));
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  /* ---------------- smooth scroll ---------------- */
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href"); const t = id === "#top" ? 0 : $(id);
    if (t === null) return;
    e.preventDefault(); closeMenu();
    lenis ? lenis.scrollTo(t, { duration: 1.6 }) : (t === 0 ? scrollTo({ top: 0, behavior: "smooth" }) : t.scrollIntoView({ behavior: "smooth" }));
  }));

  /* ---------------- mobile menu ---------------- */
  const nav = $(".nav"), menu = $(".menu"), burger = $(".nav__burger");
  function closeMenu() { nav.classList.remove("open"); menu.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); lenis && lenis.start(); }
  burger.addEventListener("click", () => {
    const open = !menu.classList.contains("open");
    nav.classList.toggle("open", open); menu.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", String(open));
    lenis && (open ? lenis.stop() : lenis.start());
  });

  /* ---------------- cursor ---------------- */
  if (!isTouch) {
    const cur = $(".cursor"), dot = $(".cursor-dot");
    const cx = gsap.quickTo(cur, "x", { duration: .5, ease: "power3" }), cy = gsap.quickTo(cur, "y", { duration: .5, ease: "power3" });
    const dx = gsap.quickTo(dot, "x", { duration: .08 }), dy = gsap.quickTo(dot, "y", { duration: .08 });
    gsap.set([cur, dot], { opacity: 0 });
    addEventListener("pointermove", (e) => { if (!cur._on) { cur._on = 1; gsap.set(cur, { x: e.clientX, y: e.clientY }); gsap.to([cur, dot], { opacity: 1, duration: .3 }); } cx(e.clientX); cy(e.clientY); dx(e.clientX); dy(e.clientY); });
    document.addEventListener("pointerover", (e) => {
      const v = e.target.closest("[data-cursor='view']"), h = e.target.closest("[data-hover], a, button");
      cur.classList.toggle("is-view", !!v); cur.classList.toggle("is-hover", !v && !!h);
      if (cur._on) dot.style.opacity = v || h ? 0 : 1;
    });
    // magnetic buttons
    $$(".magnetic").forEach((el) => {
      const mx = gsap.quickTo(el, "x", { duration: .6, ease: "elastic.out(1,.4)" }), my = gsap.quickTo(el, "y", { duration: .6, ease: "elastic.out(1,.4)" });
      el.addEventListener("pointermove", (e) => { const r = el.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * .3); my((e.clientY - r.top - r.height / 2) * .4); });
      el.addEventListener("pointerleave", () => { mx(0); my(0); });
    });
  }

  /* ---------------- hero particles ---------------- */
  const canvas = $(".hero__canvas"), ctx = canvas.getContext("2d");
  const mouse = { x: -9999, y: -9999 };
  let parts = [], W = 0, H = 0, dpr = 1, scatter = 0, heroVisible = true;
  const batImg = new Image(); batImg.src = "assets/bat.png";
  function buildParticles() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const mobile = W < 700;
    const bw = mobile ? W * .86 : Math.min(W * .44, 780), bh = bw * batImg.height / batImg.width;
    const ox = (W - bw) / 2, oy = H * (mobile ? .34 : .32) - bh / 2;
    const off = document.createElement("canvas"); off.width = Math.round(bw); off.height = Math.round(bh);
    const o = off.getContext("2d"); o.drawImage(batImg, 0, 0, off.width, off.height);
    const data = o.getImageData(0, 0, off.width, off.height).data;
    const gap = Math.max(3, Math.round(bw / (mobile ? 110 : 190)));
    const old = parts; parts = [];
    for (let y = 0; y < off.height; y += gap) for (let x = 0; x < off.width; x += gap) {
      if (data[(y * off.width + x) * 4 + 3] > 120) {
        const a = Math.random() * Math.PI * 2, prev = old[parts.length];
        parts.push({
          tx: ox + x + (Math.random() - .5) * gap * .6, ty: oy + y + (Math.random() - .5) * gap * .6,
          x: prev ? prev.x : W / 2 + Math.cos(a) * (Math.random() * W), y: prev ? prev.y : H / 2 + Math.sin(a) * (Math.random() * H),
          vx: 0, vy: 0, dx: Math.cos(a), dy: Math.sin(a), d: 200 + Math.random() * 700,
          s: Math.random() < .12 ? 2.2 : 1.3, al: .35 + Math.random() * .65, ph: Math.random() * 6.28,
        });
      }
    }
  }
  let started = false;
  function tick(t) {
    if (heroVisible && W) {
      ctx.clearRect(0, 0, W, H);
      const time = t * .001, R = W < 700 ? 70 : 130, R2 = R * R;
      ctx.fillStyle = "#f2f1ee";
      for (const p of parts) {
        const tx = p.tx + p.dx * p.d * scatter, ty = p.ty + p.dy * p.d * scatter + Math.sin(time * 1.2 + p.ph) * 1.4;
        p.vx += (tx - p.x) * .045; p.vy += (ty - p.y) * .045;
        const mx = p.x - mouse.x, my = p.y - mouse.y, d2 = mx * mx + my * my;
        if (d2 < R2) { const f = (1 - d2 / R2) * 7, d = Math.sqrt(d2) || 1; p.vx += (mx / d) * f; p.vy += (my / d) * f; }
        p.vx *= .82; p.vy *= .82; p.x += p.vx; p.y += p.vy;
        ctx.globalAlpha = p.al * (1 - scatter * .9);
        ctx.fillRect(p.x, p.y, p.s, p.s);
      }
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(tick);
  }
  batImg.onload = () => { buildParticles(); if (!started) { started = true; requestAnimationFrame(tick); } };
  let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (batImg.complete) buildParticles(); ScrollTrigger.refresh(); }, 200); });
  $(".hero").addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
  $(".hero").addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });
  ScrollTrigger.create({ trigger: ".hero", start: "top top", end: "bottom top", onUpdate: (s) => (scatter = reduced ? 0 : s.progress), onToggle: (s) => (heroVisible = s.isActive) });

  /* ---------------- preloader → intro ---------------- */
  const num = $("#loadNum"), bar = $(".loader__bar i");
  const counter = { v: 0 };
  const loadDone = new Promise((res) => (document.readyState === "complete" ? res() : addEventListener("load", res, { once: true })));
  const minTime = new Promise((res) => setTimeout(res, reduced ? 0 : 1400));
  const timeout = new Promise((res) => setTimeout(res, 4000));
  gsap.to(".loader__bat", { opacity: 1, scale: 1, duration: 1, ease: "expo.out" });
  const countTween = gsap.to(counter, { v: 90, duration: 1.6, ease: "power2.out", onUpdate: () => { num.textContent = Math.round(counter.v); bar.style.width = counter.v + "%"; } });
  Promise.race([Promise.all([loadDone, minTime]), timeout]).then(() => {
    countTween.kill();
    const tl = gsap.timeline({ onComplete: () => { $(".loader").remove(); document.body.classList.remove("is-loading"); lenis && lenis.start(); ScrollTrigger.refresh(); } });
    tl.to(counter, { v: 100, duration: .4, ease: "power1.out", onUpdate: () => { num.textContent = Math.round(counter.v); bar.style.width = counter.v + "%"; } })
      .to(".loader__bat", { scale: 1.15, opacity: 0, duration: .6, ease: "expo.in" }, "+=.05")
      .to(".loader__count", { yPercent: 100, opacity: 0, duration: .5, ease: "expo.in" }, "<")
      .to(".loader", { clipPath: "inset(0 0 100% 0)", duration: 1, ease: "expo.inOut" }, "-=.15")
      .from(".hero__title .char", { yPercent: 115, rotate: 6, duration: 1.3, ease: "expo.out", stagger: .025 }, "-=.45")
      .from(".hero__meta span, .nav > *", { opacity: 0, y: -12, duration: .9, ease: "expo.out", stagger: .06 }, "-=1.1")
      .to(".hero__sub", { opacity: 1, y: 0, duration: 1, ease: "expo.out" }, "-=.9");
  });

  /* ---------------- scroll animations ---------------- */
  // headings rise
  $$(".h2, .cta__title").forEach((h) => {
    gsap.from($$(".char", h), { yPercent: 115, rotate: 5, duration: 1.2, ease: "expo.out", stagger: .018, scrollTrigger: { trigger: h, start: "top 85%" } });
  });
  // generic reveal
  $$(".reveal").forEach((el) => {
    if (el.classList.contains("hero__sub")) return;
    gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%" } });
  });
  // manifesto words light up
  const words = $$(".manifesto__text .word");
  gsap.to(words, { opacity: 1, ease: "none", stagger: .1, scrollTrigger: { trigger: ".manifesto__text", start: "top 78%", end: "bottom 50%", scrub: true } });

  // marquee: constant drift + scroll velocity
  const mq = $(".marquee__track"); let mqX = 0, boost = 0;
  if (lenis) lenis.on("scroll", (e) => { boost = Math.min(Math.abs(e.velocity) * .6, 30) * Math.sign(e.velocity || 1); });
  gsap.ticker.add(() => {
    if (reduced) return;
    const half = mq.scrollWidth / 2;
    mqX -= 1.1 + Math.abs(boost); boost *= .92;
    if (mqX <= -half) mqX += half;
    mq.style.transform = `translate3d(${mqX}px,0,0)`;
  });

  // work: horizontal pinned scroll on desktop
  const mm = gsap.matchMedia();
  mm.add("(min-width: 901px)", () => {
    const dist = () => track.scrollWidth - innerWidth;
    gsap.to(track, {
      x: () => -dist(), ease: "none",
      scrollTrigger: { trigger: ".work__pin", start: "center center", end: () => "+=" + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: (s) => gsap.set(".work__progress i", { scaleX: s.progress }) },
    });
  });
  mm.add("(max-width: 900px)", () => {
    $$(".mbk-card").forEach((c) => gsap.from(c, { opacity: 0, y: 60, duration: 1, ease: "expo.out", scrollTrigger: { trigger: c, start: "top 88%" } }));
  });

  // services rows stagger in
  gsap.from(".svc__row", { opacity: 0, y: 40, duration: 1, ease: "expo.out", stagger: .1, scrollTrigger: { trigger: ".svc", start: "top 80%" } });

  // process cards stack
  const steps = $$(".step");
  steps.forEach((s, i) => {
    const next = steps[i + 1]; if (!next) return;
    gsap.to(s, { scale: .93, opacity: .35, ease: "none", scrollTrigger: { trigger: next, start: "top bottom", end: "top 140px", scrub: true } });
  });

  // footer wordmark parallax
  gsap.from(".footer__mark", { yPercent: 40, opacity: 0, ease: "none", scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom bottom", scrub: true } });

  /* ---------------- bat flock (mid-page) ---------------- */
  const flock = document.createElement("div");
  flock.className = "flock"; flock.setAttribute("aria-hidden", "true");
  document.body.append(flock);
  let flying = false;
  function releaseBats(dir = 1) {
    if (reduced || flying) return;
    flying = true;
    const n = innerWidth < 700 ? 9 : 16, vw = innerWidth, vh = innerHeight;
    let done = 0;
    for (let i = 0; i < n; i++) {
      const wrap = document.createElement("div"); wrap.className = "flock__bat";
      const img = document.createElement("img"); img.src = "assets/bat.png"; img.alt = "";
      wrap.append(img); flock.append(wrap);
      const size = 18 + Math.random() * (i === 0 ? 70 : 44);
      const startX = dir > 0 ? -120 - Math.random() * 300 : vw + 120 + Math.random() * 300;
      const endX = dir > 0 ? vw + 160 : -160;
      const baseY = vh * (.25 + Math.random() * .55);
      const midY = baseY - vh * (.15 + Math.random() * .3);
      gsap.set(wrap, { width: size, x: startX, y: baseY, rotate: dir > 0 ? -8 : 8, scaleX: dir });
      gsap.to(img, { scaleY: .35, duration: .09 + Math.random() * .06, repeat: -1, yoyo: true, ease: "sine.inOut" });
      gsap.to(wrap, {
        keyframes: [
          { x: (startX + endX) / 2 + (Math.random() - .5) * vw * .2, y: midY, rotate: 0, duration: 1 },
          { x: endX, y: midY - vh * (.1 + Math.random() * .4), rotate: dir > 0 ? -14 : 14, duration: 1 },
        ],
        duration: 2.2 + Math.random() * 1.6, delay: Math.random() * .7, ease: "sine.inOut",
        onComplete: () => { gsap.killTweensOf(img); wrap.remove(); if (++done === n) flying = false; },
      });
    }
  }
  ScrollTrigger.create({ trigger: ".work", start: "top 60%", onEnter: () => releaseBats(1), onEnterBack: () => releaseBats(-1) });

  /* ---------------- office clocks ---------------- */
  const clocks = $$("[data-tz]");
  const tickClock = () => clocks.forEach((c) => (c.textContent = new Date().toLocaleTimeString("en-GB", { timeZone: c.dataset.tz, hour: "2-digit", minute: "2-digit" })));
  tickClock(); setInterval(tickClock, 30000);
})();

/* reels: play only while on screen */
(() => {
  const vids = document.querySelectorAll(".reel video");
  if (!vids.length || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting) { if (v.preload === "none") v.preload = "auto"; v.play().catch(() => {}); } else v.pause();
  }), { threshold: 0.35 });
  vids.forEach((v) => io.observe(v));
})();
