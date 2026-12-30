// CAMBIO DE FONDO DE CONTENEDOR DE ARTICULOS

function actualizarFondoArticulos() {
  const fondoContenedorArticulos = document.getElementById(
    "contenedor-articulos-fondo",
  );
  const contenedorArticulos = document.getElementById("articulos");
  const cardAll = document.getElementById("cardContainerAll");
  if (cardAll && cardAll.classList.contains("active")) {
    fondoContenedorArticulos.style.backgroundImage =
      "url('/img/contemporanea/Charles_Hermans_masquerade-min.webp')";
    contenedorArticulos.style.setProperty("--backgroundColor", "#5a5a5a");
  } else if (document.getElementById("cardContainer1").classList.contains("active")) {
    fondoContenedorArticulos.style.backgroundImage =
      "url('/img/prehistoria/cueva-manos.webp')";
    contenedorArticulos.style.setProperty(
      "--backgroundColor",
      "var(--prehistoria)",
    );
  } else if (
    document.getElementById("cardContainer2").classList.contains("active")
  ) {
    fondoContenedorArticulos.style.backgroundImage =
      "url('/img/antigua/escuela_de_atenas.webp')";
    contenedorArticulos.style.setProperty(
      "--backgroundColor",
      "var(--antigua)",
    );
  } else if (
    document.getElementById("cardContainer3").classList.contains("active")
  ) {
    fondoContenedorArticulos.style.backgroundImage =
      "url('/img/medieval/mercadomedieval.webp')";
    contenedorArticulos.style.setProperty(
      "--backgroundColor",
      "var(--medieval)",
    );
  } else if (
    document.getElementById("cardContainer4").classList.contains("active")
  ) {
    fondoContenedorArticulos.style.backgroundImage =
      "url('/img/moderna/fondo.webp')";
    contenedorArticulos.style.setProperty(
      "--backgroundColor",
      "var(--moderna)",
    );
  } else if (
    document.getElementById("cardContainer5").classList.contains("active")
  ) {
    fondoContenedorArticulos.style.backgroundImage =
      "url('/img/contemporanea/Charles_Hermans_masquerade-min.webp')";
    contenedorArticulos.style.setProperty(
      "--backgroundColor",
      "var(--contemporanea)",
    );
  }
}

setTimeout(actualizarFondoArticulos, 1000); // Llamar a la función al cargar la página

// GESTION DE BOTONES Y CONTENEDORES

const toggleButtons = document.querySelectorAll(".toggleButton"); // Todos los botones

toggleButtons.forEach((button) => {
  button.addEventListener("click", function () {
    const containerId = this.getAttribute("data-container"); // Leer el ID del contenedor asociado
    const container = document.getElementById(containerId); // Encontrar el contenedor

    // Si este botón y contenedor ya están activos, desactivarlos
    if (
      this.classList.contains("active") &&
      container.classList.contains("active")
    ) {
    } else {
      // Desactivar todo antes de activar el nuevo
      deactivateAll();

      // Activar el botón y contenedor
      activate(container, this);

      // Cargar página actual del periodo si aún no se cargó (lazy load)
      if (PERIOD_CONTAINERS.includes(containerId)) {
        const estado = estadoPaginacion[containerId];
        const input = document.getElementById("buscador");
        const qActual = input ? input.value.trim() : (estado.q || "");
        if (!estado.loaded || qActual !== (estado.q || "")) {
          cargarPaginaPeriodo(containerId, 1, { q: qActual });
        }
      }
    }
    actualizarFondoArticulos(); // Actualizar el fondo al cambiar de contenedor
  });
});

// Función para activar un contenedor y su botón
function activate(container, button) {
  container.classList.add("active");
  button.classList.add("active");

  // Animar las tarjetas escalonadamente
  const cards = container.querySelectorAll(".card-contenido");
  cards.forEach((card, index) => {
    setTimeout(() => {
      card.classList.add("active");
    }, index * 100);
  });

  if (estadoPaginacion[container.id]) {
    renderizarControlesPaginacion(container.id);
  }
}

