// Variables a nivel de módulo, para reutilizar sin volver a pedir la API
let catalogoCartasActual = {};
let slugsObtenidosActual = [];
let fechaObtenidaPorSlug = new Map();
let filtroBusqueda = "";
let soloObtenidas = false;

async function inicializarColeccion() {
  try {
    const datos = await obtenerColeccionDashboard();
    const catalogoCartas = await fetch("/api/cartas/catalogo.php").then((r) =>
      r.json(),
    );

    catalogoCartasActual = catalogoCartas;
    slugsObtenidosActual = datos.cartas.map((c) => c.carta_slug);
    fechaObtenidaPorSlug = new Map(
      datos.cartas.map((c) => [c.carta_slug, c.fecha_obtenida]),
    );

    inicializarFiltrosCartas();
    aplicarFiltrosYOrden();
    renderizarResumenProgresoCartas(datos);

    activarBuscadorCartas();
  } catch (error) {
    if (error.message === "No autenticado") {
      window.location.href = "/auth/";
    } else {
      console.error("Error al cargar estadísticas:", error);
    }
  }
}

function renderizarResumenProgresoCartas(progresoCartas) {
  const contenedor = document.getElementById("resumenProgresoCartas");

  document.getElementById("cartasObtenidas").textContent =
    progresoCartas.cartas_obtenidas;
  document.getElementById("cartasTotales").textContent =
    progresoCartas.cartas_totales;

  document.getElementById("cartasOro").textContent = progresoCartas.cartas_oro;
  document.getElementById("cartasPlata").textContent =
    progresoCartas.cartas_plata;
  document.getElementById("cartasBronce").textContent =
    progresoCartas.cartas_bronce;

  contenedor.querySelectorAll(".infocards").forEach((card) => {
    card.classList.remove("skeleton");
  });
}

function renderizarColeccionCartas(cartasUsuario, catalogo) {
  const contenedor = document.getElementById("coleccionCartas");
  const slugsObtenidos = cartasUsuario.map((c) => c.carta_slug);

  const entradas = Object.entries(catalogo);

  if (entradas.length === 0) {
    contenedor.innerHTML = `<p class="sin-resultados">No se encontraron personajes.</p>`;
    activarTiltEnNuevasCartas();
    activarTippyEnNuevasCartas();
    activarExpandirEnNuevasCartas();
    return;
  }

  contenedor.innerHTML = entradas
    .map(([slug, carta]) => renderizarCartaHtml(slug, carta, slugsObtenidos))
    .join("");

  activarTiltEnNuevasCartas();
  activarTippyEnNuevasCartas();
  activarExpandirEnNuevasCartas();
}

// Extraje el template de una sola carta a su propia función,
// para no duplicar el bloque gigante de HTML dentro del .map() de categorías
function renderizarCartaHtml(slug, carta, slugsObtenidos) {
  const obtenida = slugsObtenidos.includes(slug);
  const cartaHtml =
    obtenida && typeof renderizarCartaHistoricaHtml === "function"
      ? renderizarCartaHistoricaHtml(slug, carta, { obtenida: true })
      : "";
  return `
    <div class="carta-placeholder aparecer">
      ${cartaHtml}
    </div>
  `;
}

function renderizarColeccionPaises(paisesUsuario) {
  const contenedor = document.getElementById("coleccionPaises");
  contenedor.innerHTML = `<p>Países obtenidos: ${paisesUsuario.length}</p>`;
  // La cápsula de países vive en la vista "paises" (js/ui/dashboard/paises.js)
}

function activarTiltEnNuevasCartas() {
  const nuevasCartas = document.querySelectorAll("[data-tilt]");
  VanillaTilt.init(nuevasCartas);
}

function activarTippyEnNuevasCartas() {
  const contenedor =
    document.getElementById("carta-expandida-contenedor") || document;
  if (typeof activarTippyCarta === "function") {
    activarTippyCarta(contenedor);
  }
}

function activarExpandirEnNuevasCartas() {
  const cardCarousel = document.querySelectorAll(".item");

  cardCarousel.forEach((card) => {
    if (card.dataset.expandirListo === "true") return;
    card.dataset.expandirListo = "true";

    card.addEventListener("click", () => expandirCarta(card));
    card.addEventListener("click", sonidoSeleccion);
  });
}

