// js/ui/articulos/cartas.js
// Visualizacion de carta historica en articulos (misma carta/overlay que dashboard).
// La logica de otorgar/progreso vive en js/ui/articulos/progreso.js.

let catalogoCartasArticulo = null;
let cargaCatalogoCartasArticulo = null;
let cartaArticuloActual = null;

async function obtenerCatalogoCartasArticulo() {
  if (catalogoCartasArticulo) return catalogoCartasArticulo;
  if (cargaCatalogoCartasArticulo) return cargaCatalogoCartasArticulo;

  cargaCatalogoCartasArticulo = fetch("/api/cartas/catalogo.php", {
    credentials: "include",
  })
    .then((r) => {
      if (!r.ok) throw new Error("No se pudo cargar el catalogo de cartas");
      return r.json();
    })
    .then((data) => {
      catalogoCartasArticulo = data || {};
      return catalogoCartasArticulo;
    })
    .finally(() => {
      cargaCatalogoCartasArticulo = null;
    });

  return cargaCatalogoCartasArticulo;
}

function asegurarOverlayCartaArticulo() {
  let overlay = document.getElementById("overlay-carta-expandida");
  if (overlay) return overlay;

  overlay = document.createElement("div");
  overlay.id = "overlay-carta-expandida";
  overlay.className = "overlay-carta oculto";
  overlay.innerHTML = `
    <div class="carta-articulo-stage">
      <div id="carta-expandida-contenedor"></div>
      <div class="sobre-carta articulo-sobre-carta" id="sobre-carta-articulo" aria-label="Abrir sobre">
        <img src="/svg/logo-white.svg" alt="">
        <h1 id="titulo-sobre-articulo"></h1>
      </div>
      <div id="msg-abrirsobre" class="msg-abrirsobre-articulo">Haz click en el sobre para abrir la carta <img src="/assets/icons/up.svg" alt=""></div>
    </div>
  `;
  document.body.appendChild(overlay);
  return overlay;
}

function sonidoArticulo(src, volumen = 0.3) {
  const audio = new Audio(src);
  audio.volume = volumen;
  audio.preload = "auto";
  audio.play().catch(() => {});
  return audio;
}

function calcularTamanoCartaFinal() {
  const esMovil = window.innerWidth < 640;
  const porcentajeAncho = esMovil ? 0.86 : 0.4;
  const topeMaximo = esMovil ? Math.min(window.innerWidth * 0.86, 360) : 400;
  let anchoFinal = Math.min(window.innerWidth * porcentajeAncho, topeMaximo);
  let altoFinal = anchoFinal * (4 / 3); // proporción carta histórica (misma que dashboard)

  // Evitar que se salga en pantallas bajas (landscape / móvil)
  const maxAlto = window.innerHeight * 0.78;
  if (altoFinal > maxAlto) {
    altoFinal = maxAlto;
    anchoFinal = altoFinal * (3 / 4);
  }
  return { anchoFinal, altoFinal };
}

