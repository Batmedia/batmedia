/* Bat Media — service detail pages */
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouch = matchMedia("(hover: none), (pointer: coarse)").matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  if (reduced) document.documentElement.classList.add("reduced");
  const yr = $("#yr"); if (yr) yr.textContent = new Date().getFullYear();

  /* reels: play only while on screen */
  const vids = $$(".reel video, .mreel video, .mfeat video");
  if (vids.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting) { if (v.preload === "none") v.preload = "auto"; v.play().catch(() => {}); } else v.pause();
    }), { threshold: 0.35 });
    vids.forEach((v) => io.observe(v));
  }

  /* featured motion reel: sound toggle (starts muted) */
  $$(".mfeat").forEach((f) => {
    const v = $("video", f), b = $(".mfeat__sound", f);
    if (!v || !b) return;
    const toggle = () => {
      v.muted = !v.muted;
      b.setAttribute("aria-pressed", String(!v.muted));
      b.setAttribute("aria-label", v.muted ? "Turn sound on" : "Turn sound off");
      if (!v.muted) { if (v.preload === "none") v.preload = "auto"; v.play().catch(() => {}); }
    };
    b.addEventListener("click", (e) => { e.stopPropagation(); toggle(); });
    v.addEventListener("click", toggle);
  });

  /* mobile menu (works without GSAP) */
  const nav = $(".nav"), menu = $(".menu"), burger = $(".nav__burger");
  let lenis = null;
  function closeMenu() { nav.classList.remove("open"); menu.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); lenis && lenis.start(); }
  burger.addEventListener("click", () => {
    const open = !menu.classList.contains("open");
    nav.classList.toggle("open", open); menu.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", String(open));
    lenis && (open ? lenis.stop() : lenis.start());
  });
  $$(".menu a").forEach((a) => a.addEventListener("click", closeMenu));

  /* split heading chars */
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

  if (!window.gsap) { $$(".reveal").forEach((r) => { r.style.opacity = 1; r.style.transform = "none"; }); return; }
  $$(".split").forEach(splitChars);
  $$(".h2 .word, .cta__title .word, .phero__title .word").forEach((w) => {
    w.style.overflow = "hidden"; w.style.verticalAlign = "top"; w.style.padding = "0 .06em .1em"; w.style.margin = "0 -.06em -.1em";
  });
  gsap.registerPlugin(ScrollTrigger);

  /* smooth scroll */
  if (!reduced && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href"); const t = id === "#top" ? 0 : $(id);
    if (t === null) return;
    e.preventDefault(); closeMenu();
    lenis ? lenis.scrollTo(t, { duration: 1.6 }) : (t === 0 ? scrollTo({ top: 0, behavior: "smooth" }) : t.scrollIntoView({ behavior: "smooth" }));
  }));
  // FAQ open/close refreshes scroll positions
  $$(".faq details").forEach((d) => d.addEventListener("toggle", () => ScrollTrigger.refresh()));

  /* cursor + magnetic */
  if (!isTouch) {
    const cur = $(".cursor"), dot = $(".cursor-dot");
    const cx = gsap.quickTo(cur, "x", { duration: .5, ease: "power3" }), cy = gsap.quickTo(cur, "y", { duration: .5, ease: "power3" });
    const dx = gsap.quickTo(dot, "x", { duration: .08 }), dy = gsap.quickTo(dot, "y", { duration: .08 });
    gsap.set([cur, dot], { opacity: 0 });
    addEventListener("pointermove", (e) => { if (!cur._on) { cur._on = 1; gsap.set(cur, { x: e.clientX, y: e.clientY }); gsap.to([cur, dot], { opacity: 1, duration: .3 }); } cx(e.clientX); cy(e.clientY); dx(e.clientX); dy(e.clientY); });
    document.addEventListener("pointerover", (e) => {
      const v = e.target.closest("[data-cursor='view']"), h = e.target.closest("[data-hover], a, button, summary");
      cur.classList.toggle("is-view", !!v); cur.classList.toggle("is-hover", !v && !!h);
      if (cur._on) dot.style.opacity = v || h ? 0 : 1;
    });
    $$(".magnetic").forEach((el) => {
      const mx = gsap.quickTo(el, "x", { duration: .6, ease: "elastic.out(1,.4)" }), my = gsap.quickTo(el, "y", { duration: .6, ease: "elastic.out(1,.4)" });
      el.addEventListener("pointermove", (e) => { const r = el.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * .3); my((e.clientY - r.top - r.height / 2) * .4); });
      el.addEventListener("pointerleave", () => { mx(0); my(0); });
    });
  }

  /* intro */
  gsap.from(".phero__title .char", { yPercent: 115, rotate: 6, duration: 1.3, ease: "expo.out", stagger: .025, delay: .1 });
  gsap.from(".phero__meta > *, .nav > *", { opacity: 0, y: -12, duration: .9, ease: "expo.out", stagger: .06 });
  gsap.from(".phero__num", { opacity: 0, x: 60, duration: 1.6, ease: "expo.out" });

  /* scroll animations */
  $$(".h2, .cta__title").forEach((h) => {
    gsap.from($$(".char", h), { yPercent: 115, rotate: 5, duration: 1.2, ease: "expo.out", stagger: .018, scrollTrigger: { trigger: h, start: "top 85%" } });
  });
  $$(".reveal").forEach((el) => {
    gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 92%" } });
  });
  $$(".incl, .svc, .faq, .preels, .pwork, .motion__row").forEach((list) => {
    gsap.from([...list.children], { opacity: 0, y: 40, duration: 1, ease: "expo.out", stagger: .08, scrollTrigger: { trigger: list, start: "top 82%" } });
  });
  const steps = $$(".step");
  steps.forEach((s, i) => {
    const next = steps[i + 1]; if (!next) return;
    gsap.to(s, { scale: .93, opacity: .35, ease: "none", scrollTrigger: { trigger: next, start: "top bottom", end: "top 140px", scrub: true } });
  });
  // website cards: hover to auto-scroll the live screenshot
  $$(".card").forEach((card) => {
    const img = $(".card__tall", card), screen = $(".card__screen", card);
    if (!img) return;
    let tw;
    card.addEventListener("pointerenter", () => {
      const d = img.offsetHeight - screen.offsetHeight; if (d <= 0) return;
      tw && tw.kill(); tw = gsap.to(img, { y: -d, duration: d / 420, ease: "none" });
    });
    card.addEventListener("pointerleave", () => { tw && tw.kill(); tw = gsap.to(img, { y: 0, duration: 1, ease: "expo.out" }); });
  });
  gsap.from(".footer__mark", { yPercent: 40, opacity: 0, ease: "none", scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom bottom", scrub: true } });
  addEventListener("load", () => ScrollTrigger.refresh());
})();
