/* ========= CONFIG ========= */
const WHATSAPP_NUMBER = "5491140751630";

const PDF_CANDIDATES = ["./catalogo-impac2.pdf", "./catalogo.pdf"];
const DATA_PRODUCTS = "./data/products.json";
const DATA_PAGES = "./data/pages.json";

/* ========= HOME IMAGES (LOCAL) ========= */
const HOME_USE_IMAGES = {
  tapiceria: "./assets/home/tapiceria.jpeg",
  cortinas: "./assets/home/cortinas.jpeg",
  marroquineria: "./assets/home/marroquineria.jpeg",
};

/* ========= PERF: SEARCH INDEX ========= */
let SEARCH_INDEX = new Map();
function buildSearchIndex() {
  SEARCH_INDEX = new Map();
  for (const p of DB.products || []) {
    const variants = normalizeVariants(p);
    const blob = [
      p.name,
      p.category,
      p.desc,
      ...(p.uses || []),
      ...(p.colors || []),
      ...(variants.map((v) => v.name) || []),
      p.comp || "",
      p.width || "",
      p.tag || "",
    ]
      .join(" ")
      .toLowerCase();
    SEARCH_INDEX.set(p.id, blob);
  }
}

/* ========= PERF: RAF + DEBOUNCE ========= */
function rafRender() {
  cancelAnimationFrame(rafRender._id);
  rafRender._id = requestAnimationFrame(render);
}
function debounce(fn, ms = 140) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

/* ========= STATE ========= */
let DB = { categories: ["Todo"], products: [] };
let PAGES = [];
let currentView = "revista";
let currentCat = "Todo";
let query = "";
let basket = loadBasket();

let modalState = {
  productId: null,
  selectedVariantId: null,
  selectedVariantName: null,
  selectedVariantImg: null,
};

/* ========= DOM ========= */
const $ = (id) => document.getElementById(id);

const drawer = $("drawer");
const btnMenu = $("btnMenu");
const btnClose = $("btnClose");
const navItems = Array.from(document.querySelectorAll(".nav__item[data-view]"));

const btnHome = $("btnHome");
const btnCategories = $("btnCategories");
const searchInput = $("searchInput");
const clearSearch = $("clearSearch");
const btnDownload = $("btnDownload");
const menuDownload = $("menuDownload");
const btnWhatsApp = $("btnWhatsApp");

const pageCanvas = $("pageCanvas");
const hotspotsEl = $("hotspots");

const productModal = $("productModal");
const mClose = $("mClose");
const mTitle = $("mTitle");
const mSub = $("mSub");
const mSpecs = $("mSpecs");
const mColors = $("mColors");
const mHeroWrap = $("mHeroWrap");
const mHeroName = $("mHeroName");
const btnAdd = $("btnAdd");
const btnAsk = $("btnAsk");

// carrito dentro del modal de producto
const mCart = $("mCart");
const mCartCount = $("mCartCount");

const basketModal = $("basketModal");
const btnBasket = $("btnBasket");
const basketCount = $("basketCount");
const bClose = $("bClose");
const basketList = $("basketList");
const bClear = $("bClear");
const bSend = $("bSend");

const pdfViewer = $("pdfViewer");
const pdfFrame = $("pdfFrame");
const btnClosePdf = $("btnClosePdf");

const toast = $("toast");

/* ========= TOPBAR HEIGHT (MOBILE FIX) ========= */
function syncTopbarHeight() {
  const topbar = document.querySelector(".topbar");
  if (!topbar) return;
  const h = Math.ceil(topbar.getBoundingClientRect().height);
  document.documentElement.style.setProperty("--topbar-h", `${h}px`);
}

/* ========= DIALOG BACKDROP CLICK ========= */
function enableDialogBackdropClose(dialog) {
  if (!dialog) return;

  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });

  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    dialog.close();
  });
}

/* ========= Animación “pop” ========= */
function popBtn(el) {
  if (!el) return;
  el.classList.remove("iconbtn-pop");
  void el.offsetWidth;
  el.classList.add("iconbtn-pop");
  setTimeout(() => el.classList.remove("iconbtn-pop"), 280);
}

