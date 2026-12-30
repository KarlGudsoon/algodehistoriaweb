// Mapa de rutas: nombre de vista -> archivo HTML + función de inicialización
const rutasDashboard = {
  estadisticas: {
    html: "/dashboard/views/estadisticas.html",
    init: () => inicializarEstadisticas(),
  },
  cartas: {
    html: "/dashboard/views/cartas.html",
    init: () => inicializarColeccion(),
  },
  paises: {
    html: "/dashboard/views/paises.html",
    init: () => inicializarPaises(),
  },
  perfil: {
    html: "/dashboard/views/perfil.html",
    init: () => inicializarPerfil(),
  },
};

let vistaActual = null;
let cargandoVista = false;

// En el dashboard el scroll ocurre en <main> (overflow: auto), no en window.
// Al cambiar de vista hay que resetear ese scroll y los contenedores internos.
function resetScrollDashboard() {
  const contenedor = document.getElementById("contenedor-principal");
  if (contenedor) contenedor.scrollTop = 0;

  const main = document.querySelector("main");
  if (main) main.scrollTop = 0;

  document
    .querySelectorAll(".contenedor-vistas-paises, #listaPaises, .lista-paises")
    .forEach((el) => {
      el.scrollTop = 0;
    });

  window.scrollTo(0, 0);
}

async function cargarVista(nombreVista) {
  const ruta = rutasDashboard[nombreVista];
  if (!ruta) {
    console.warn(`Vista "${nombreVista}" no existe`);
    return;
  }
  if (cargandoVista) return;

  const contenedor = document.getElementById("contenedor-principal");
  cargandoVista = true;

  try {
    const res = await fetch(ruta.html);
    if (!res.ok) throw new Error("No se pudo cargar la vista");
    contenedor.innerHTML = await res.text();

    vistaActual = nombreVista;
    marcarBotonActivo(nombreVista);
    resetScrollDashboard();

    // Ejecuta la lógica propia de esa vista, ahora que su HTML ya está insertado
    await ruta.init();

    // Vuelve a asegurar el tope tras el render asíncrono de datos de la vista
    resetScrollDashboard();
    requestAnimationFrame(() => resetScrollDashboard());

    // Actualiza el hash de la URL sin provocar saltos de scroll nativos
    history.replaceState(null, "", `#${nombreVista}`);
  } catch (error) {
    console.error("Error al cargar la vista:", error);
    contenedor.innerHTML = "<p>Ocurrió un error al cargar esta sección.</p>";
  } finally {
    cargandoVista = false;
  }
}

function marcarBotonActivo(nombreVista) {
  document.querySelectorAll(".nav button").forEach((btn) => {
    const esActivo = btn.dataset.vista === nombreVista;
    btn.classList.toggle("activo", esActivo);
    btn.setAttribute("aria-current", esActivo ? "page" : "false");
    btn.disabled = false;
  });
}

function inicializarRouterDashboard() {
  // Conecta cada botón con su vista mediante data-vista
  document.querySelectorAll(".nav button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const vista = btn.dataset.vista;
      if (vista === vistaActual && !cargandoVista) {
        // Ya estamos en esta vista (ej. Inicio): volver al tope sin recargar
        resetScrollDashboard();
        return;
      }
      cargarVista(vista);
    });
  });

  // Carga la vista según el hash de la URL (o "estadisticas" por defecto)
  const vistaInicial = window.location.hash.replace("#", "") || "estadisticas";
  cargarVista(rutasDashboard[vistaInicial] ? vistaInicial : "estadisticas");
}

inicializarRouterDashboard();