async function abrirCartaArticulo(slug, triggerEl) {
  if (!slug) return;
  const catalogo = await obtenerCatalogoCartasArticulo();
  const carta = catalogo[slug];
  if (!carta) {
    console.warn("Carta no encontrada en catalogo:", slug);
    return;
  }

  const overlay = asegurarOverlayCartaArticulo();
  const contenedor = overlay.querySelector("#carta-expandida-contenedor");
  const sobre = overlay.querySelector("#sobre-carta-articulo");
  const tituloSobre = overlay.querySelector("#titulo-sobre-articulo");
  const msg = overlay.querySelector("#msg-abrirsobre");
  const stage = overlay.querySelector(".carta-articulo-stage");

  // Cerrar estado previo si existia
  contenedor.innerHTML = "";
  contenedor.className = "";
  contenedor.style.cssText = "";
  sobre.classList.remove("active", "abriendo", "oculto");
  msg.classList.remove("active");

  tituloSobre.textContent =
    (carta.categoria && carta.categoria[0]?.nombre) || carta.titulo || "Carta";
  sobre.style.backgroundImage = carta.imgSobre ? `${carta.imgSobre}` : "";

  const rectInicial = (triggerEl && triggerEl.getBoundingClientRect()) || {
    top: window.innerHeight / 2 - 120,
    left: window.innerWidth / 2 - 90,
    width: 180,
    height: 240,
  };

  const { anchoFinal, altoFinal } = calcularTamanoCartaFinal();
  const topFinal = (window.innerHeight - altoFinal) / 2;
  const leftFinal = (window.innerWidth - anchoFinal) / 2;

  // Render carta (misma markup que dashboard) pero oculta hasta abrir sobre
  contenedor.innerHTML = renderizarCartaHistoricaHtml(slug, carta, {
    obtenida: true,
  });
  const card = contenedor.querySelector(".item");
  if (!card) return;

  // Stage/overlay visible
  overlay.classList.remove("oculto");
  document.body.classList.add("no-scroll");

  // Posicionar contenedor (animacion tipo dashboard: desde trigger al centro)
  contenedor.style.position = "fixed";
  contenedor.style.top = `${rectInicial.top}px`;
  contenedor.style.left = `${rectInicial.left}px`;
  contenedor.style.width = `${rectInicial.width}px`;
  contenedor.style.height = `${rectInicial.height}px`;
  contenedor.style.margin = "0";
  contenedor.style.zIndex = "1001";
  contenedor.style.transition =
    "top 0.4s cubic-bezier(0.22, 1, 0.36, 1), " +
    "left 0.4s cubic-bezier(0.22, 1, 0.36, 1), " +
    "width 0.4s cubic-bezier(0.22, 1, 0.36, 1), " +
    "height 0.4s cubic-bezier(0.22, 1, 0.36, 1)";
  contenedor.style.opacity = "0";
  contenedor.style.pointerEvents = "none";

  card.style.width = "100%";
  card.style.height = "100%";
  card.style.position = "relative";
  card.style.margin = "0";

  // Sobre centrado encima (mismo centro que carta final)
  stage.style.setProperty("--carta-w", `${anchoFinal}px`);
  stage.style.setProperty("--carta-h", `${altoFinal}px`);
  stage.style.setProperty("--carta-top", `${topFinal}px`);
  stage.style.setProperty("--carta-left", `${leftFinal}px`);
  sobre.classList.add("active");
  msg.classList.add("active");

  // forzar reflow
  contenedor.offsetHeight;

  requestAnimationFrame(() => {
    overlay.classList.add("activo");
    contenedor.style.top = `${topFinal}px`;
    contenedor.style.left = `${leftFinal}px`;
    contenedor.style.width = `${anchoFinal}px`;
    contenedor.style.height = `${altoFinal}px`;
  });

  // preparar interacciones (tippy se activa al revelar)
  activarInteraccionCarta(card, { permitirFlip: true });
  if (typeof activarTippyCarta === "function") activarTippyCarta(contenedor);

  cartaArticuloActual = {
    overlay,
    contenedor,
    card,
    sobre,
    msg,
    rectInicial,
    slug,
  };

  // Abrir sobre: revela la carta en el mismo centro
  sobre.onclick = (e) => {
    e.stopPropagation();
    if (sobre.dataset.abierto === "true") return;
    sobre.dataset.abierto = "true";

    sonidoArticulo("/assets/audio/arrastrar.mp3", 0.5);
    sonidoArticulo("/assets/audio/romperpapel.mp3", 0.3);
    setTimeout(() => sonidoArticulo("/assets/audio/reluciente.mp3", 0.3), 200);

    // confetti (como dashboard/template)
    if (typeof confetti === "function") {
      const canvas = document.createElement("canvas");
      canvas.width = 600;
      canvas.height = 600;
      canvas.className = "confetti-carta-articulo";
      contenedor.appendChild(canvas);
      const confettiBtn = confetti.create(canvas, { resize: true });
      confettiBtn({ particleCount: 50, spread: 50, origin: { y: 1 } });
      setTimeout(() => canvas.remove(), 3000);
    }

    sobre.classList.remove("active");
    sobre.classList.add("oculto");
    msg.classList.remove("active");

    contenedor.style.opacity = "1";
    contenedor.style.pointerEvents = "auto";
    card.classList.add("animate__tada");

    // tilt al finalizar entrada (igual dashboard)
    const initTilt = () => {
      if (typeof VanillaTilt !== "undefined" && !card.vanillaTilt) {
        VanillaTilt.init(card);
      }
    };
    contenedor.addEventListener("transitionend", initTilt, { once: true });
    // fallback por si transitionend no dispara
    setTimeout(initTilt, 450);
  };

  // click fuera para cerrar
  overlay.onclick = (e) => {
    if (e.target === overlay) cerrarCartaArticulo();
  };

  // ESC para cerrar
  document.addEventListener("keydown", manejarEscapeCartaArticulo);
}

function manejarEscapeCartaArticulo(e) {
  if (e.key === "Escape") cerrarCartaArticulo();
}

function cerrarCartaArticulo() {
  const overlay = document.getElementById("overlay-carta-expandida");
  if (!overlay || overlay.classList.contains("oculto")) return;
  const contenedor = overlay.querySelector("#carta-expandida-contenedor");
  const sobre = overlay.querySelector("#sobre-carta-articulo");
  const msg = overlay.querySelector("#msg-abrirsobre");
  const card = contenedor ? contenedor.querySelector(".item") : null;
  const rectInicial = cartaArticuloActual?.rectInicial;

  document.removeEventListener("keydown", manejarEscapeCartaArticulo);

  if (card && card.vanillaTilt) card.vanillaTilt.destroy();

  if (contenedor && rectInicial) {
    contenedor.style.transition =
      "top 0.35s cubic-bezier(0.22, 1, 0.36, 1), " +
      "left 0.35s cubic-bezier(0.22, 1, 0.36, 1), " +
      "width 0.35s cubic-bezier(0.22, 1, 0.36, 1), " +
      "height 0.35s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease";
    contenedor.style.top = `${rectInicial.top}px`;
    contenedor.style.left = `${rectInicial.left}px`;
    contenedor.style.width = `${rectInicial.width}px`;
    contenedor.style.height = `${rectInicial.height}px`;
    contenedor.style.opacity = "0";
  }

  overlay.classList.remove("activo");
  if (sobre) {
    sobre.classList.remove("active");
    sobre.classList.add("oculto");
    sobre.dataset.abierto = "false";
  }
  if (msg) msg.classList.remove("active");
  document.body.classList.remove("no-scroll");

  setTimeout(() => {
    overlay.classList.add("oculto");
    if (contenedor) {
      contenedor.innerHTML = "";
      contenedor.style.cssText = "";
    }
    cartaArticuloActual = null;
  }, 360);
}

function inicializarCartasArticulo() {
  asegurarOverlayCartaArticulo();
  // Pre-cargar catalogo (no bloqueante)
  obtenerCatalogoCartasArticulo().catch((err) => console.warn(err.message));

  const triggers = document.querySelectorAll(".personaje[data-carta]");
  triggers.forEach((el) => {
    if (el.dataset.cartaVisualLista === "true") return;
    el.dataset.cartaVisualLista = "true";
    el.style.cursor = "pointer";
    el.addEventListener("click", () => {
      abrirCartaArticulo(el.dataset.carta, el);
    });
  });
}

document.addEventListener("DOMContentLoaded", inicializarCartasArticulo);