// Función para desactivar un contenedor y su botón
function deactivate(container, button) {
  container.classList.remove("active");
  button.classList.remove("active");

  const cards = container.querySelectorAll(".card-contenido");
  cards.forEach((card) => {
    card.classList.remove("active");
  });
}

// Función para desactivar todos los contenedores y botones
function deactivateAll() {
  toggleButtons.forEach((btn) => btn.classList.remove("active"));

  const allContainers = document.querySelectorAll(".contenedor-cartas");
  allContainers.forEach((container) => {
    container.classList.remove("active");

    const cards = container.querySelectorAll(".card-contenido");
    cards.forEach((card) => card.classList.remove("active"));
  });
}

const carousel = document.getElementById("carousel");
const indicatorsContainer = document.getElementById("indicators");
const images = document.querySelectorAll(".carousel div");
let index = 0;
let interval;

function createIndicators() {
  images.forEach((img, i) => {
    let indicator = document.createElement("img");
    indicator.src = img.querySelector("img").src;
    indicator.classList.add("indicator");
    indicator.dataset.index = i;
    indicator.addEventListener("click", () => {
      index = i;
      updateCarousel();
      resetInterval();
    });
    indicatorsContainer.appendChild(indicator);
  });
  updateIndicators();
}

function updateCarousel() {
  carousel.style.transform = `translateX(-${index * 100}%)`;
  updateIndicators();
}

function updateIndicators() {
  document.querySelectorAll(".indicator").forEach((ind, i) => {
    ind.classList.toggle("active", i === index);
  });
}

function autoSlide() {
  interval = setInterval(() => {
    index = (index + 1) % images.length;
    updateCarousel();
  }, 10000);
}

function resetInterval() {
  clearInterval(interval);
  autoSlide();
}

createIndicators();
autoSlide();

// CARGAR CARTAS DE ARTICULOS DESDE BD (destacados mantienen placeholders en carrusel)

const CANTIDAD_DESTACADOS_CARRUSEL = 6;
const PAGE_SIZE = 8;
const PERIOD_CONTAINERS = [
  "cardContainerAll",
  "cardContainer1",
  "cardContainer2",
  "cardContainer3",
  "cardContainer4",
  "cardContainer5",
];

const estadoPaginacion = {};
PERIOD_CONTAINERS.forEach((id) => {
  estadoPaginacion[id] = { page: 1, totalPages: 1, loaded: false, q: "" };
});

function crearPlaceholderDestacado(posicion) {
  return {
    periodo: "",
    url: "",
    titulo: "",
    descripcion: "",
    fondo: "",
    personaje: "",
    fecha: "",
    style: `--position: ${posicion};`,
  };
}

function crearPlaceholderArticulo() {
  return {
    url: "",
    titulo: "",
    descripcion: "",
    fondo: "",
    personaje: "",
    fecha: "",
  };
}

function renderizarDestacados(destacados) {
  const total = CANTIDAD_DESTACADOS_CARRUSEL;
  ["cardContainer6", "cardContainer7"].forEach((containerId) => {
    const container = document.getElementById(containerId);
    if (container) {
      container.style.setProperty("--quantity", String(total));
      container.innerHTML = "";
    }

    for (let i = 0; i < total; i++) {
      const item = destacados[i];
      const articulo = item
        ? { ...item, periodo: containerId, style: `--position: ${i + 1};` }
        : { ...crearPlaceholderDestacado(i + 1), periodo: containerId };
      crearArticulos(articulo);
    }
  });
}

function obtenerContenedorActivo() {
  const activo = document.querySelector(".contenedor-cartas.active");
  return activo ? activo.id : "cardContainerAll";
}

function obtenerPaginacionEl() {
  return document.getElementById("paginacion-articulos");
}

