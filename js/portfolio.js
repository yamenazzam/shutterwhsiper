/* Shutter Whisper Photography: full portfolio page.
   Without this file every photo is still listed and opens as a plain link. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const header = $(".header"), menuBtn = $(".menu-btn"), tabs = $(".tabs"), gallery = $("#gallery");
  const folders = $$(".folder"), tabLinks = $$(".tabs a");

  /* ---------- Menu ---------- */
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

  /* ---------- Collections: show all, or one folder at a time ---------- */
  let shown = "all";
  const mark = (id) => tabLinks.forEach((a) => {
    const on = a.dataset.show === id;
    if (on && !a.classList.contains("on")) {
      const ul = a.closest("ul");
      ul.scrollTo({ left: a.offsetLeft - (ul.clientWidth - a.offsetWidth) / 2, behavior: reduced ? "auto" : "smooth" });
    }
    a.classList.toggle("on", on);
    on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
  });
  const show = (id) => {
    shown = id;
    folders.forEach((f) => { f.hidden = id !== "all" && f.id !== id; });
    mark(id);
  };
  const jumpTo = (el, smooth) => {
    const by = el.getBoundingClientRect().top - (el === gallery ? 0 : tabs.offsetHeight + 24);
    // Gliding past hundreds of photos would load every one of them first, so long trips are instant.
    const glide = smooth && !reduced && Math.abs(by) < innerHeight * 2;
    scrollTo({ top: scrollY + by, behavior: glide ? "smooth" : "instant" });
  };
  // The address decides what is shown, so links, refresh and the back button all agree.
  const route = (place) => {
    const el = location.hash && document.getElementById(location.hash.slice(1));
    const folder = el && el.closest(".folder");
    if (!folder) { show("all"); if (el === gallery && place !== false) jumpTo(gallery); return; }
    show(folder.id);
    if (place !== false) jumpTo(el === folder ? gallery : el);
  };
  $$("[data-show]").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    history.pushState(null, "", a.getAttribute("href"));
    show(a.dataset.show);
    jumpTo(gallery, a.closest(".covers"));
  }));
  $$(".jump a").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    const target = $(a.getAttribute("href"));
    history.pushState(null, "", a.getAttribute("href"));
    show(target.closest(".folder").id);
    jumpTo(target, true);
  }));
  $(".top").addEventListener("click", (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }); });
  addEventListener("popstate", () => route());
  history.scrollRestoration = "auto";

  /* While everything is shown, the tabs follow the scroll */
  const follow = () => {
    if (shown !== "all") return;
    const now = folders.filter((f) => f.getBoundingClientRect().top < innerHeight * 0.4).pop();
    mark(now ? now.id : "all");
  };

  /* ---------- Photos develop as they arrive ---------- */
  $$(".shots img").forEach((img) => {
    const done = () => img.classList.add("in");
    if (img.complete && img.naturalWidth) done();
    else {
      img.addEventListener("load", done, { once: true });
      // A dropped connection gets one more try before the photo is given up on.
      img.addEventListener("error", () => {
        img.addEventListener("error", done, { once: true });
        setTimeout(() => { img.src = img.src.split("?")[0] + "?retry"; }, 1200);
      }, { once: true });
    }
  });

  /* ---------- Scroll state ---------- */
  const topBtn = $(".top"), ring = $(".top circle");
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    header.classList.toggle("solid", scrollY > 40);
    // The tabs take the header's place once they reach the top.
    header.classList.toggle("away", gallery.getBoundingClientRect().top < header.offsetHeight && !header.classList.contains("open"));
    topBtn.classList.toggle("show", scrollY > innerHeight * 0.8);
    ring.style.strokeDashoffset = 1 - (max > 0 ? scrollY / max : 0);
  };
  let point = null, aim = () => {};
  addEventListener("scroll", () => { onScroll(); follow(); if (point) aim(document.elementFromPoint(...point)); }, { passive: true });

  /* ---------- Photo viewer: moves through whatever is on show ---------- */
  const box = $(".lightbox"), boxImg = $("img", box), boxCap = $("figcaption", box);
  let set = [], at = 0;
  const load = (i, dir = 0) => {
    at = (i + set.length) % set.length;
    const a = set[at], folder = a.closest(".folder"), thumb = $("img", a);
    boxImg.src = a.href;
    boxImg.alt = thumb.alt;
    boxImg.style.backgroundImage = `url("${thumb.src}")`;
    boxCap.textContent = `${$("h2", folder).textContent}, ${at + 1} of ${set.length}`;
    if (!reduced) boxImg.animate([{ opacity: 0, transform: `translateX(${dir * 60}px)`, filter: "blur(14px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], { duration: 450, easing: "cubic-bezier(.2,.7,.1,1)" });
    [1, -1].forEach((d) => { new Image().src = set[(at + d + set.length) % set.length].href; });
  };
  gallery.addEventListener("click", (e) => {
    const a = e.target.closest(".shots a");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    set = $$(".shots a", a.closest(".folder"));
    load(set.indexOf(a));
    box.showModal();
    document.documentElement.style.overflow = "hidden";
  });
  box.addEventListener("close", () => {
    document.documentElement.style.overflow = "";
    set[at].focus({ preventScroll: true });
    set[at].scrollIntoView({ block: "nearest" });
  });
  $(".close", box).addEventListener("click", () => box.close());
  $(".prev", box).addEventListener("click", () => load(at - 1, -1));
  $(".next", box).addEventListener("click", () => load(at + 1, 1));
  box.addEventListener("click", (e) => { if (e.target.tagName === "FIGURE") box.close(); });
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") load(at - 1, -1);
    if (e.key === "ArrowRight") load(at + 1, 1);
  });
  let startX = null;
  box.addEventListener("touchstart", (e) => { startX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  box.addEventListener("touchend", (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) load(at + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    startX = null;
  });

  /* ---------- Cursor ---------- */
  if (!reduced && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const cursor = $(".cursor");
    aim = (target) => {
      const el = target?.closest?.("a, button");
      cursor.classList.toggle("view", !!el?.matches(".shots a"));
      cursor.classList.toggle("link", !!el && !el.matches(".shots a"));
    };
    addEventListener("pointermove", (e) => {
      point = [e.clientX, e.clientY];
      cursor.style.opacity = 1;
      cursor.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
      aim(e.target);
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => { cursor.style.opacity = 0; });
  }

  /* ---------- Title pulls into focus, letter by letter ---------- */
  const h1 = $("h1");
  if (!reduced) {
    const text = h1.textContent;
    h1.setAttribute("aria-label", text);
    h1.innerHTML = [...text].map((c, i) => `<span class="focus" aria-hidden="true" style="--i:${i}">${c}</span>`).join("");
  }
  $(".year").textContent = new Date().getFullYear();
  if (location.hash) {
    // After a refresh or the back button, the browser puts the visitor back where they were.
    const returning = ["reload", "back_forward"].includes(performance.getEntriesByType("navigation")[0]?.type);
    route(!returning);
    if (!returning) {
      // Fonts can shift the page while it loads, so settle once, unless the visitor is already moving.
      let moved = false;
      ["wheel", "touchstart", "pointerdown", "keydown"].forEach((ev) => addEventListener(ev, () => { moved = true; }, { once: true, passive: true }));
      document.fonts?.ready.then(() => { if (!moved) route(); });
    }
  }
  onScroll();
})();