function expandirCarta(cardOriginal) {
  const overlay = document.getElementById("overlay-carta-expandida");
  const contenedor = document.getElementById("carta-expandida-contenedor");

  // 1. FIRST: posición actual de la carta en pantalla
  const rectInicial = cardOriginal.getBoundingClientRect();

  // 2. Clonamos la carta para no mover la original del grid
  const clon = cardOriginal.cloneNode(true);
  clon.classList.add("carta-clon-expandida");

  contenedor.innerHTML = "";
  contenedor.appendChild(clon);

  overlay.classList.remove("oculto");

  // --- El CONTENEDOR controla posición y tamaño (top/left/width/height) ---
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

  // --- El CLON solo ocupa el 100% del contenedor, sin transition propia ---
  // (así el tilt puede escribir su propia transition sin afectar nada más)
  clon.style.width = "100%";
  clon.style.height = "100%";
  clon.style.position = "relative";
  clon.style.margin = "0";

  // Forzamos reflow para que el navegador registre la posición inicial
  // antes de aplicar la posición final (si no, no anima)
  contenedor.offsetHeight;

  requestAnimationFrame(() => {
    overlay.classList.add("activo");

    // 3. LAST + PLAY: animamos el contenedor hacia el centro, más grande
    //
    // En pantallas chicas (móvil) usamos un porcentaje mayor del ancho,
    // porque un 40% de 375px es casi el mismo tamaño que ya tenía la carta.
    // En pantallas grandes (desktop) con un 40% ya se nota bien el crecimiento.
    const esMovil = window.innerWidth < 640;
    const porcentajeAncho = esMovil ? 0.85 : 0.4;
    const topeMaximo = esMovil ? window.innerWidth * 0.85 : 400;

    const anchoFinal = Math.min(
      window.innerWidth * porcentajeAncho,
      topeMaximo,
    );
    const altoFinal = anchoFinal * (rectInicial.height / rectInicial.width);

    contenedor.style.top = `${(window.innerHeight - altoFinal) / 2}px`;
    contenedor.style.left = `${(window.innerWidth - anchoFinal) / 2}px`;
    contenedor.style.width = `${anchoFinal}px`;
    contenedor.style.height = `${altoFinal}px`;
  });

  activarTippyEnNuevasCartas();

  // --- Voltear la carta: doble click (desktop) o swipe horizontal (móvil) ---
  let startX = 0;

  clon.addEventListener("dblclick", (e) => {
    e.stopPropagation();
    flipCardGenerico(clon);
  });

  clon.addEventListener("touchstart", (e) => {
    startX = e.touches[0].clientX;
  });

  clon.addEventListener("touchend", (e) => {
    const endX = e.changedTouches[0].clientX;
    const diffX = endX - startX;
    if (Math.abs(diffX) > 50) {
      flipCardGenerico(clon);
    }
  });

  // Click simple en el clon: no debe cerrar el overlay
  clon.addEventListener("click", (e) => {
    e.stopPropagation();
  });

  // Cerrar al hacer click en el fondo oscuro del overlay
  overlay.onclick = (e) => {
    if (e.target === overlay) {
      cerrarCartaExpandida(contenedor, clon, rectInicial);
    }
  };

  // --- Inicializar Vanilla-Tilt en el CLON, cuando termine de moverse ---
  contenedor.addEventListener(
    "transitionend",
    function alTerminarEntrada(e) {
      contenedor.removeEventListener("transitionend", alTerminarEntrada);
      VanillaTilt.init(clon);
    },
    { once: true },
  );
}

function cerrarCartaExpandida(contenedor, clon, rectInicial) {
  const overlay = document.getElementById("overlay-carta-expandida");

  sonidoSeleccion();

  // Destruir tilt antes de cerrar (vive en el clon, no en el contenedor,
  // así que esto no afecta la transition del contenedor)
  if (clon.vanillaTilt) {
    clon.vanillaTilt.destroy();
  }

  // Animamos el CONTENEDOR de vuelta a la posición y tamaño original.
  // Su "transition" nunca fue tocada por el tilt, así que esto SÍ anima.
  contenedor.style.top = `${rectInicial.top}px`;
  contenedor.style.left = `${rectInicial.left}px`;
  contenedor.style.width = `${rectInicial.width}px`;
  contenedor.style.height = `${rectInicial.height}px`;

  overlay.classList.remove("activo");

  setTimeout(() => {
    overlay.classList.add("oculto");
    contenedor.innerHTML = "";
  }, 400); // debe coincidir con la duración del transition
}

// ============================================================
// Flip genérico, reutilizable tanto en el grid como en el clon
// ============================================================
function flipCardGenerico(card) {
  if (typeof flipCartaHistorica === "function") {
    flipCartaHistorica(card);
    return;
  }
}

function sonidoSeleccion() {
  let sonido = new Audio("/assets/audio/seleccion2.mp3");
  sonido.volume = 0.3;
  sonido.preload = "auto";
  sonido.play();
}

function activarBuscadorCartas() {
  const input = document.getElementById("buscadorCartas");
  if (!input) return;

  input.addEventListener("input", () => {
    filtroBusqueda = input.value.trim().toLowerCase();
    aplicarFiltrosYOrden();
  });
}