function renderizarControlesPaginacion(containerId) {
  const el = obtenerPaginacionEl();
  if (!el) return;
  const estado = estadoPaginacion[containerId];
  if (!estado) return;
  const totalPages = Math.max(1, estado.totalPages || 1);
  const page = Math.min(Math.max(1, estado.page || 1), totalPages);

  el.innerHTML = "";
  el.dataset.for = containerId;

  const crearBtn = (label, targetPage, opts = {}) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pagina-btn";
    btn.textContent = label;
    if (opts.title) btn.title = opts.title;
    if (opts.active) btn.classList.add("active");
    if (opts.disabled) {
      btn.disabled = true;
      btn.classList.add("disabled");
    } else if (opts.active) {
      btn.setAttribute("aria-current", "page");
      btn.style.cursor = "default";
    } else {
      btn.addEventListener("click", () => cargarPaginaPeriodo(containerId, targetPage));
    }
    return btn;
  };

  el.appendChild(crearBtn("‹", page - 1, { disabled: page <= 1, title: "Anterior" }));

  for (let i = 1; i <= totalPages; i++) {
    el.appendChild(crearBtn(String(i), i, { active: i === page }));
  }

  el.appendChild(
    crearBtn("›", page + 1, { disabled: page >= totalPages, title: "Siguiente" }),
  );
}