/* ========= PUSH/FX al sumar ========= */
function pushBasketFX(btnEl) {
  try { if (navigator.vibrate) navigator.vibrate(25); } catch {}

  // contadores (topbar + modal)
  if (basketCount) {
    basketCount.classList.remove("is-boom");
    void basketCount.offsetWidth;
    basketCount.classList.add("is-boom");
    setTimeout(() => basketCount.classList.remove("is-boom"), 520);
  }
  if (mCartCount) {
    mCartCount.classList.remove("is-boom");
    void mCartCount.offsetWidth;
    mCartCount.classList.add("is-boom");
    setTimeout(() => mCartCount.classList.remove("is-boom"), 520);
  }

  // botones carrito (topbar + modal)
  if (btnBasket) {
    btnBasket.classList.remove("is-push");
    void btnBasket.offsetWidth;
    btnBasket.classList.add("is-push");
    setTimeout(() => btnBasket.classList.remove("is-push"), 650);
  }
  if (mCart) {
    mCart.classList.remove("is-push");
    void mCart.offsetWidth;
    mCart.classList.add("is-push");
    setTimeout(() => mCart.classList.remove("is-push"), 650);
  }

  // pop botón que tocaste
  if (btnEl) {
    btnEl.classList.remove("btn-pop");
    void btnEl.offsetWidth;
    btnEl.classList.add("btn-pop");
    setTimeout(() => btnEl.classList.remove("btn-pop"), 380);
  }

  // burbuja voladora
  try {
    const fromEl = btnEl || btnAdd;
    if (!fromEl) return;

    const modalOpen = !!(productModal && productModal.open === true);
    const target = modalOpen && mCart ? mCart : btnBasket;
    if (!target) return;

    const a = fromEl.getBoundingClientRect();
    const b = target.getBoundingClientRect();

    const startX = a.left + a.width / 2;
    const startY = a.top + a.height / 2;
    const endX = b.left + b.width / 2;
    const endY = b.top + b.height / 2;

    const dot = document.createElement("div");
    dot.className = "fly-dot";
    dot.style.left = `${startX - 7}px`;
    dot.style.top = `${startY - 7}px`;
    document.body.appendChild(dot);

    const dx = endX - startX;
    const dy = endY - startY;

    dot.animate(
      [
        { transform: "translate(0,0) scale(1)", opacity: 1 },
        { transform: `translate(${dx * 0.7}px, ${dy * 0.7}px) scale(1.1)`, opacity: 1, offset: 0.7 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.4)`, opacity: 0.15 },
      ],
      { duration: 520, easing: "cubic-bezier(.2,.8,.2,1)" }
    ).onfinish = () => dot.remove();
  } catch {}
}

/* ========= MOTION PACK ========= */
let REVEAL_OBSERVER = null;

function initRevealObserver() {
  if (REVEAL_OBSERVER) REVEAL_OBSERVER.disconnect();

  REVEAL_OBSERVER = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          REVEAL_OBSERVER.unobserve(e.target);
        }
      }
    },
    { root: null, threshold: 0.12, rootMargin: "0px 0px -10% 0px" }
  );

  document.querySelectorAll(".reveal").forEach((el) => REVEAL_OBSERVER.observe(el));
}

function applyReveal(container = document) {
  container.querySelectorAll(".product, .fcard, .card, .usebtn").forEach((el, i) => {
    if (!el.classList.contains("reveal")) el.classList.add("reveal");

    const d = (i % 5) + 1;
    el.classList.add("reveal--fast", `reveal--delay-${d}`);
  });

  initRevealObserver();
}

function viewTransitionRender(renderFn) {
  if (!hotspotsEl) return renderFn();

  hotspotsEl.classList.add("is-fading");

  requestAnimationFrame(() => {
    renderFn();
    applyReveal(hotspotsEl);
    requestAnimationFrame(() => hotspotsEl.classList.remove("is-fading"));
  });
}

/* ========= INIT ========= */
document.addEventListener("DOMContentLoaded", boot);
window.addEventListener("resize", syncTopbarHeight);
window.addEventListener("orientationchange", syncTopbarHeight);
window.addEventListener("load", syncTopbarHeight);

async function boot() {
  // Drawer
  btnMenu?.addEventListener("click", () => openDrawer(true));
  btnClose?.addEventListener("click", () => openDrawer(false));
  drawer?.addEventListener("click", (e) => {
    if (e.target === drawer) openDrawer(false);
  });

  // cerrar modales tocando afuera
  enableDialogBackdropClose(productModal);
  enableDialogBackdropClose(basketModal);

  // limpieza al cerrar producto
  productModal?.addEventListener("close", () => {
    modalState = {
      productId: null,
      selectedVariantId: null,
      selectedVariantName: null,
      selectedVariantImg: null,
    };
  });

  basketModal?.addEventListener("close", () => {
    updateBasketCount();
  });

  // Delegación: abrir productos
  hotspotsEl?.addEventListener("click", (e) => {
    const el = e.target.closest("[data-open]");
    if (!el) return;
    openProduct(el.dataset.open);
  });
  hotspotsEl?.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const el = e.target.closest("[data-open]");
    if (!el) return;
    e.preventDefault();
    openProduct(el.dataset.open);
  });

  // ESC global
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (drawer?.classList.contains("is-open")) openDrawer(false);
      if (!pdfViewer?.classList.contains("is-hidden")) closePdf();
    }
  });

  // Nav (drawer)
  navItems.forEach((b) =>
    b.addEventListener("click", () => {
      currentView = b.dataset.view;
      openDrawer(false);
      rafRender();
    })
  );

  // Home
  btnHome?.addEventListener("click", () => {
    popBtn(btnHome);
    currentView = "revista";
    currentCat = "Todo";
    query = "";
    if (searchInput) searchInput.value = "";
    rafRender();
  });

  // Categorías (topbar)
  btnCategories?.addEventListener("click", () => {
    popBtn(btnCategories);
    currentView = "categorias";
    openDrawer(false);
    rafRender();
  });

  // Carrito desde modal producto
  mCart?.addEventListener("click", () => {
    popBtn(mCart);
    try { productModal?.close(); } catch {}
    renderBasket();
    basketModal?.showModal();
  });

  // Search
  searchInput?.addEventListener(
    "input",
    debounce((e) => {
      query = String(e.target.value || "").trim();
      currentView = "productos";
      rafRender();
    }, 140)
  );

  clearSearch?.addEventListener("click", () => {
    query = "";
    if (searchInput) searchInput.value = "";
    rafRender();
  });

  // PDF
  btnDownload?.addEventListener("click", () => openPdfBestEffort());
  menuDownload?.addEventListener("click", () => openPdfBestEffort());
  btnClosePdf?.addEventListener("click", closePdf);

  // Modal close (X)
  mClose?.addEventListener("click", () => productModal?.close());

  // Basket modal
  btnBasket?.addEventListener("click", () => {
    renderBasket();
    basketModal?.showModal();
  });
  bClose?.addEventListener("click", () => basketModal?.close());

  bClear?.addEventListener("click", () => {
    basket = [];
    saveBasket(basket);
    updateBasketCount();
    renderBasket();
  });

  await loadData();

  if (btnWhatsApp) {
    btnWhatsApp.href = waLink("Hola! Quiero catálogo mayorista, stock y mínimos. ¿Me ayudan?");
  }

  syncTopbarHeight();
  rafRender();
}

/* ========= DATA ========= */
async function loadData() {
  try {
    const r1 = await fetch(DATA_PRODUCTS, { cache: "no-store" });
    DB = r1.ok ? await r1.json() : { categories: ["Todo"], products: [] };
  } catch {
    DB = { categories: ["Todo"], products: [] };
  }

  try {
    const r2 = await fetch(DATA_PAGES, { cache: "no-store" });
    const pj = r2.ok ? await r2.json() : { pages: [] };
    PAGES = Array.isArray(pj.pages) ? pj.pages : [];
  } catch {
    PAGES = [];
  }

  if (!Array.isArray(DB.categories) || !DB.categories.length) DB.categories = ["Todo"];
  if (!DB.categories.includes("Todo")) DB.categories.unshift("Todo");
  if (!Array.isArray(DB.products)) DB.products = [];

  buildSearchIndex();
}

/* ========= RENDER ========= */
function render() {
  updateBasketCount();
  navItems.forEach((b) => b.classList.toggle("is-active", b.dataset.view === currentView));
  syncTopbarHeight();

  if (currentView === "productos") return viewTransitionRender(() => renderProducts());
  if (currentView === "categorias") return viewTransitionRender(() => renderCategories());
  if (currentView === "contacto") return viewTransitionRender(() => renderContact());
  return viewTransitionRender(() => renderHome());
}

/* ========= HOME ========= */
function renderHome() {
  if (!hotspotsEl) return;

  const cover = PAGES && PAGES[0] ? PAGES[0] : null;
  if (pageCanvas) {
    pageCanvas.style.backgroundImage = cover?.bg ? `url("${cover.bg}")` : "";
    pageCanvas.style.backgroundSize = "cover";
    pageCanvas.style.backgroundPosition = "center";
  }

  const featured = pickFeatured().slice(0, 6);

  hotspotsEl.innerHTML = `
    <div class="home">
      <div class="panel">
        <div class="panel__inner">
          <div class="panel__title">Elegí la tela</div>
          <div class="panel__subtitle">¿Para qué la necesitás?</div>

          <div class="usegrid">
            <button class="usebtn" type="button" data-use="tapiceria">
              <div class="usebtn__img">
                <img alt="Tapicería" src="${escapeHtml(HOME_USE_IMAGES.tapiceria)}" loading="lazy" decoding="async">
              </div>
              <div class="usebtn__txt">Tapicería</div>
              <div class="usebtn__arrow">›</div>
            </button>

            <button class="usebtn" type="button" data-use="cortinas">
              <div class="usebtn__img">
                <img alt="Cortinas" src="${escapeHtml(HOME_USE_IMAGES.cortinas)}" loading="lazy" decoding="async">
              </div>
              <div class="usebtn__txt">Cortinas</div>
              <div class="usebtn__arrow">›</div>
            </button>

            <button class="usebtn" type="button" data-use="marroquineria">
              <div class="usebtn__img">
                <img alt="Marroquinería" src="${escapeHtml(HOME_USE_IMAGES.marroquineria)}" loading="lazy" decoding="async">
              </div>
              <div class="usebtn__txt">Marroquinería</div>
              <div class="usebtn__arrow">›</div>
            </button>
          </div>

          <button class="btn btn--primary home__cta" id="homeViewCategory" type="button">Ver categoría</button>
          <div class="hint">Tip: tocá una tela → elegí color → “Agregar al carrito”.</div>
        </div>
      </div>

      <div class="panel">
        <div class="panel__inner">
          <div class="panel__title">Destacados</div>

          <div class="fgrid">
            ${
              featured.length
                ? featured
                    .map(
                      (p) => `
                        <div class="fcard" data-open="${escapeHtml(p.id)}" role="button" tabindex="0">
                          <div class="fcard__img">${featuredImgHtml(p)}</div>
                          <div class="fcard__name">${escapeHtml(p.name || "Tela")}</div>
                        </div>
                      `
                    )
                    .join("")
                : `<div class="muted">No hay destacados todavía.</div>`
            }
          </div>

          <div class="home__actions" style="margin-top:12px; display:grid; gap:10px;">
            <button class="btn btn--primary" id="homePdf" type="button">Catálogo (PDF)</button>
            <button class="btn btn--primary" id="homeBasket" type="button">Carrito 🛒</button>
            <a class="btn btn--primary" id="homeWA" href="${waLink(
              "Hola! Quiero catálogo mayorista, stock y mínimos. ¿Me ayudan?"
            )}" target="_blank" rel="noopener">WhatsApp</a>
          </div>
        </div>
      </div>
    </div>
  `;

  $("homeViewCategory")?.addEventListener("click", () => {
    currentView = "categorias";
    rafRender();
  });

  $("homePdf")?.addEventListener("click", () => openPdfBestEffort());

  $("homeBasket")?.addEventListener("click", () => {
    renderBasket();
    basketModal?.showModal();
  });

  hotspotsEl.querySelectorAll("[data-use]").forEach((el) => {
    el.addEventListener("click", () => {
      const use = el.dataset.use;
      query = use === "tapiceria" ? "tapicería" : use === "cortinas" ? "cortinas" : "marroquinería";
      if (searchInput) searchInput.value = query;
      currentView = "productos";
      rafRender();
    });
  });
}

function featuredImgHtml(p) {
  const variants = normalizeVariants(p);
  const v0 = variants[0] || null;
  const src = v0?.img || "";
  if (src) return `<img src="${escapeHtml(src)}" alt="${escapeHtml(p.name || "Tela")}" loading="lazy" decoding="async">`;

  const initials = (p.name || "Tela")
    .split(" ")
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toUpperCase();
  return `<div class="fph">${escapeHtml(initials)}</div>`;
}

/* ========= DESTACADOS FIJOS ========= */
function pickFeatured() {
  const products = DB.products || [];
  const wantedIds = ["black-out", "pana-murano", "cordura-estampada", "apolo", "cordura-lisa", "pana-york"];

  const fixed = wantedIds.map((id) => products.find((p) => p && p.id === id)).filter(Boolean);

  if (fixed.length < 6) {
    for (const p of products) {
      if (fixed.length >= 6) break;
      if (p && !fixed.some((x) => x.id === p.id)) fixed.push(p);
    }
  }
  return fixed.slice(0, 6);
}

/* ========= PRODUCTS ========= */
function renderProducts() {
  if (!hotspotsEl) return;

  const items = filteredProducts();
  const cards = items.length
    ? items
        .map(
          (p) => `
        <article class="product" data-open="${escapeHtml(p.id)}" tabindex="0">
          <div class="badge">${escapeHtml(p.tag || "IMPAC2")}</div>
          <div style="font-weight:900; margin-top:6px">${escapeHtml(p.name)}</div>
          <div class="muted" style="font-size:13px">${escapeHtml(p.category || "")}</div>
          <div class="pimg">${escapeHtml(
            normalizeVariants(p).length ? `${normalizeVariants(p).length} colores` : "Ver detalles"
          )}</div>
          <div class="muted" style="font-size:13px; line-height:1.35">${escapeHtml(shorten(p.desc || "", 110))}</div>
        </article>
      `
        )
        .join("")
    : `<div class="card"><div class="card__title">Sin resultados</div><div class="card__text">Probá otra palabra o categoría.</div></div>`;

  hotspotsEl.innerHTML = `<div class="grid">${cards}</div>`;
}

function filteredProducts() {
  const q = (query || "").toLowerCase();
  const items = DB.products || [];

  return items.filter((p) => {
    const inCat = currentCat === "Todo" || p.category === currentCat;
    if (!inCat) return false;
    if (!q) return true;

    const hay = SEARCH_INDEX.get(p.id) || "";
    return hay.includes(q);
  });
}

/* ========= MODAL PRODUCTO ========= */
function openProduct(id) {
  const p = (DB.products || []).find((x) => x.id === id);
  if (!p) return showToast("Producto no encontrado.");

  const variants = normalizeVariants(p);
  const first = variants[0] || null;

  modalState = {
    productId: p.id,
    selectedVariantId: first ? first.id : null,
    selectedVariantName: first ? first.name || first.id : null,
    selectedVariantImg: first ? first.img || "" : null,
  };

  if (mTitle) mTitle.textContent = p.name || "—";
  if (mSub) mSub.textContent = p.category || "";
  if (mHeroName) {
    mHeroName.textContent = modalState.selectedVariantName
      ? `${p.name} - ${modalState.selectedVariantName}`
      : `${p.name}`;
  }

  const heroSrc = modalState.selectedVariantImg || "";
  if (mHeroWrap) {
    mHeroWrap.innerHTML = heroSrc
      ? `<img id="mHeroImg" src="${escapeHtml(heroSrc)}" alt="${escapeHtml(mHeroName?.textContent || p.name)}" decoding="async">`
      : `<div class="mph">${escapeHtml(p.name || "IMPAC2")}</div>`;
  }

  if (mSpecs) {
    mSpecs.innerHTML = [
      spec("Usos", (p.uses || []).join(", ") || "Consultar"),
      spec("Ancho", p.width || "Consultar"),
      spec("Composición", p.comp || "Consultar"),
    ].join("");
  }

  if (mColors) {
    if (!variants.length) {
      mColors.innerHTML = `<div class="muted">Este producto no tiene colores cargados.</div>`;
    } else {
      mColors.innerHTML = `
        <div class="vtitle">Colores</div>
        <div class="vgrid" id="vGrid">
          ${variants
            .map(
              (v) => `
            <button class="vcard ${v.id === modalState.selectedVariantId ? "is-active" : ""}" type="button"
              data-vid="${escapeHtml(v.id)}"
              data-vname="${escapeHtml(v.name || v.id)}"
              data-vimg="${escapeHtml(v.img || "")}"
              aria-label="${escapeHtml(v.name || v.id)}">
              <div class="vimg">
                ${
                  v.img
                    ? `<img src="${escapeHtml(v.img)}" alt="${escapeHtml(v.name || v.id)}" loading="lazy" decoding="async">`
                    : `<span class="vtxt">${escapeHtml(shorten(v.name || v.id, 3))}</span>`
                }
              </div>
            </button>
          `
            )
            .join("")}
        </div>
      `;

      const vGrid = $("vGrid");
      vGrid?.querySelectorAll(".vcard").forEach((btn) => {
        btn.addEventListener("click", () => {
          const vid = btn.dataset.vid || null;
          const vname = btn.dataset.vname || null;
          const vimg = btn.dataset.vimg || null;

          modalState.selectedVariantId = vid;
          modalState.selectedVariantName = vname;
          modalState.selectedVariantImg = vimg;

          vGrid.querySelectorAll(".vcard").forEach((x) => x.classList.remove("is-active"));
          btn.classList.add("is-active");

          if (mHeroName) mHeroName.textContent = vname ? `${p.name} - ${vname}` : `${p.name}`;

          if (mHeroWrap) {
            if (vimg) {
              const hero = $("mHeroImg");
              if (hero) hero.src = vimg;
              else mHeroWrap.innerHTML = `<img id="mHeroImg" src="${escapeHtml(vimg)}" alt="${escapeHtml(mHeroName?.textContent || p.name)}" decoding="async">`;
            } else {
              mHeroWrap.innerHTML = `<div class="mph">${escapeHtml(p.name || "IMPAC2")}</div>`;
            }
          }
        });
      });
    }
  }

  if (btnAsk) {
    btnAsk.href = waLink(`Hola! Quiero consultar por ${p.name} (${p.category}). ¿Me confirmás stock, colores y mínimos?`);
  }

  if (btnAdd) {
    btnAdd.onclick = () => {
      if (variants.length && !modalState.selectedVariantId) {
        showToast("Elegí un color antes de agregar 🙏");
        return;
      }

      addToBasketWithVariant(p, modalState);
      pushBasketFX(btnAdd);

      const colorTxt = modalState.selectedVariantName ? ` · ${modalState.selectedVariantName}` : "";
      showToast(`${p.name}${colorTxt} agregado al carrito`, {
        rich: true,
        title: "Producto agregado",
        variant: "success",
        actionText: "Ver 🛒",
        onAction: () => {
          renderBasket();
          basketModal?.showModal();
        },
        duration: 3200,
      });
    };
  }

  productModal?.showModal();
}

/* ========= VARIANTS ========= */
function normalizeVariants(p) {
  if (Array.isArray(p.variants) && p.variants.length) return p.variants;

  const colors = Array.isArray(p.colors) ? p.colors : [];
  if (colors.length) {
    return colors.map((c) => ({
      id: `${p.id}-${slugify(c)}`,
      name: c,
      img: "",
    }));
  }
  return [];
}

function slugify(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function spec(k, v) {
  return `<div class="spec"><div class="spec__k">${escapeHtml(k)}</div><div class="spec__v">${escapeHtml(v)}</div></div>`;
}

/* ========= BASKET ========= */
function addToBasketWithVariant(p, st) {
  const item = {
    id: p.id,
    name: p.name,
    category: p.category,
    variantId: st.selectedVariantId || null,
    variantName: st.selectedVariantName || null,
    variantImg: st.selectedVariantImg || null,
  };

  const exists = basket.find((x) => x.id === item.id && (x.variantId || null) === (item.variantId || null));
  if (!exists) basket.push(item);

  saveBasket(basket);
  updateBasketCount();
}

function updateBasketCount() {
  const n = basket.length;
  if (basketCount) basketCount.textContent = String(n);
  if (mCartCount) mCartCount.textContent = String(n);
}

function renderBasket() {
  if (!basketList) return;

  if (!basket.length) {
    basketList.innerHTML = `
      <div class="card">
        <div class="card__title">Vacío</div>
        <div class="card__text">Agregá productos tocando una tela y eligiendo color.</div>
      </div>
    `;
  } else {
    basketList.innerHTML = basket
      .map(
        (x, idx) => `
      <div class="bitem">
        <div style="display:flex; gap:10px; align-items:center;">
          ${
            x.variantImg
              ? `<img src="${escapeHtml(x.variantImg)}" alt="" style="width:54px;height:54px;border-radius:14px;object-fit:cover;border:1px solid rgba(255,255,255,.10)" loading="lazy" decoding="async">`
              : ""
          }
          <div>
            <div class="bitem__name">${escapeHtml(x.name)}</div>
            <div class="bitem__meta">${escapeHtml(x.category || "")}${x.variantName ? " · " + escapeHtml(x.variantName) : ""}</div>
          </div>
        </div>
        <button class="btn" data-del="${idx}">Quitar</button>
      </div>
    `
      )
      .join("");

    basketList.querySelectorAll("[data-del]").forEach((b) => {
      b.addEventListener("click", () => {
        basket.splice(Number(b.dataset.del), 1);
        saveBasket(basket);
        updateBasketCount();
        renderBasket();
      });
    });
  }

  if (bSend) bSend.href = waLink(buildBasketMsg());
}

function buildBasketMsg() {
  if (!basket.length) return "Hola! Quiero catálogo mayorista, stock y mínimos.";
  const items = basket
    .map((x) => {
      const color = x.variantName ? ` · ${x.variantName}` : "";
      return `- ${x.name} (${x.category || ""})${color}`;
    })
    .join("\n");

  return `Hola! Quiero cotizar/consultar disponibilidad mayorista de:\n${items}\n\nMi localidad es: ...\nUso: tapicería / marroquinería / cortinería.\n¿Me confirmás stock, colores y mínimos?`;
}

function loadBasket() {
  try { return JSON.parse(localStorage.getItem("impac2_basket") || "[]"); }
  catch { return []; }
}
function saveBasket(v) {
  localStorage.setItem("impac2_basket", JSON.stringify(v));
}

/* ========= CATEGORIES / CONTACT ========= */
function renderCategories() {
  if (!hotspotsEl) return;

  const cats = (DB.categories || []).filter((c) => c !== "Todo");
  hotspotsEl.innerHTML = `
    <div class="grid">
      ${cats
        .map(
          (c) => `
        <div class="card">
          <div class="card__title">${escapeHtml(c)}</div>
          <div class="card__text">Ver productos de ${escapeHtml(c)}</div>
          <div style="margin-top:10px">
            <button class="btn btn--primary" data-cat="${escapeHtml(c)}">Explorar</button>
          </div>
        </div>
      `
        )
        .join("")}
    </div>
  `;

  hotspotsEl.querySelectorAll("[data-cat]").forEach((el) => {
    el.addEventListener("click", () => {
      currentCat = el.dataset.cat;
      currentView = "productos";
      rafRender();
    });
  });
}

function renderContact() {
  if (!hotspotsEl) return;
  hotspotsEl.innerHTML = `
    <div class="grid">
      <div class="card">
        <div class="card__title">WhatsApp</div>
        <div class="card__text">Catálogo mayorista, stock, mínimos y tiempos.</div>
        <div style="margin-top:10px">
          <a class="btn btn--primary" href="${waLink(
            "Hola! Quiero catálogo mayorista, stock, mínimos y tiempos. Estoy en..."
          )}" target="_blank" rel="noopener">Escribir</a>
        </div>
      </div>
      <div class="card">
        <div class="card__title">Qué enviar</div>
        <div class="card__text">Tela · Color · Uso · Localidad · Cantidad.</div>
      </div>
      <div class="card">
        <div class="card__title">Carrito 🛒</div>
        <div class="card__text">Armá tu lista y enviala con un click.</div>
        <div style="margin-top:10px">
          <button class="btn btn--primary" id="openBasketFromContact">Abrir carrito 🛒</button>
        </div>
      </div>
    </div>
  `;

  $("openBasketFromContact")?.addEventListener("click", () => {
    renderBasket();
    basketModal?.showModal();
  });
}

/* ========= PDF ========= */
async function openPdfBestEffort() {
  for (const path of PDF_CANDIDATES) {
    try {
      const r = await fetch(path, { cache: "no-store" });
      if (r.ok) {
        if (pdfViewer && pdfFrame) {
          pdfFrame.src = path;
          pdfViewer.classList.remove("is-hidden");
        } else {
          window.open(path, "_blank", "noopener");
        }
        return;
      }
    } catch {}
  }
  showToast("No encuentro el PDF. Revisá el nombre y la ubicación.");
}

function closePdf() {
  if (!pdfViewer || !pdfFrame) return;
  pdfViewer.classList.add("is-hidden");
  pdfFrame.src = "";
}

/* ========= HELPERS ========= */
function openDrawer(open) {
  drawer?.classList.toggle("is-open", open);
  drawer?.setAttribute("aria-hidden", open ? "false" : "true");
  btnMenu?.setAttribute("aria-expanded", open ? "true" : "false");
}

function waLink(msg) {
  const txt = encodeURIComponent(msg);
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${txt}`;
}