function inicializarFiltrosCartas() {
  const selectPeriodo = document.getElementById("filtroPeriodo");
  const selectRareza = document.getElementById("filtroRareza");
  if (!selectPeriodo && !selectRareza) return;

  const periodos = new Map();
  const rarezas = new Set();

  Object.values(catalogoCartasActual).forEach((carta) => {
    const categoria = carta.categoria && carta.categoria[0];
    if (categoria && categoria.periodo != null && categoria.nombre) {
      periodos.set(categoria.periodo, {
        nombre: categoria.nombre,
        clase: categoria.clase || "",
      });
    }
    if (carta.rareza) {
      rarezas.add(carta.rareza);
    }
  });

  [...periodos.entries()]
    .sort((a, b) => a[0] - b[0])
    .forEach(([orden, { nombre, clase }]) => {
      const opcion = document.createElement("option");
      opcion.value = String(orden);
      opcion.textContent = nombre;
      opcion.dataset.periodo = clase.replace("etiqueta-", "");
      selectPeriodo.appendChild(opcion);
    });

  [...rarezas]
    .sort((a, b) => a.localeCompare(b, "es"))
    .forEach((rareza) => {
      const opcion = document.createElement("option");
      opcion.value = rareza;
      opcion.textContent = rareza.charAt(0).toUpperCase() + rareza.slice(1);
      opcion.dataset.rareza = rareza.toLowerCase();
      selectRareza.appendChild(opcion);
    });

  [selectPeriodo, selectRareza, document.getElementById("filtroOrden")]
    .filter(Boolean)
    .forEach((select) =>
      select.addEventListener("change", aplicarFiltrosYOrden),
    );

  const toggle = document.getElementById("toggleSoloObtenidas");
  if (toggle) {
    toggle.addEventListener("click", () => {
      soloObtenidas = !soloObtenidas;
      toggle.classList.toggle("activo", soloObtenidas);
      toggle.setAttribute("aria-pressed", String(soloObtenidas));
      aplicarFiltrosYOrden();
    });
  }
}

function aplicarFiltrosYOrden() {
  const periodo = document.getElementById("filtroPeriodo")?.value || "";
  const rareza = document.getElementById("filtroRareza")?.value || "";
  const orden = document.getElementById("filtroOrden")?.value || "periodo";

  const entradas = Object.entries(catalogoCartasActual).filter(
    ([slug, carta]) => {
      if (soloObtenidas && !slugsObtenidosActual.includes(slug)) {
        return false;
      }
      if (
        filtroBusqueda &&
        !carta.titulo.toLowerCase().includes(filtroBusqueda)
      ) {
        return false;
      }
      if (
        periodo &&
        String(
          carta.categoria && carta.categoria[0] && carta.categoria[0].periodo,
        ) !== periodo
      ) {
        return false;
      }
      if (rareza && carta.rareza !== rareza) {
        return false;
      }
      return true;
    },
  );

  const comparadores = {
    periodo: ([, a], [, b]) =>
      ((a.categoria && a.categoria[0] && a.categoria[0].periodo) || 0) -
      ((b.categoria && b.categoria[0] && b.categoria[0].periodo) || 0),
    recientes: ([slugA], [slugB]) => {
      const fechaA = fechaObtenidaPorSlug.get(slugA) || null;
      const fechaB = fechaObtenidaPorSlug.get(slugB) || null;
      if (fechaA && fechaB) {
        if (fechaA > fechaB) return -1;
        if (fechaA < fechaB) return 1;
        return 0;
      }
      if (fechaA) return -1;
      if (fechaB) return 1;
      return 0;
    },
    nacimiento: ([, a], [, b]) =>
      (a.nacimiento ?? Number.MAX_SAFE_INTEGER) -
      (b.nacimiento ?? Number.MAX_SAFE_INTEGER),
    nombre: ([, a], [, b]) =>
      a.titulo.localeCompare(b.titulo, "es", { sensitivity: "base" }),
  };

  entradas.sort(comparadores[orden] || comparadores.periodo);

  actualizarEstiloPeriodo();
  actualizarEstiloRareza();

  renderizarColeccionCartas(
    slugsObtenidosActual.map((slug) => ({ carta_slug: slug })),
    Object.fromEntries(entradas),
  );
}

function actualizarEstiloPeriodo() {
  const select = document.getElementById("filtroPeriodo");
  const campo = select?.closest(".select-campo");
  if (!select || !campo) return;

  const periodo = select.value
    ? select.selectedOptions[0]?.dataset.periodo
    : "";

  if (periodo) {
    campo.dataset.periodo = periodo;
  } else {
    delete campo.dataset.periodo;
  }
}

function actualizarEstiloRareza() {
  const select = document.getElementById("filtroRareza");
  const campo = select?.closest(".select-campo");
  if (!select || !campo) return;

  const rareza = select.value ? select.selectedOptions[0]?.dataset.rareza : "";

  if (rareza) {
    campo.dataset.rareza = rareza;
  } else {
    delete campo.dataset.rareza;
  }
}