async function cargarPaginaPeriodo(containerId, page = 1, opciones = {}) {
  const estado = estadoPaginacion[containerId];
  if (!estado) return;
  const q = typeof opciones.q === "string" ? opciones.q : estado.q || "";
  const targetPage = Math.max(1, page);

  // Evitar peticiones redundantes si ya estamos en esa página (y misma búsqueda)
  if (
    !opciones.force &&
    estado.loaded &&
    targetPage === estado.page &&
    q.trim() === (estado.q || "")
  ) {
    return;
  }

  const params = new URLSearchParams({
    periodo: containerId,
    page: String(targetPage),
    limit: String(PAGE_SIZE),
  });
  if (q.trim()) params.set("q", q.trim());

  try {
    const res = await fetch(`/api/articulos/catalogo.php?${params.toString()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    const items = Array.isArray(data.items) ? data.items : [];
    const totalPages = Math.max(1, Number(data.totalPages) || 1);
    const paginaReal = Math.min(Math.max(1, Number(data.page) || targetPage), totalPages);

    estado.page = paginaReal;
    estado.totalPages = totalPages;
    estado.q = q.trim();
    estado.loaded = true;

    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = "";

    items.forEach((item) => {
      crearArticulos({ ...item, periodo: containerId });
    });

    const faltantes = Math.max(0, PAGE_SIZE - items.length);
    for (let i = 0; i < faltantes; i++) {
      crearArticulos({ ...crearPlaceholderArticulo(), periodo: containerId });
    }

    if (typeof VanillaTilt !== "undefined") {
      VanillaTilt.init(container.querySelectorAll(".card-contenido"), {
        max: 15,
        speed: 400,
        glare: true,
        "max-glare": 0.1,
      });
    }

    if (container.classList.contains("active")) {
      const cards = container.querySelectorAll(".card-contenido");
      cards.forEach((card, index) => {
        card.classList.remove("active");
        setTimeout(() => {
          card.classList.add("active");
        }, index * 100);
      });
      renderizarControlesPaginacion(containerId);
    }
  } catch (err) {
    console.error("Error cargando articulos:", err);
  }
}

function renderizarPaginaVacia(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";
  for (let i = 0; i < PAGE_SIZE; i++) {
    crearArticulos({ ...crearPlaceholderArticulo(), periodo: containerId });
  }
}

function cargarDestacados() {
  return fetch("/api/articulos/catalogo.php")
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      const destacados = Array.isArray(data.destacados) ? data.destacados : [];
      renderizarDestacados(destacados);

      if (typeof VanillaTilt !== "undefined") {
        VanillaTilt.init(
          document.querySelectorAll("#cardContainer6 .card-contenido, #cardContainer7 .card-contenido"),
          { max: 15, speed: 400, glare: true, "max-glare": 0.1 },
        );
      }
    })
    .catch((err) => {
      console.error("Error cargando destacados:", err);
      renderizarDestacados([]);
    });
}

function configurarBuscador() {
  const input = document.getElementById("buscador");
  if (!input) return;

  let debounceTimer;
  input.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const q = input.value.trim();
      const containerId = obtenerContenedorActivo();
      if (!PERIOD_CONTAINERS.includes(containerId)) return;
      cargarPaginaPeriodo(containerId, 1, { q });
    }, 300);
  });
}

cargarDestacados();
PERIOD_CONTAINERS.forEach((id) => {
  // Render inmediato de placeholders para evitar contenedores vacíos.
  renderizarPaginaVacia(id);
});
renderizarControlesPaginacion("cardContainerAll");
cargarPaginaPeriodo("cardContainerAll", 1);
configurarBuscador();

function crearArticulos({
  periodo,
  url,
  titulo,
  descripcion,
  fondo,
  personaje,
  fecha,
  style,
}) {
  const container = document.getElementById(periodo);
  if (!container) return;

  const Articulo = document.createElement("a");
  const InnerArticulo = document.createElement("div");
  InnerArticulo.classList.add("card-contenido", "active");
  InnerArticulo.setAttribute("data-tilt", "");

  const PersonajeImagen = document.createElement("img");
  PersonajeImagen.classList.add("personaje-img");

  const ContenidoImagen = document.createElement("div");
  ContenidoImagen.classList.add("card-contenido-img");
  const imgContenidoImagen = document.createElement("img");

  const ContenidoEtiqueta = document.createElement("div");
  ContenidoEtiqueta.classList.add("card-contenido-etiqueta");
  const ContenidoTitulo = document.createElement("h1");
  const ArticuloDescripcion = document.createElement("p");
  ArticuloDescripcion.classList.add("card-contenido-descripcion");
  const ArticuloFecha = document.createElement("span");
  if (style) Articulo.style.cssText = style;
  Articulo.setAttribute("data-id", (titulo || "").toLowerCase());
  Articulo.classList.add("art");

  // Asignar contenido si existe
  if (titulo) ContenidoTitulo.textContent = titulo;
  if (descripcion) ArticuloDescripcion.textContent = descripcion;
  if (fecha) ArticuloFecha.textContent = fecha;
  if (url) Articulo.href = url;

  if (fondo) {
    imgContenidoImagen.src = fondo;
  } else {
    imgContenidoImagen.style.display = "none";
  }

  if (personaje) {
    PersonajeImagen.src = personaje;
  } else {
    PersonajeImagen.style.display = "none";
  }

  // Construcción del DOM
  container.appendChild(Articulo);
  Articulo.appendChild(InnerArticulo);
  InnerArticulo.appendChild(PersonajeImagen);
  InnerArticulo.appendChild(ContenidoImagen);
  ContenidoImagen.appendChild(imgContenidoImagen);
  InnerArticulo.appendChild(ContenidoEtiqueta);
  ContenidoEtiqueta.appendChild(ContenidoTitulo);
  InnerArticulo.appendChild(ArticuloDescripcion);
  ContenidoEtiqueta.appendChild(ArticuloFecha);
}

const containerPrincipal = document.getElementById("cardContainerAll") || document.getElementById("cardContainer1");
if (containerPrincipal) {
  containerPrincipal.classList.add("active");
  const cards = containerPrincipal.querySelectorAll(".card-contenido");
  cards.forEach((card) => card.classList.add("active"));
  if (estadoPaginacion[containerPrincipal.id]) {
    renderizarControlesPaginacion(containerPrincipal.id);
  }
}

const container6 = document.getElementById("cardContainer6");
if (container6) {
  container6.classList.add("active");
  const cards6 = container6.querySelectorAll(".card-contenido");
  cards6.forEach((card) => card.classList.add("active"));
}

const container7 = document.getElementById("cardContainer7");
if (container7) {
  container7.classList.add("active");
  const cards7 = container7.querySelectorAll(".card-contenido");
  cards7.forEach((card) => card.classList.add("active"));
}