/* ========= TOAST ========= */
function showToast(text, opts = {}) {
  if (!toast) return;

  const {
    title = "Listo",
    variant = "success",
    actionText = "Ver 🛒",
    onAction = null,
    duration = 2600,
    rich = false,
  } = opts;

  toast.style.setProperty("--toast-ms", `${duration}ms`);

  if (!rich) {
    toast.textContent = text;
  } else {
    toast.innerHTML = `
      <div class="toast__icon" aria-hidden="true">${variant === "success" ? "✅" : variant === "warn" ? "⚠️" : "ℹ️"}</div>
      <div class="toast__content">
        <div class="toast__title">${escapeHtml(title)}</div>
        <div class="toast__text">${escapeHtml(text)}</div>
      </div>
      <button class="toast__action" type="button">${escapeHtml(actionText)}</button>
    `;

    const btn = toast.querySelector(".toast__action");
    if (btn) {
      btn.onclick = () => {
        toast.classList.remove("is-show");
        if (typeof onAction === "function") onAction();
      };
    }
  }

  toast.classList.remove("is-show");
  void toast.offsetWidth;
  toast.classList.add("is-show");

  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove("is-show"), duration);
}

function shorten(str, max) {
  if (!str) return "";
  return str.length <= max ? str : str.slice(0, max - 1) + "…";
}

function escapeHtml(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}