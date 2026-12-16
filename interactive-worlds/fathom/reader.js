(() => {
  const spreads = window.FathomPages;
  const A = window.FathomArt;
  const $ = (id) => document.getElementById(id);
  const book = $("book"), sizer = $("book-sizer"), scroller = $("book-scroller");
  const prev = $("prev-button"), next = $("next-button");
  const drawer = $("contents-drawer"), backdrop = $("drawer-backdrop"), contentsButton = $("contents-button");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let index = 0, mobileSide = 0, zoomed = false, turning = false, toastTimer, drag = null;

  const mobile = () => innerWidth < 650;
  const currentPages = () => {
    const holder = document.createElement("div");
    holder.innerHTML = spreads[index].html;
    return [...holder.children];
  };
  const pageLabel = () => {
    if (index === 0) return "Cover";
    const pages = currentPages();
    const p = mobile() ? pages[mobileSide] : pages[0];
    const first = p?.dataset.page || spreads[index].pages.split("–")[0];
    const last = pages.at(-1)?.dataset.page || first;
    return mobile() ? `Page ${first} / 21` : `Pages ${first}–${last}`;
  };
  const depthLabel = () => {
    const d = spreads[index].depth;
    if (index === 0 || index === 1) return "SURFACE · 0 M";
    if (index === spreads.length - 1) return "CHALLENGER DEEP · 10,935 M";
    return `${spreads[index].short.toUpperCase()} · ${d.toLocaleString()} M`;
  };

  function thumbnailArt(kind) {
    const map = { squid: A.coverSquid, watch: A.watch, fish: A.migration, depth: A.depthChart, eye: A.squidEye, map: A.soundingsMap, angler: A.anglerfish, snow: A.whaleFall, snail: A.snailfish, sub: A.submersible, last: A.lastLook };
    return (map[kind] || A.migration)();
  }

  function buildNavigation() {
    $("spread-grid").innerHTML = spreads.map((s, i) => {
      const art = thumbnailArt(s.art);
      const thumbStyle = `--thumb:${s.thumb};--thumb-ink:${s.ink || "#f3ead8"}`;
      return `<button class="spread-thumb ${i === index ? "active" : ""}" type="button" data-spread="${i}" aria-label="Open ${s.title}, pages ${s.pages}">
        <div class="thumb-pages ${s.single ? "single" : ""}" style="${thumbStyle}">
          ${s.single ? `<div class="thumb-half" style="width:100%">${art}<span class="thumb-title" style="font-family:var(--sans);font-weight:900;letter-spacing:-.07em;font-size:27px;top:7%">FATHOM</span></div>` : `<div class="thumb-half"><span class="thumb-title">${s.short}</span><i class="thumb-lines"></i></div><div class="thumb-half">${art}<span class="thumb-kicker">${s.pages}</span></div>`}
        </div><div class="thumb-meta"><span class="thumb-number">${s.pages}</span><span class="thumb-name">${s.title}</span></div>
      </button>`;
    }).join("");
    $("progress-track").innerHTML = spreads.map((s, i) => `<button class="progress-tick ${i === index ? "active" : ""}" type="button" data-spread="${i}" aria-label="${s.title}" title="${s.title}"></button>`).join("");
    document.querySelectorAll("[data-spread]").forEach(button => button.addEventListener("click", () => {
      goTo(Number(button.dataset.spread));
      if (drawer.classList.contains("open")) closeContents();
    }));
  }

  function fitBook() {
    const isSingle = index === 0 || (mobile() && index > 0);
    const w = isSingle ? 600 : 1200, h = 840;
    const availableW = scroller.clientWidth - (zoomed ? 12 : 2);
    const availableH = scroller.clientHeight - (zoomed ? 12 : 2);
    let scale = Math.min(availableW / w, availableH / h, 1.04);
    if (zoomed) scale *= mobile() ? 1.7 : 1.55;
    scale = Math.max(.12, scale);
    sizer.style.width = `${w * scale}px`;
    sizer.style.height = `${h * scale}px`;
    book.style.transform = `scale(${scale})`;
  }

  function render(direction = 0) {
    const s = spreads[index];
    let pages = currentPages();
    if (mobile() && index > 0) pages = [pages[mobileSide]];
    book.className = `book ${pages.length === 1 ? "is-single" : ""}`;
    book.innerHTML = "";
    pages.forEach(p => book.appendChild(p));
    book.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => goTo(Number(button.dataset.go))));
    $("section-name").textContent = s.section;
    $("page-status").textContent = pageLabel();
    $("footer-depth").textContent = depthLabel();
    $("depth-rail-marker").style.top = `${Math.min(100, s.depth / 11000 * 100)}%`;
    $("reader-hint").innerHTML = index === 0 ? "<span>Open the issue</span><kbd>→</kbd>" : zoomed ? "<span>Drag to inspect · Z to reduce</span>" : "<span>Use arrow keys to turn</span><kbd>←</kbd><kbd>→</kbd>";
    prev.disabled = index === 0 && mobileSide === 0;
    next.disabled = index === spreads.length - 1 && (!mobile() || mobileSide === 1);
    document.querySelectorAll(".spread-thumb").forEach((el, i) => el.classList.toggle("active", i === index));
    document.querySelectorAll(".progress-tick").forEach((el, i) => el.classList.toggle("active", i === index));
    fitBook();
    scroller.scrollTo(0, 0);
    if (direction && !reduceMotion) {
      const cls = direction > 0 ? "turn-next" : "turn-prev";
      book.classList.add(cls);
      turning = true;
      setTimeout(() => { book.classList.remove(cls); turning = false; }, 500);
    }
    history.replaceState(null, "", index === 0 ? location.pathname : `#page-${currentPages()[mobile() ? mobileSide : 0].dataset.page}`);
  }

  function goTo(i, side = 0, direction = 0) {
    const previousIndex = index;
    index = Math.max(0, Math.min(spreads.length - 1, i));
    mobileSide = Math.max(0, Math.min(1, side));
    render(direction || (index >= previousIndex ? 1 : -1));
  }

  function turn(direction) {
    if (turning) return;
    if (mobile() && index > 0) {
      if (direction > 0 && mobileSide === 0) { mobileSide = 1; render(1); return; }
      if (direction < 0 && mobileSide === 1) { mobileSide = 0; render(-1); return; }
    }
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= spreads.length) return;
    if (mobile()) mobileSide = direction > 0 ? 0 : 1;
    index = nextIndex;
    render(direction);
  }

  function openContents() {
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    contentsButton.setAttribute("aria-expanded", "true");
    backdrop.hidden = false;
    setTimeout(() => drawer.querySelector(".spread-thumb.active")?.scrollIntoView({ block: "nearest" }), 100);
    $("contents-close").focus();
  }
  function closeContents() {
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    contentsButton.setAttribute("aria-expanded", "false");
    backdrop.hidden = true;
    contentsButton.focus();
  }
  function toggleZoom() {
    zoomed = !zoomed;
    scroller.classList.toggle("is-zoomed", zoomed);
    $("zoom-button").setAttribute("aria-pressed", String(zoomed));
    $("zoom-button").setAttribute("aria-label", zoomed ? "Zoom out" : "Zoom in");
    $("zoom-button").dataset.tooltip = zoomed ? "Reduce · Z" : "Zoom · Z";
    fitBook();
    render();
    showToast(zoomed ? "Close inspection · drag to pan" : "Fit to reading room");
  }
  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch { showToast("Fullscreen is unavailable in this browser"); }
  }
  function showToast(message) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 1900);
  }

  prev.addEventListener("click", () => turn(-1));
  next.addEventListener("click", () => turn(1));
  $("home-button").addEventListener("click", () => goTo(0, 0, -1));
  contentsButton.addEventListener("click", () => drawer.classList.contains("open") ? closeContents() : openContents());
  $("contents-close").addEventListener("click", closeContents);
  backdrop.addEventListener("click", closeContents);
  $("zoom-button").addEventListener("click", toggleZoom);
  $("fullscreen-button").addEventListener("click", toggleFullscreen);
  document.addEventListener("fullscreenchange", () => {
    $("fullscreen-button").setAttribute("aria-label", document.fullscreenElement ? "Exit fullscreen" : "Enter fullscreen");
    setTimeout(fitBook, 80);
  });
  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
    if (event.key === "Escape") {
      if (drawer.classList.contains("open")) closeContents();
      else if (zoomed) toggleZoom();
      return;
    }
    if (drawer.classList.contains("open")) return;
    if (event.key === "ArrowRight" || event.key === "PageDown" || event.key === " ") { event.preventDefault(); turn(1); }
    if (event.key === "ArrowLeft" || event.key === "PageUp") { event.preventDefault(); turn(-1); }
    if (event.key.toLowerCase() === "z") toggleZoom();
    if (event.key.toLowerCase() === "f") toggleFullscreen();
    if (event.key.toLowerCase() === "c") openContents();
    if (event.key === "Home") goTo(0, 0, -1);
    if (event.key === "End") goTo(spreads.length - 1, 1, 1);
  });

  let touchStart = null;
  scroller.addEventListener("pointerdown", event => {
    if (zoomed) {
      drag = { x: event.clientX, y: event.clientY, left: scroller.scrollLeft, top: scroller.scrollTop };
      scroller.setPointerCapture(event.pointerId);
    } else touchStart = { x: event.clientX, y: event.clientY };
  });
  scroller.addEventListener("pointermove", event => {
    if (!drag) return;
    scroller.scrollLeft = drag.left - (event.clientX - drag.x);
    scroller.scrollTop = drag.top - (event.clientY - drag.y);
  });
  scroller.addEventListener("pointerup", event => {
    drag = null;
    if (!touchStart) return;
    const dx = event.clientX - touchStart.x, dy = event.clientY - touchStart.y;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.3) turn(dx < 0 ? 1 : -1);
    touchStart = null;
  });
  scroller.addEventListener("pointercancel", () => { drag = null; touchStart = null; });
  addEventListener("resize", () => { mobileSide = Math.min(mobileSide, 1); render(); });
  buildNavigation();
  const match = location.hash.match(/page-(\d+)/);
  if (match) {
    const p = Number(match[1]);
    const found = spreads.findIndex(s => s.pages.split("–").map(Number).includes(p) || (s.pages.includes("–") && p >= Number(s.pages.split("–")[0]) && p <= Number(s.pages.split("–")[1])));
    if (found >= 0) { index = found; mobileSide = p % 2 === 1 ? 1 : 0; }
  }
  render();
})();
