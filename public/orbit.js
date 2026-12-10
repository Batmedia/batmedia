/* orbit: viewer stands inside a ring of reels; front reel plays with sound once enabled */
(() => {
  const sec = document.getElementById("showreel");
  if (!sec) return;
  const stage = sec.querySelector(".orbit__stage"), ring = sec.querySelector(".orbit__ring");
  const cards = [...ring.querySelectorAll(".orbit__card")], vids = cards.map((c) => c.querySelector("video"));
  const btn = sec.querySelector(".orbit__sound"), now = sec.querySelector(".orbit__now b");
  const N = cards.length, step = 360 / N;
  let W, R, P, angle = 0, vel = 0, drag = null, inView = false, sound = false, front = -1, last = performance.now();
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function layout() {
    const vw = innerWidth;
    W = vw < 700 ? Math.min(220, vw * .55) : Math.min(280, Math.max(220, vw * .145));
    R = (N * (W + W * .16)) / (2 * Math.PI);
    P = R * 1.32;
    stage.style.setProperty("--w", W + "px");
    stage.style.setProperty("--p", P + "px");
    cards.forEach((c, i) => { c.style.transform = `rotateY(${i * step}deg) translateZ(${-R}px)`; });
  }
  function scrollAngle() {
    const r = sec.getBoundingClientRect(), t = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
    return t * 360;
  }
  function pickFront(total) {
    let best = 0, bd = 999;
    cards.forEach((c, i) => { let d = (((i * step - total) % 360) + 540) % 360 - 180; d = Math.abs(d); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function setFront(i) {
    if (i === front) return;
    front = i;
    cards.forEach((c, k) => c.classList.toggle("is-front", k === i));
    vids.forEach((v, k) => { v.muted = !(sound && k === i); });
    if (sound) { try { vids[i].currentTime = 0; } catch (e) {} vids[i].play().catch(() => {}); }
    now.textContent = cards[i].dataset.title || "";
  }
  function tick(t) {
    const dt = Math.min(50, t - last); last = t;
    if (inView) {
      if (!drag) { angle += (reduce ? 0 : 0.006 * dt) + vel; vel *= 0.94; }
      const total = angle + scrollAngle();
      ring.style.transform = `translateZ(${P}px) rotateY(${-total}deg)`;
      setFront(pickFront(total));
    }
    requestAnimationFrame(tick);
  }
  stage.addEventListener("pointerdown", (e) => { if (e.target.closest(".orbit__sound")) return; drag = { x: e.clientX, a: angle, lx: e.clientX }; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener("pointermove", (e) => { if (!drag) return; angle = drag.a - (e.clientX - drag.x) * 0.15; vel = -(e.clientX - drag.lx) * 0.15; drag.lx = e.clientX; });
  const end = () => { drag = null; };
  stage.addEventListener("pointerup", end); stage.addEventListener("pointercancel", end);
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    sound = !sound;
    btn.setAttribute("aria-pressed", String(sound));
    btn.querySelector("em").textContent = sound ? "Sound on" : "Turn sound on";
    vids.forEach((v, k) => { v.muted = !(sound && k === front); });
    if (sound && front >= 0) vids[front].play().catch(() => {});
  });
  new IntersectionObserver((es) => es.forEach((e) => {
    inView = e.isIntersecting;
    vids.forEach((v) => { if (inView) { if (v.preload === "none") v.preload = "auto"; v.play().catch(() => {}); } else v.pause(); });
  }), { threshold: 0.05 }).observe(stage);
  addEventListener("resize", layout);
  layout(); requestAnimationFrame(tick);
})();
