async function inicializarPerfil() {
  try {
    const datosUsuario = await obtenerDatosUsuario();
    const nivelInfo = await obtenerNivelUsuario();
    renderizarUsuario(datosUsuario);
    renderizarNivel(nivelInfo);
    configurarAccionesPerfil();
  } catch (error) {
    if (error.message === "No autenticado") {
      window.location.href = "/auth/";
    } else {
      console.error("Error al cargar estadísticas:", error);
    }
  }
}

function configurarAccionesPerfil() {
  const btnMostrarBorrar = document.getElementById("btnMostrarBorrarProgreso");
  const formBorrar = document.getElementById("formBorrarProgreso");
  const btnCancelarBorrar = document.getElementById(
    "btnCancelarBorrarProgreso",
  );
  const inputBorrar = document.getElementById("confirmacionBorrarProgreso");
  const estadoBorrar = document.getElementById("estadoBorrarProgreso");

  const btnMostrarEliminar = document.getElementById(
    "btnMostrarEliminarCuenta",
  );
  const formEliminar = document.getElementById("formEliminarCuenta");
  const btnCancelarEliminar = document.getElementById(
    "btnCancelarEliminarCuenta",
  );
  const inputPassword = document.getElementById("passwordEliminarCuenta");
  const inputEliminar = document.getElementById("confirmacionEliminarCuenta");
  const estadoEliminar = document.getElementById("estadoEliminarCuenta");

  if (formBorrar && btnMostrarBorrar) {
    btnMostrarBorrar.addEventListener("click", () => {
      formBorrar.hidden = false;
      btnMostrarBorrar.hidden = true;
      estadoBorrar.textContent = "";
      estadoBorrar.className = "perfil-accion-estado";
      inputBorrar.value = "";
      inputBorrar.focus();
    });

    btnCancelarBorrar?.addEventListener("click", () => {
      formBorrar.hidden = true;
      btnMostrarBorrar.hidden = false;
      inputBorrar.value = "";
      estadoBorrar.textContent = "";
      estadoBorrar.className = "perfil-accion-estado";
    });

    formBorrar.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const confirmacion = inputBorrar.value.trim().toUpperCase();
      if (confirmacion !== "BORRAR") {
        mostrarEstadoAccion(
          estadoBorrar,
          "Escribe BORRAR para confirmar.",
          "error",
        );
        return;
      }

      alternarFormulario(formBorrar, true);
      mostrarEstadoAccion(estadoBorrar, "Borrando progreso...", "cargando");
      try {
        await borrarProgresoUsuario(confirmacion);
        mostrarEstadoAccion(
          estadoBorrar,
          "Progreso borrado. Actualizando perfil...",
          "ok",
        );
        await cargarVista("perfil");
      } catch (error) {
        mostrarEstadoAccion(
          estadoBorrar,
          error.message || "No se pudo borrar el progreso.",
          "error",
        );
        alternarFormulario(formBorrar, false);
      }
    });
  }

  if (formEliminar && btnMostrarEliminar) {
    btnMostrarEliminar.addEventListener("click", () => {
      formEliminar.hidden = false;
      btnMostrarEliminar.hidden = true;
      estadoEliminar.textContent = "";
      estadoEliminar.className = "perfil-accion-estado";
      inputPassword.value = "";
      inputEliminar.value = "";
      inputPassword.focus();
    });

    btnCancelarEliminar?.addEventListener("click", () => {
      formEliminar.hidden = true;
      btnMostrarEliminar.hidden = false;
      inputPassword.value = "";
      inputEliminar.value = "";
      estadoEliminar.textContent = "";
      estadoEliminar.className = "perfil-accion-estado";
    });

    formEliminar.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const password = inputPassword.value;
      const confirmacion = inputEliminar.value.trim().toUpperCase();

      if (!password) {
        mostrarEstadoAccion(estadoEliminar, "Ingresa tu contraseña.", "error");
        return;
      }
      if (confirmacion !== "ELIMINAR") {
        mostrarEstadoAccion(
          estadoEliminar,
          "Escribe ELIMINAR para confirmar.",
          "error",
        );
        return;
      }

      alternarFormulario(formEliminar, true);
      mostrarEstadoAccion(estadoEliminar, "Eliminando cuenta...", "cargando");
      try {
        await eliminarCuentaUsuario(password, confirmacion);
        window.csrfToken = null;
        window.location.href = "/";
      } catch (error) {
        mostrarEstadoAccion(
          estadoEliminar,
          error.message || "No se pudo eliminar la cuenta.",
          "error",
        );
        alternarFormulario(formEliminar, false);
      }
    });
  }
}

function alternarFormulario(formulario, deshabilitado) {
  formulario.querySelectorAll("input, button").forEach((elemento) => {
    elemento.disabled = deshabilitado;
  });
}

function mostrarEstadoAccion(elemento, mensaje, tipo) {
  if (!elemento) return;
  elemento.textContent = mensaje;
  elemento.className =
    `perfil-accion-estado ${tipo ? `es-${tipo}` : ""}`.trim();
}
