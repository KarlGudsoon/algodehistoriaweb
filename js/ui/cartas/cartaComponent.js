/**
 * Componente compartido de carta historica.
 * Usado por dashboard (coleccion) y articulos.
 */

function imagenEspecialidadCarta(carta) {
  const esp = (carta.especialidad || "").toLowerCase();
  if (esp === "agricultor") return "/assets/icons/trigo.svg";
  if (esp === "intrepido" || esp === "intrépido") return "/assets/icons/game-icons--angry-eyes.svg";
  if (esp === "pensador") return "/assets/icons/cerebro.svg";
  return "";
}

function renderizarCartaHistoricaHtml(slug, carta, opciones = {}) {
  const { obtenida = true, mostrar = true, interactiva = true } = opciones;
  if (!mostrar || !obtenida || !carta) return "";

  const especialidadImg = imagenEspecialidadCarta(carta);
  const categoria = (carta.categoria && carta.categoria[0]) || { nombre: "", clase: "" };
  const personalidad = carta.personalidad || [];

  return `
    <div class="item" id="personaje-historico" data-carta-slug="${slug}" ${interactiva ? "data-tilt" : ""}>
      <div class="etiqueta">
        <span>Personaje Histórico</span>
        <h1 id="nombre-personaje">${carta.titulo || ""}</h1>
        <span id="categoria-personaje" class="${categoria.clase || ""}">${categoria.nombre || ""}</span>
      </div>
      <div class="contenedor-caracteristicas">
        <span id="puntaje-carta-personaje">${carta.puntaje ?? ""}</span>
        <span class="conector"></span>
        <span class="caracteristicas-personaje-frontal ${personalidad[0]?.clase || "punto-basico"}" data-content="${personalidad[0]?.nombre || ""}"><img src="${personalidad[0]?.img || ""}"></span>
        <span class="conector"></span>
        <span class="caracteristicas-personaje-frontal ${personalidad[1]?.clase || "punto-basico"}" data-content="${personalidad[1]?.nombre || ""}"><img src="${personalidad[1]?.img || ""}"></span>
        <span class="conector"></span>
        <span class="caracteristicas-personaje-frontal ${personalidad[2]?.clase || "punto-basico"}" data-content="${personalidad[2]?.nombre || ""}"><img src="${personalidad[2]?.img || ""}"></span>
      </div>
      <div class="contenedor-especialidad">
        <div class="especialidad-personaje">
          <img src="${especialidadImg}" alt="">
        </div>
        <span class="especialidad-nombre">${carta.especialidad || ""}</span>
      </div>
      <div class="img-personaje-frontal">
        <img id="imagen-personaje" class="personaje-historico-item" src="${carta.imagen || ""}" draggable="false" alt="">
      </div>
      <div id="face-frontal" class="face frontal ${carta.rareza || ""}">
        <div class="fondo-frontal">
          <h1 class="etiqueta-fondo" id="etiqueta-fondo-frontal">${categoria.nombre || ""}</h1>
          <img id="fondo-frontal" src="${carta.fondoFrontal || ""}" draggable="false" alt="">
        </div>
      </div>
      <div class="descripcion-personaje-trasera">
        <div class="carta-personalidad" id="personalidad-personaje">
          <span class="${personalidad[0]?.clase || ""}">${personalidad[0]?.nombre || ""}</span>
          <span class="${personalidad[1]?.clase || ""}">${personalidad[1]?.nombre || ""}</span>
          <span class="${personalidad[2]?.clase || ""}">${personalidad[2]?.nombre || ""}</span>
        </div>
        <div class="descripcion-personaje-texto ${carta.colorCarta || ""}" id="descripcion-personaje-texto">
          <p id="descripcion-personaje">${carta.descripcion || ""}</p>
        </div>
        <div class="descripcion-personaje-caracteristicas" id="iconos-personaje">
          <span class="lugar-personaje ${carta.colorCarta || ""}" data-tippy-content="${carta.lugar ? carta.lugar : "Sin información"}"><img src="/svg/mundo.svg" alt=""><img src="${carta.bandera || ""}" id="img-lugar-personaje" alt=""></span>
          <span class="reconocimiento-personaje ${carta.colorCarta || ""}" data-reconocimiento='${JSON.stringify(carta.reconocimiento || [])}'><img src="/svg/ribbon.svg" alt=""></span>
          <span class="tiempo-personaje ${carta.colorCarta || ""}" data-tippy-content="${carta.tiempo ? carta.tiempo : "Sin información"}"><img draggable="false" src="/svg/tiempo.svg" alt=""></span>
        </div>
      </div>
      <img id="imagen-personaje-trasera" class="personaje-historico-item-trasera" src="${carta.imagen || ""}" draggable="false" alt="">
      <div id="face-trasera" class="face trasera ${carta.rareza || ""}">
        <div class="img-personaje-trasera">
          <h1 class="etiqueta-fondo" id="etiqueta-fondo-trasera">${carta.titulo || ""}</h1>
          <img id="fondo-trasera" src="${carta.fondoTrasera || ""}" alt="">
        </div>
      </div>
    </div>
  `;
}

function activarTippyCarta(contenedor) {
  if (typeof tippy !== "function" || !contenedor) return;
  tippy(contenedor.querySelectorAll("[data-tippy-content]"), {
    allowHTML: true,
    interactive: true,
    theme: "punto-basico",
    placement: "top",
  });

  contenedor.querySelectorAll(".reconocimiento-personaje").forEach((el) => {
    if (el._tippy) return;
    let reconocimientos = [];
    try {
      reconocimientos = el.dataset.reconocimiento ? JSON.parse(el.dataset.reconocimiento) : [];
    } catch (_) {
      reconocimientos = [];
    }
    const contenido = reconocimientos.length
      ? `<ul style="margin:0;padding-left:20px;">${reconocimientos.map((r) => `<li>${r}</li>`).join("")}</ul>`
      : "Sin información";
    tippy(el, {
      content: contenido,
      allowHTML: true,
      interactive: true,
      theme: "punto-basico",
      placement: "top",
    });
  });
}

function flipCartaHistorica(card) {
  const sonidoCarta = new Audio("/assets/audio/carta.mp3");
  sonidoCarta.volume = 0.3;
  sonidoCarta.play().catch(() => {});

  card.classList.toggle("flipped");
  card.querySelector(".descripcion-personaje-trasera")?.classList.toggle("flipped");
  card.querySelector(".etiqueta")?.classList.toggle("flipped");
  card.querySelector(".contenedor-caracteristicas")?.classList.toggle("flipped");
  card.querySelector(".contenedor-especialidad")?.classList.toggle("flipped");
  card.querySelector(".img-personaje-frontal")?.classList.toggle("flipped");
  card.querySelector(".personaje-historico-item-trasera")?.classList.toggle("flipped");
}

function activarInteraccionCarta(clon, { permitirFlip = true } = {}) {
  if (!clon) return;
  let startX = 0;

  if (permitirFlip) {
    clon.addEventListener("dblclick", (e) => {
      e.stopPropagation();
      flipCartaHistorica(clon);
    });

    clon.addEventListener("touchstart", (e) => {
      startX = e.touches[0].clientX;
    });

    clon.addEventListener("touchend", (e) => {
      const endX = e.changedTouches[0].clientX;
      const diffX = endX - startX;
      if (Math.abs(diffX) > 50) {
        flipCartaHistorica(clon);
      }
    });
  }

  clon.addEventListener("click", (e) => {
    e.stopPropagation();
  });
}
