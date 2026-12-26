/* Shutter Whisper Photography: motion and interaction.
   The page is fully readable without this file; everything here is enhancement. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const animated = !reduced && window.gsap && window.ScrollTrigger;
  const header = $(".header");
  const loader = $(".loader");

  if (animated) gsap.registerPlugin(ScrollTrigger);

  /* ---------- Menu ---------- */
  const menuBtn = $(".menu-btn");
  const setMenu = (open) => {
    header.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", open);
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.style.overflow = open ? "hidden" : "";
  };
  menuBtn.addEventListener("click", () => setMenu(!header.classList.contains("open")));
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && header.classList.contains("open")) { setMenu(false); menuBtn.focus(); }
  });
  matchMedia("(min-width: 901px)").addEventListener("change", () => setMenu(false));

  /* ---------- In-page links ---------- */
  let stageTrigger;
  const goTo = (target, smooth) => {
    // The portfolio is pinned while it opens, so land where the photos are spread out.
    const top = target.id === "portfolio" && stageTrigger
      ? stageTrigger.start + (stageTrigger.end - stageTrigger.start) * 0.9
      : target.getBoundingClientRect().top + scrollY - (target.id === "home" ? 0 : header.offsetHeight - 1);
    scrollTo({ top, behavior: smooth ? "smooth" : "instant" });
  };
  // Arriving from another page at a section, such as index.html#contact
  const arriving = location.hash.length > 1 && location.hash !== "#home" ? document.getElementById(location.hash.slice(1)) : null;
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const target = $(a.getAttribute("href"));
    if (!target) return;
    e.preventDefault();
    setMenu(false);
    if (a.dataset.type) $("#type").value = a.dataset.type;
    goTo(target, !reduced);
    history.replaceState(null, "", a.getAttribute("href"));
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.style.outline = "none";
    target.focus({ preventScroll: true });
  }));

  /* ---------- Scroll state ---------- */
  const topBtn = $(".top");
  const ring = $(".top circle");
  let last = 0;
  const onScroll = () => {
    const y = scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    header.classList.toggle("solid", y > innerHeight * 0.15);
    header.classList.toggle("away", y > innerHeight && y > last + 2 && !header.classList.contains("open"));
    topBtn.classList.toggle("show", y > innerHeight * 0.8);
    ring.style.strokeDashoffset = 1 - (max > 0 ? y / max : 0);
    last = y;
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const navLinks = $$(".nav a");
  const spy = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) navLinks.forEach((l) => l.classList.toggle("on", l.hash === "#" + en.target.id));
  }), { rootMargin: "-45% 0px -50%" });
  navLinks.forEach((l) => { const s = $(l.hash); if (s) spy.observe(s); });

  /* ---------- Hero slides: the picture changes through opening shutter slats ---------- */
  const slides = $$(".slide");
  const bars = $$(".bar");
  const pause = $(".pause");
  const HOLD = 6.5;
  let current = 0, timer, busy = false;

  const fillBar = (i) => {
    timer?.kill();
    gsap.set($$(".bar b"), { scaleX: 0 });
    timer = gsap.to($("b", bars[i]), { scaleX: 1, duration: HOLD, ease: "none", onComplete: () => show((i + 1) % slides.length) });
    if (pause.classList.contains("paused")) timer.pause();
  };
  const show = (i) => {
    if (i === current || busy) return;
    const next = slides[i], prev = slides[current];
    bars.forEach((b, n) => b.setAttribute("aria-current", n === i));
    current = i;
    if (!animated) { prev.classList.remove("on"); next.classList.add("on"); return; }
    busy = true;
    next.style.zIndex = 2; prev.style.zIndex = 1;
    gsap.set(next, { "--open": 0 });
    next.classList.add("on", "opening");
    gsap.fromTo($("img", next), { scale: 1.18 }, { scale: 1, duration: HOLD + 1.5, ease: "power2.out" });
    gsap.to(next, {
      "--open": 1, duration: 1.3, ease: "power3.inOut",
      onComplete: () => { prev.classList.remove("on"); next.classList.remove("opening"); busy = false; }
    });
    fillBar(i);
  };
  bars.forEach((b, i) => b.addEventListener("click", () => show(i)));
  pause.addEventListener("click", () => {
    const p = pause.classList.toggle("paused");
    pause.setAttribute("aria-label", p ? "Play slideshow" : "Pause slideshow");
    p ? timer?.pause() : timer?.resume();
  });
  if (!animated) pause.hidden = true;

  /* ---------- Genres strip ---------- */
  const genres = $$(".genre");
  const pickGenre = (g) => {
    if (g.classList.contains("on")) return;
    genres.forEach((x) => { x.classList.toggle("was", x.classList.contains("on")); x.classList.remove("on"); });
    g.classList.add("on");
  };
  genres.forEach((g) => ["pointerenter", "focus"].forEach((ev) => g.addEventListener(ev, () => pickGenre(g))));

  /* ---------- Service card light follows the pointer ---------- */
  $$(".card").forEach((c) => c.addEventListener("pointermove", (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty("--mx", e.clientX - r.left + "px");
    c.style.setProperty("--my", e.clientY - r.top + "px");
  }));

  /* ---------- Lightbox ---------- */
  const box = $(".lightbox"), boxImg = $("img", box), boxCap = $("figcaption", box);
  const tiles = $$(".tile");
  let at = 0;
  const load = (i, dir = 0) => {
    at = (i + tiles.length) % tiles.length;
    const img = $("img", tiles[at]);
    boxImg.src = tiles[at].dataset.full;
    boxImg.alt = img.alt;
    boxCap.textContent = tiles[at].dataset.title;
    if (animated) gsap.fromTo(boxImg, { autoAlpha: 0, x: dir * 60, filter: "blur(14px)" }, { autoAlpha: 1, x: 0, filter: "blur(0px)", duration: 0.7, ease: "power3.out" });
  };
  tiles.forEach((t, i) => t.addEventListener("click", () => { load(i); box.showModal(); document.documentElement.style.overflow = "hidden"; }));
  box.addEventListener("close", () => { document.documentElement.style.overflow = ""; });
  $(".close", box).addEventListener("click", () => box.close());
  $(".prev", box).addEventListener("click", () => load(at - 1, -1));
  $(".next", box).addEventListener("click", () => load(at + 1, 1));
  box.addEventListener("click", (e) => { if (e.target.tagName === "FIGURE") box.close(); });
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") load(at - 1, -1);
    if (e.key === "ArrowRight") load(at + 1, 1);
  });

  /* ---------- Enquiry: opens the visitor's email app with the details filled in ---------- */
  const form = $(".form");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const body = `Name: ${d.get("name")}\nSession: ${d.get("type")}\nDate: ${d.get("date") || "Not decided yet"}\n\n${d.get("message")}`;
    location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(d.get("type") + " enquiry")}&body=${encodeURIComponent(body)}`;
  });

  $(".year").textContent = new Date().getFullYear();

  if (!animated) { loader.remove(); return; }

  /* ====================================================================
     Motion
     ==================================================================== */

  // Split a heading into letters while keeping it whole for screen readers.
  const split = (el) => {
    const lines = $$(".line", el);
    const label = (lines.length ? lines.map((l) => l.textContent) : [el.textContent]).join(" ").replace(/\s+/g, " ").trim();
    el.setAttribute("aria-label", label);
    (lines.length ? lines : [el]).forEach((node) => {
      const words = node.textContent.trim().split(/\s+/);
      node.textContent = "";
      words.forEach((w, i) => {
        const word = document.createElement("span");
        word.className = "word";
        word.setAttribute("aria-hidden", "true");
        [...w].forEach((ch) => { const c = document.createElement("span"); c.className = "char"; c.textContent = ch; word.append(c); });
        node.append(word);
        if (i < words.length - 1) node.append(" ");
      });
    });
    return $$(".char", el);
  };
  const BLUR = { opacity: 0, filter: "blur(16px)", x: -14 };
  const SHARP = { opacity: 1, filter: "blur(0px)", x: 0, duration: 0.9, ease: "power2.out", stagger: 0.035 };

  /* Hero */
  const heroChars = split($(".hero h1"));
  gsap.set(heroChars, BLUR);
  gsap.set(".hero .lead, .hero .btn, .hero-ui", { opacity: 0, y: 24 });
  const intro = () => {
    gsap.fromTo($("img", slides[0]), { scale: 1.3 }, { scale: 1, duration: 3.2, ease: "power3.out" });
    gsap.to(heroChars, { ...SHARP, delay: 0.35 });
    gsap.to(".hero .lead, .hero .btn, .hero-ui", { opacity: 1, y: 0, duration: 1, stagger: 0.12, delay: 0.9, ease: "power3.out" });
    fillBar(0);
  };

  /* Loader: a real iris. Each blade is a triangle whose inner edge sits on the opening. */
  const canvas = $("canvas", loader), ctx = canvas.getContext("2d");
  const BLADES = 9;
  const iris = { r: 0, turn: 0 };
  let W, H;
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const drawIris = () => {
    const L = Math.hypot(W, H) * 1.6, step = (Math.PI * 2) / BLADES;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(iris.turn);
    const half = iris.r * Math.tan(step / 2);
    for (let i = 0; i < BLADES; i++) {
      const a = i * step, n = [Math.cos(a), Math.sin(a)], t = [-n[1], n[0]];
      const p = [Math.cos(a - step), Math.sin(a - step)], pt = [-p[1], p[0]];
      const vx = n[0] * iris.r - t[0] * half, vy = n[1] * iris.r - t[1] * half;
      ctx.beginPath();
      ctx.moveTo(vx, vy);
      ctx.lineTo(vx + pt[0] * L, vy + pt[1] * L);
      ctx.lineTo(vx + t[0] * L, vy + t[1] * L);
      ctx.closePath();
      const s = 23 + Math.round(6 * Math.sin(a * 2 + 0.6));
      ctx.fillStyle = `rgb(${s},${s},${s})`;
      ctx.fill();
      ctx.strokeStyle = "#3d3d3d";
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
    ctx.restore();
  };
  size(); drawIris();
  loader.classList.add("drawn");
  addEventListener("resize", () => { if (loader.isConnected) { size(); drawIris(); } });

  const first = $("img", slides[0]);
  const ready = Promise.race([
    Promise.all([first.decode().catch(() => {}), document.fonts?.ready]),
    new Promise((r) => setTimeout(r, 3000))
  ]);
  if (arriving) {
    // Someone heading for a section should not sit through the opening.
    clearTimeout(window.__loaderFallback);
    loader.remove();
    intro();
  }
  const breathe = gsap.to(iris, { turn: 0.5, duration: 3, ease: "power1.out", onUpdate: drawIris });
  ready.then(() => {
    breathe.kill();
    if (arriving) return;
    clearTimeout(window.__loaderFallback);
    gsap.timeline({ onUpdate: drawIris, onComplete: () => loader.remove() })
      .to($("p", loader), { opacity: 0, duration: 0.3 }, 0)
      .to(iris, { r: () => Math.min(W, H) * 0.13, turn: "+=0.6", duration: 0.7, ease: "power3.out" }, 0)
      .to(iris, { r: () => Math.hypot(W, H) * 0.56, turn: "+=1.1", duration: 1.15, ease: "power3.in" }, 0.75)
      .add(intro, 1.15);
  });
  /* Hero parallax */
  gsap.to(".slides", { yPercent: 14, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  gsap.to(".hero > .wrap", { yPercent: -35, opacity: 0, ease: "none", scrollTrigger: { trigger: ".hero", start: "35% top", end: "bottom top", scrub: true } });

  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (finePointer) {
    const sx = gsap.quickTo(".slides", "x", { duration: 1.2, ease: "power3" });
    const sy = gsap.quickTo(".slides", "y", { duration: 1.2, ease: "power3" });
    $(".hero").addEventListener("pointermove", (e) => {
      sx((e.clientX / innerWidth - 0.5) * innerWidth * -0.025);
      sy((e.clientY / innerHeight - 0.5) * innerHeight * -0.025);
    });
    const cursor = $(".cursor");
    const cx = gsap.quickTo(cursor, "x", { duration: 0.35, ease: "power3" });
    const cy = gsap.quickTo(cursor, "y", { duration: 0.35, ease: "power3" });
    addEventListener("pointermove", (e) => {
      cursor.style.opacity = 1;
      cx(e.clientX); cy(e.clientY);
      const el = e.target.closest?.(".tile, a, button, input, select, textarea");
      cursor.classList.toggle("view", !!el?.matches(".tile"));
      cursor.classList.toggle("link", !!el && !el.matches(".tile"));
    });
    document.documentElement.addEventListener("pointerleave", () => { cursor.style.opacity = 0; });
  }

  /* Portfolio: a stack of prints that spreads across the table as you scroll */
  const stage = $(".stage");
  // Take over the CSS placement so the start and end poses are both explicit.
  const restAngle = tiles.map((t) => parseFloat(getComputedStyle(t).getPropertyValue("--r")) || 0);
  tiles.forEach((t) => { t.style.translate = "none"; t.style.rotate = "none"; });
  const toCentre = {
    x: (i, t) => stage.clientWidth / 2 - (t.offsetLeft + t.offsetWidth / 2),
    y: (i, t) => stage.clientHeight / 2 - t.offsetTop
  };
  const titleChars = split($(".stage-title h2"));
  const spread = gsap.timeline({
    defaults: { ease: "power2.inOut" },
    scrollTrigger: { trigger: stage, start: "top top", end: "+=130%", pin: true, scrub: 0.8, invalidateOnRefresh: true }
  });
  spread
    .fromTo(tiles,
      { x: toCentre.x, y: toCentre.y, yPercent: -50, rotation: (i) => [-9, 7, -4, 12, 3, -12, 6, -2][i % 8], scale: 1.15 },
      { x: 0, y: 0, yPercent: -50, rotation: (i) => restAngle[i], scale: 1, duration: 1, stagger: { each: 0.06, from: "end" } }, 0)
    .fromTo(titleChars, { opacity: 0, filter: "blur(18px)", scale: 0.8 }, { opacity: 1, filter: "blur(0px)", scale: 1, stagger: 0.03, duration: 0.45 }, 0.55)
    .fromTo(".stage-title p, .stage-title .btn", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.35, stagger: 0.08 }, 0.95)
    .to({}, { duration: 0.35 });
  stageTrigger = spread.scrollTrigger;
  // The stack rises into place before it is pinned.
  gsap.from(".tile span", { opacity: 0, y: 140, duration: 1, stagger: 0.05, ease: "power3.out", clearProps: "all", scrollTrigger: { trigger: stage, start: "top 65%" } });

  /* Headings, copy and cards. Created in page order so pinning is measured correctly. */
  $$("main h2").filter((h) => !h.closest(".stage")).forEach((h) => {
    const chars = split(h);
    gsap.set(chars, BLUR);
    ScrollTrigger.create({ trigger: h, start: "top 85%", once: true, onEnter: () => gsap.to(chars, SHARP) });
  });
  $$("[data-rise]").forEach((group) => {
    const items = group.dataset.rise === "self" ? [group] : [...group.children];
    gsap.from(items, { opacity: 0, y: 60, duration: 1.1, stagger: 0.12, ease: "power3.out", clearProps: "opacity,transform", scrollTrigger: { trigger: group, start: "top 82%", once: true } });
  });

  /* Service icons draw themselves */
  $$(".card svg").forEach((svg) => {
    const parts = $$("path, circle, rect", svg);
    parts.forEach((p) => { const n = p.getTotalLength(); p.style.strokeDasharray = n; p.style.strokeDashoffset = n; });
    gsap.to(parts, { strokeDashoffset: 0, duration: 1.6, stagger: 0.12, delay: 0.3, ease: "power2.inOut", scrollTrigger: { trigger: svg, start: "top 85%", once: true } });
  });

  /* About photo: two shutter curtains, then a slow drift */
  gsap.fromTo(".about .frame", { clipPath: "inset(50% 0% 50% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: "power4.inOut", scrollTrigger: { trigger: ".about .wrap", start: "top 70%", once: true } });
  gsap.fromTo(".about .frame img", { yPercent: 0 }, { yPercent: -13, ease: "none", scrollTrigger: { trigger: ".about", start: "top bottom", end: "bottom top", scrub: true } });
  gsap.fromTo(".contact-bg", { yPercent: -8 }, { yPercent: 8, ease: "none", scrollTrigger: { trigger: ".contact", start: "top bottom", end: "bottom top", scrub: true } });

  /* Process numbers light up as you reach them */
  $$(".num").forEach((n, i) => ScrollTrigger.create({
    trigger: n, start: `top ${70 - i * 6}%`,
    onEnter: () => gsap.to(n, { color: "#ffffff", duration: 0.6 }),
    onLeaveBack: () => gsap.to(n, { color: "#333333", duration: 0.6 })
  }));

  /* Marquee speeds up and leans with the scroll */
  const track = $(".marquee div");
  const list = $("ul", track);
  for (let i = 0; i < 3; i++) { const c = list.cloneNode(true); c.setAttribute("aria-hidden", "true"); track.append(c); }
  const loop = gsap.to(track, { xPercent: -25, duration: 26, ease: "none", repeat: -1 });
  ScrollTrigger.create({
    trigger: ".marquee", start: "top bottom", end: "bottom top",
    onUpdate: (s) => {
      gsap.to(loop, { timeScale: 1 + Math.min(Math.abs(s.getVelocity()) / 500, 5), duration: 0.2, overwrite: true });
      gsap.to(loop, { timeScale: 1, duration: 1.2, delay: 0.25 });
    }
  });

  addEventListener("load", () => {
    ScrollTrigger.refresh();
    // The pinned portfolio makes the page taller, so the browser's own jump lands short.
    if (arriving) goTo(arriving, false);
  });
})();
