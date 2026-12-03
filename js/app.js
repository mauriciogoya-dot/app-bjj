import { Alumno } from "./classes/Alumno.js";
import { Asistencia } from "./classes/Asistencia.js";

// ==========================================
// 0. INICIALIZACIÓN, CONFIGURACIÓN Y STORAGE
// ==========================================
Alumno.cargarStorage();
Asistencia.cargarStorage();

let configTarifas = JSON.parse(localStorage.getItem("pretorianos_config")) || {
  valorCuota: 45000,
  pagoAlumnoCarlos: 15000,
  serviciosFijosCarlos: 30000,
};

let reglasGraduacion = JSON.parse(
  localStorage.getItem("pretorianos_reglas_graduacion"),
) || {
  Blanco: 40,
  Azul: 50,
  Morado: 50,
  Marrón: 50,
};

let pagosRealizadosCarlos =
  JSON.parse(localStorage.getItem("pretorianos_pagos_carlos")) || {};

// Cargar inputs de tarifas
const inputCfgCuota = document.getElementById("cfg-cuota");
const inputCfgPagoAlumno = document.getElementById("cfg-pago-alumno");
const inputCfgServicios = document.getElementById("cfg-servicios");

function cargarConfiguracionEnInputs() {
  if (inputCfgCuota) {
    inputCfgCuota.value = configTarifas.valorCuota;
    inputCfgPagoAlumno.value = configTarifas.pagoAlumnoCarlos;
    inputCfgServicios.value = configTarifas.serviciosFijosCarlos;
  }
  ["Blanco", "Azul", "Morado", "Marrón"].forEach((faixa) => {
    const el = document.getElementById(`regla-${faixa}`);
    if (el) el.value = reglasGraduacion[faixa] || 40;
  });
}
cargarConfiguracionEnInputs();

document.getElementById("form-config")?.addEventListener("submit", (e) => {
  e.preventDefault();
  configTarifas.valorCuota = parseFloat(inputCfgCuota.value) || 0;
  configTarifas.pagoAlumnoCarlos = parseFloat(inputCfgPagoAlumno.value) || 0;
  configTarifas.serviciosFijosCarlos = parseFloat(inputCfgServicios.value) || 0;

  localStorage.setItem("pretorianos_config", JSON.stringify(configTarifas));
  actualizarDashboardFinanciero();
  alert("¡Tarifas actualizadas con éxito!");
});

document
  .getElementById("form-reglas-graduacion")
  ?.addEventListener("submit", (e) => {
    e.preventDefault();
    ["Blanco", "Azul", "Morado", "Marrón"].forEach((faixa) => {
      const val = parseInt(document.getElementById(`regla-${faixa}`).value);
      reglasGraduacion[faixa] = val > 0 ? val : 40;
    });
    localStorage.setItem(
      "pretorianos_reglas_graduacion",
      JSON.stringify(reglasGraduacion),
    );
    alert("¡Reglas de graduación guardadas!");
  });

const obtenerFechaLocalISO = () => {
  const hoy = new Date();
  const offsetMs = hoy.getTimezoneOffset() * 60000;
  return new Date(hoy.getTime() - offsetMs).toISOString().split("T")[0];
};
const obtenerMesActual = () => obtenerFechaLocalISO().slice(0, 7);

const selectorMesFinanzas = document.getElementById("selector-mes-finanzas");
const selectorMesNomina = document.getElementById("selector-mes-nomina");
const inputPagadoCarlos = document.getElementById("input-pagado-carlos");

selectorMesFinanzas.value = obtenerMesActual();
selectorMesNomina.value = obtenerMesActual();

selectorMesFinanzas.addEventListener("change", (e) => {
  selectorMesNomina.value = e.target.value;
  actualizarDashboardFinanciero();
});

selectorMesNomina.addEventListener("change", (e) => {
  selectorMesFinanzas.value = e.target.value;
  renderizarNomina();
});

if (inputPagadoCarlos) {
  inputPagadoCarlos.addEventListener("input", (e) => {
    const mesSeleccionado = selectorMesFinanzas.value;
    pagosRealizadosCarlos[mesSeleccionado] = parseFloat(e.target.value) || 0;
    localStorage.setItem(
      "pretorianos_pagos_carlos",
      JSON.stringify(pagosRealizadosCarlos),
    );
    actualizarDashboardFinanciero(false);
  });
}

actualizarDashboardFinanciero();

// ==========================================
// 1. NAVEGACIÓN ENTRE PESTAÑAS (TABS)
// ==========================================
const tabButtons = document.querySelectorAll(".tab-btn");
const viewSections = document.querySelectorAll(".view-section");

tabButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const targetTab = button.getAttribute("data-tab");

    tabButtons.forEach((btn) => {
      btn.classList.remove("bg-amber-600", "text-slate-950", "shadow-md");
      btn.classList.add(
        "text-slate-300",
        "hover:bg-slate-700",
        "hover:text-white",
      );
    });
    button.classList.add("bg-amber-600", "text-slate-950", "shadow-md");
    button.classList.remove(
      "text-slate-300",
      "hover:bg-slate-700",
      "hover:text-white",
    );

    viewSections.forEach((section) => {
      section.classList.add("hidden");
      if (section.id === `view-${targetTab}`) {
        section.classList.remove("hidden");
      }
    });

    if (targetTab === "dashboard") actualizarDashboardFinanciero();
    if (targetTab === "nomina") renderizarNomina();
    if (targetTab === "asistencias") inicializarVistaAsistencias();
  });
});

// ==========================================
// 2. REGISTRO DE NUEVOS ALUMNOS
// ==========================================
const formAlumno = document.getElementById("form-alumno");

formAlumno.addEventListener("submit", (e) => {
  e.preventDefault();

  const nombre = document.getElementById("nombre").value.trim();
  const telefono = document.getElementById("telefono").value.trim();
  const fechaNacimiento = document.getElementById("fecha-nacimiento").value;
  const cinturon = document.getElementById("cinturon").value;
  const grados = document.getElementById("grados").value;
  const estado = document.getElementById("estado").value;
  const observaciones = document.getElementById("observaciones").value.trim();

  if (!nombre || !telefono || !fechaNacimiento) return;

  const mesActual = obtenerMesActual();
  const pagosIniciales = {
    [mesActual]: { estado: "Pendiente", monto: 0, medio: "-" },
  };

  const nuevoAlumno = new Alumno(
    nombre,
    telefono,
    fechaNacimiento,
    cinturon,
    grados,
    estado,
    pagosIniciales,
    observaciones,
  );
  nuevoAlumno.guardar();

  formAlumno.reset();
  alert("¡Alumno registrado con éxito en el dojo!");
  document.querySelector('[data-tab="nomina"]').click();
});

// ==========================================
// 3. DASHBOARD Y CALCULADORA FINANCIERA MENSUAL
// ==========================================
function actualizarDashboardFinanciero(sincronizarInputCarlos = true) {
  const mesSeleccionado = selectorMesFinanzas.value;
  const stats = Alumno.obtenerEstadisticas(mesSeleccionado);

  document.getElementById("stat-total").textContent = stats.total;
  document.getElementById("stat-activos").textContent = stats.activos;
  document.getElementById("stat-cuotas").textContent = stats.cuotasAlDia;

  const containerInactivos = document.getElementById(
    "stat-inactivos-container",
  );
  if (stats.inactivos > 0) {
    document.getElementById("stat-inactivos").textContent = stats.inactivos;
    containerInactivos.classList.remove("hidden");
  } else {
    containerInactivos.classList.add("hidden");
  }

  const containerPrueba = document.getElementById("stat-prueba-container");
  if (stats.aPrueba > 0) {
    document.getElementById("stat-aprueba").textContent = stats.aPrueba;
    containerPrueba.classList.remove("hidden");
  } else {
    containerPrueba.classList.add("hidden");
  }

  const containerPendientes = document.getElementById(
    "stat-pendientes-container",
  );
  if (stats.cuotasPendientes > 0) {
    document.getElementById("stat-pendientes").textContent =
      stats.cuotasPendientes;
    containerPendientes.classList.remove("hidden");
  } else {
    containerPendientes.classList.add("hidden");
  }

  const VALOR_CUOTA = configTarifas.valorCuota;
  const PAGO_POR_ALUMNO_CARLOS = configTarifas.pagoAlumnoCarlos;
  const SERVICIOS_FIJOS_CARLOS = configTarifas.serviciosFijosCarlos;

  // Suma los montos reales abonados en el mes
  let recaudacionBruta = 0;
  Alumno.alumnos.forEach((a) => {
    const detalle = a.obtenerDetallePago(mesSeleccionado, VALOR_CUOTA);
    recaudacionBruta += detalle.monto;
  });

  const cantidadAlumnosActivos = stats.activos;
  const totalCarlos =
    cantidadAlumnosActivos * PAGO_POR_ALUMNO_CARLOS +
    (cantidadAlumnosActivos > 0 ? SERVICIOS_FIJOS_CARLOS : 0);

  const pagadoCarlos = pagosRealizadosCarlos[mesSeleccionado] || 0;
  if (sincronizarInputCarlos && inputPagadoCarlos) {
    inputPagadoCarlos.value = pagadoCarlos > 0 ? pagadoCarlos : "";
  }

  const saldoPendienteCarlos = totalCarlos - pagadoCarlos;
  const elPendienteCarlos = document.getElementById("fin-pendiente-carlos");

  if (saldoPendienteCarlos > 0) {
    elPendienteCarlos.textContent = `$${saldoPendienteCarlos.toLocaleString()}`;
    elPendienteCarlos.className = "text-sm font-bold text-rose-400";
  } else if (saldoPendienteCarlos === 0) {
    elPendienteCarlos.textContent = "$0 (Saldado)";
    elPendienteCarlos.className = "text-sm font-bold text-emerald-400";
  } else {
    elPendienteCarlos.textContent = `+$${Math.abs(saldoPendienteCarlos).toLocaleString()} a favor`;
    elPendienteCarlos.className = "text-sm font-bold text-blue-400";
  }

  const gananciaNeta = recaudacionBruta - totalCarlos;

  document.getElementById("fin-recaudacion").textContent =
    `$${recaudacionBruta.toLocaleString()}`;
  document.getElementById("desc-recaudacion").textContent =
    `Cuota base $${VALOR_CUOTA.toLocaleString()}`;

  document.getElementById("fin-carlos").textContent =
    `$${totalCarlos.toLocaleString()}`;
  document.getElementById("desc-carlos").textContent =
    `${cantidadAlumnosActivos} act. × $${PAGO_POR_ALUMNO_CARLOS.toLocaleString()} + $${SERVICIOS_FIJOS_CARLOS.toLocaleString()} serv.`;

  const elGanancia = document.getElementById("fin-ganancia");
  elGanancia.textContent = `$${gananciaNeta.toLocaleString()}`;
  elGanancia.className =
    gananciaNeta >= 0
      ? "text-2xl font-bold text-emerald-400 mt-1"
      : "text-2xl font-bold text-rose-400 mt-1";
}

// ==========================================
// 4. NÓMINA GENERAL, BUSCADOR Y COBRO DE CUOTAS
// ==========================================
let filtroActivoNomina = "Todos";
let textoBusquedaNomina = "";

document.getElementById("buscador-alumnos")?.addEventListener("input", (e) => {
  textoBusquedaNomina = e.target.value.toLowerCase().trim();
  renderizarNomina();
});

document.querySelectorAll(".filtro-btn").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    filtroActivoNomina = e.currentTarget.getAttribute("data-filtro");

    document.querySelectorAll(".filtro-btn").forEach((b) => {
      b.classList.remove("bg-amber-600", "text-slate-950");
      b.classList.add("bg-slate-900", "text-slate-300");
    });
    e.currentTarget.classList.remove("bg-slate-900", "text-slate-300");
    e.currentTarget.classList.add("bg-amber-600", "text-slate-950");

    renderizarNomina();
  });
});

function generarLinkWhatsApp(alumno, mesSeleccionado) {
  const limpio = alumno.telefono.replace(/\D/g, "");
  const numeroAR = limpio.startsWith("54") ? limpio : `549${limpio}`;
  const mensaje = encodeURIComponent(
    `¡Hola ${alumno.nombre.split(" ")[0]}! Te escribo de Carceglia Team Pretorianos para recordarte la cuota del mes (${mesSeleccionado}). ¡Nos vemos en el tatami! 🥋`,
  );
  return `https://wa.me/${numeroAR}?text=${mensaje}`;
}

function renderizarNomina() {
  const tablaAlumnos = document.getElementById("tabla-alumnos");
  tablaAlumnos.innerHTML = "";

  const mesSeleccionado = selectorMesNomina.value;

  const alumnosFiltrados = Alumno.alumnos.filter((a) => {
    const coincideTexto =
      a.nombre.toLowerCase().includes(textoBusquedaNomina) ||
      a.telefono.includes(textoBusquedaNomina);
    if (!coincideTexto) return false;

    const estadoCuota = a.obtenerEstadoCuota(mesSeleccionado);
    const progreso = a.calcularProgresoGraduacion(
      Asistencia.asistencias,
      reglasGraduacion,
    );

    if (filtroActivoNomina === "Activo") return a.estado === "Activo";
    if (filtroActivoNomina === "A prueba") return a.estado === "A prueba";
    if (filtroActivoNomina === "Inactivo") return a.estado === "Inactivo";
    if (filtroActivoNomina === "Con deuda")
      return a.estado === "Activo" && estadoCuota !== "Al día";
    if (filtroActivoNomina === "Listos para graduar") return progreso.listo;

    return true;
  });

  const contadorEl = document.getElementById("contador-resultados-nomina");
  if (contadorEl) {
    contadorEl.textContent = `Mostrando ${alumnosFiltrados.length} de ${Alumno.alumnos.length}`;
  }

  if (alumnosFiltrados.length === 0) {
    tablaAlumnos.innerHTML = `
      <tr>
        <td colspan="6" class="py-8 text-center text-slate-500">No se encontraron alumnos con ese criterio.</td>
      </tr>
    `;
    return;
  }

  alumnosFiltrados.forEach((a) => {
    const tr = document.createElement("tr");
    tr.className =
      "border-b border-slate-700/50 hover:bg-slate-700/30 transition duration-150";

    let colorEstado =
      "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
    if (a.estado === "A prueba")
      colorEstado = "bg-blue-500/10 text-blue-400 border border-blue-500/20";
    if (a.estado === "Inactivo")
      colorEstado = "bg-slate-500/10 text-slate-400 border border-slate-500/20";

    const detallePago = a.obtenerDetallePago(
      mesSeleccionado,
      configTarifas.valorCuota,
    );
    const totalAsistencias = a.obtenerTotalAsistencias(Asistencia.asistencias);
    const asistenciasMes = a.obtenerAsistenciasMensuales(
      Asistencia.asistencias,
      mesSeleccionado,
    );
    const progreso = a.calcularProgresoGraduacion(
      Asistencia.asistencias,
      reglasGraduacion,
    );

    // Badge de estado de cuota + monto real
    let badgeCuota = `<span class="px-2 py-0.5 rounded text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">Pendiente</span>`;
    if (detallePago.estado === "Al día") {
      badgeCuota = `<span class="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Al día · $${detallePago.monto.toLocaleString()}</span>`;
    } else if (detallePago.estado === "Parcial") {
      badgeCuota = `<span class="px-2 py-0.5 rounded text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">Parcial · $${detallePago.monto.toLocaleString()}</span>`;
    }

    tr.innerHTML = `
      <td class="py-3 px-3">
        <div class="font-medium text-white">${a.nombre}</div>
        <div class="text-xs text-slate-400">📞 ${a.telefono}</div>
      </td>
      <td class="py-3 px-3">
        <div class="flex items-center gap-2">
          <span class="text-slate-100 font-medium">${a.cinturon} · ${a.grados} ${a.grados == 1 ? "Grado" : "Grados"}</span>
          ${progreso.listo ? `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">🥋 ¡Listo!</span>` : ""}
        </div>
        ${
          progreso.meta > 0
            ? `<div class="mt-1.5 w-36">
                <div class="flex justify-between text-[10px] text-slate-400 mb-0.5">
                  <span>${progreso.etiqueta}</span>
                  <span>${progreso.actual}/${progreso.meta} clases</span>
                </div>
                <div class="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                  <div class="h-1.5 rounded-full ${progreso.listo ? "bg-emerald-400" : "bg-amber-500"}" style="width: ${progreso.porcentaje}%"></div>
                </div>
              </div>`
            : ""
        }
      </td>
      <td class="py-3 px-3">
        <span class="px-2.5 py-1 text-xs font-semibold rounded-full ${colorEstado}">${a.estado}</span>
      </td>
      <td class="py-3 px-3">
        <div class="flex flex-col items-start gap-1">
          ${badgeCuota}
          ${detallePago.monto > 0 ? `<span class="text-[10px] text-slate-400">${detallePago.medio}</span>` : ""}
        </div>
      </td>
      <td class="py-3 px-3 font-bold text-amber-400">
        ${asistenciasMes} <span class="text-xs text-slate-400 font-normal">/ ${totalAsistencias} total</span>
      </td>
      <td class="py-3 px-3 text-center">
        <div class="flex items-center justify-center gap-1.5 flex-wrap">
          <button data-id="${a.id}" class="btn-cobrar bg-amber-600 hover:bg-amber-700 text-slate-950 font-bold text-xs px-2.5 py-1.5 rounded transition">
            Cobrar
          </button>
          ${
            detallePago.estado !== "Al día" && a.estado === "Activo"
              ? `<a href="${generarLinkWhatsApp(a, mesSeleccionado)}" target="_blank" class="bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400 border border-emerald-500/30 text-xs px-2 py-1.5 rounded transition" title="Avisar por WhatsApp">
                  📲 Avisar
                </a>`
              : ""
          }
          <button data-id="${a.id}" class="btn-perfil bg-slate-700 hover:bg-slate-600 text-white text-xs px-2.5 py-1.5 rounded transition" title="Ver Perfil">
            Perfil
          </button>
          <button data-id="${a.id}" class="btn-eliminar text-slate-400 hover:text-rose-400 p-1 rounded transition" title="Eliminar">
            🗑️
          </button>
        </div>
      </td>
    `;

    tablaAlumnos.appendChild(tr);
  });

  document.querySelectorAll(".btn-cobrar").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = e.currentTarget.getAttribute("data-id");
      abrirModalCobro(id);
    });
  });

  document.querySelectorAll(".btn-perfil").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = e.currentTarget.getAttribute("data-id");
      mostrarPerfilAlumno(id);
    });
  });

  document.querySelectorAll(".btn-eliminar").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = e.currentTarget.getAttribute("data-id");
      if (confirm("¿Estás seguro de eliminar este alumno del sistema?")) {
        Alumno.eliminar(id);
        renderizarNomina();
        actualizarDashboardFinanciero();
      }
    });
  });
}

// ==========================================
// MODAL DE COBRO DE CUOTA CON MONTO REAL
// ==========================================
const modalCobro = document.getElementById("modal-cobro");
const formRegistrarCobro = document.getElementById("form-registrar-cobro");
const inputCobroMonto = document.getElementById("cobro-monto");
const selectCobroMedio = document.getElementById("cobro-medio");

function abrirModalCobro(alumnoId) {
  const alumno = Alumno.buscarPorId(alumnoId);
  if (!alumno) return;

  const mesSeleccionado = selectorMesNomina.value;
  const detalle = alumno.obtenerDetallePago(
    mesSeleccionado,
    configTarifas.valorCuota,
  );

  document.getElementById("cobro-alumno-id").value = alumno.id;
  document.getElementById("cobro-mes-titulo").textContent = mesSeleccionado;
  document.getElementById("cobro-alumno-nombre").textContent = alumno.nombre;

  // Si estaba pendiente, precargamos con el valor fijo de la cuota para agilizar
  inputCobroMonto.value =
    detalle.monto > 0 ? detalle.monto : configTarifas.valorCuota;
  selectCobroMedio.value = detalle.medio !== "-" ? detalle.medio : "Efectivo";

  modalCobro.classList.remove("hidden");
  modalCobro.classList.add("flex");
}

function cerrarModalCobro() {
  modalCobro.classList.add("hidden");
  modalCobro.classList.remove("flex");
}

document
  .getElementById("cerrar-modal-cobro")
  ?.addEventListener("click", cerrarModalCobro);
document
  .getElementById("btn-cancelar-cobro")
  ?.addEventListener("click", cerrarModalCobro);

document
  .getElementById("btn-preset-completa")
  ?.addEventListener("click", () => {
    inputCobroMonto.value = configTarifas.valorCuota;
  });
document.getElementById("btn-preset-parcial")?.addEventListener("click", () => {
  inputCobroMonto.value = Math.round(configTarifas.valorCuota / 2);
});
document
  .getElementById("btn-preset-pendiente")
  ?.addEventListener("click", () => {
    inputCobroMonto.value = 0;
  });

formRegistrarCobro?.addEventListener("submit", (e) => {
  e.preventDefault();
  const alumnoId = document.getElementById("cobro-alumno-id").value;
  const alumno = Alumno.buscarPorId(alumnoId);
  if (!alumno) return;

  const mesSeleccionado = selectorMesNomina.value;
  const monto = parseFloat(inputCobroMonto.value) || 0;
  const medio = selectCobroMedio.value;

  let estadoCalculado = "Pendiente";
  if (monto >= configTarifas.valorCuota && monto > 0) {
    estadoCalculado = "Al día";
  } else if (monto > 0) {
    estadoCalculado = "Parcial";
  }

  alumno.registrarPago(mesSeleccionado, estadoCalculado, monto, medio);
  cerrarModalCobro();
  renderizarNomina();
  actualizarDashboardFinanciero();
});

// ==========================================
// 5. CONTROL DE ASISTENCIAS POR FECHA Y TURNO
// ==========================================
const inputFechaAsistencia = document.getElementById("input-fecha-asistencia");
const inputTurnoAsistencia = document.getElementById("input-turno-asistencia");

function inicializarVistaAsistencias() {
  if (!inputFechaAsistencia.value) {
    inputFechaAsistencia.value = obtenerFechaLocalISO();
  }

  renderizarListaAsistenciasDiarias();

  inputFechaAsistencia.removeEventListener(
    "change",
    renderizarListaAsistenciasDiarias,
  );
  inputFechaAsistencia.addEventListener(
    "change",
    renderizarListaAsistenciasDiarias,
  );

  inputTurnoAsistencia.removeEventListener(
    "change",
    renderizarListaAsistenciasDiarias,
  );
  inputTurnoAsistencia.addEventListener(
    "change",
    renderizarListaAsistenciasDiarias,
  );
}

function renderizarListaAsistenciasDiarias() {
  const tablaAsistenciaDiaria = document.getElementById(
    "tabla-asistencia-diaria",
  );
  tablaAsistenciaDiaria.innerHTML = "";

  const fechaSeleccionada = inputFechaAsistencia.value;
  const turnoSeleccionado = inputTurnoAsistencia.value;
  const alumnosActivos = Alumno.alumnos.filter(
    (a) => a.estado === "Activo" || a.estado === "A prueba",
  );

  if (alumnosActivos.length === 0) {
    tablaAsistenciaDiaria.innerHTML = `
      <tr>
        <td colspan="4" class="py-8 text-center text-slate-500">No hay alumnos activos o a prueba para pasar lista.</td>
      </tr>
    `;
    return;
  }

  alumnosActivos.forEach((a) => {
    const tr = document.createElement("tr");
    tr.className =
      "border-b border-slate-700/50 hover:bg-slate-700/30 transition duration-150";

    const estaPresente = Asistencia.existeAsistencia(
      a.id,
      fechaSeleccionada,
      turnoSeleccionado,
    );
    const totalHistorico = a.obtenerTotalAsistencias(Asistencia.asistencias);

    tr.innerHTML = `
      <td class="py-3 px-3 text-center">
        <input type="checkbox" data-id="${a.id}" class="check-asistencia w-5 h-5 accent-amber-600 cursor-pointer" ${estaPresente ? "checked" : ""}>
      </td>
      <td class="py-3 px-3 font-medium text-white">${a.nombre}</td>
      <td class="py-3 px-3 text-slate-300">${a.cinturon} (${a.grados} Grados)</td>
      <td class="py-3 px-3 text-center font-bold text-amber-400">${totalHistorico}</td>
    `;

    tablaAsistenciaDiaria.appendChild(tr);
  });

  document.querySelectorAll(".check-asistencia").forEach((chk) => {
    chk.addEventListener("change", (e) => {
      const alumnoId = e.currentTarget.getAttribute("data-id");
      const fecha = inputFechaAsistencia.value;
      const turno = inputTurnoAsistencia.value;

      if (e.currentTarget.checked) {
        const nuevaAsistencia = new Asistencia(alumnoId, fecha, turno);
        nuevaAsistencia.guardar();
      } else {
        Asistencia.asistencias = Asistencia.asistencias.filter(
          (asist) =>
            !(
              asist.alumnoId === alumnoId &&
              asist.fecha === fecha &&
              asist.turno === turno
            ),
        );
        Asistencia.sincronizarStorage();
      }

      renderizarListaAsistenciasDiarias();
    });
  });
}

// ==========================================
// 6. MODAL DE PERFIL INDIVIDUAL Y EDICIÓN
// ==========================================
const modalPerfil = document.getElementById("modal-perfil");
const contenidoPerfil = document.getElementById("contenido-perfil");
const cerrarModal = document.getElementById("cerrar-modal");

cerrarModal.addEventListener("click", () => {
  modalPerfil.classList.add("hidden");
  modalPerfil.classList.remove("flex");
});

function mostrarPerfilAlumno(id) {
  const alumno = Alumno.buscarPorId(id);
  if (!alumno) return;

  const mesSeleccionado = selectorMesNomina.value;
  const detallePago = alumno.obtenerDetallePago(
    mesSeleccionado,
    configTarifas.valorCuota,
  );
  const totalAsistencias = alumno.obtenerTotalAsistencias(
    Asistencia.asistencias,
  );
  const edad = alumno.calcularEdad();

  contenidoPerfil.innerHTML = `
    <div class="border-b border-slate-700 pb-3 flex justify-between items-start">
      <div>
        <h3 class="text-2xl font-bold text-amber-500">${alumno.nombre}</h3>
        <p class="text-xs text-slate-400">📞 ${alumno.telefono} | 📅 Nac: ${alumno.fechaNacimiento} (${edad} años)</p>
      </div>
      <button id="btn-modo-editar" class="bg-amber-600/20 hover:bg-amber-600/40 text-amber-400 border border-amber-500/30 text-xs px-3 py-1.5 rounded-lg transition">
        ✏️ Editar Ficha
      </button>
    </div>
    
    <div id="seccion-vista-perfil" class="space-y-4">
      <div class="grid grid-cols-2 gap-4 text-sm">
        <div class="bg-slate-900 p-3 rounded-lg border border-slate-700">
          <span class="text-xs text-slate-400 block">Cinturón y Grados</span>
          <span class="font-bold text-white">${alumno.cinturon} - ${alumno.grados} Grados</span>
        </div>
        <div class="bg-slate-900 p-3 rounded-lg border border-slate-700">
          <span class="text-xs text-slate-400 block">Asistencias Totales</span>
          <span class="font-bold text-amber-400 text-lg">${totalAsistencias} clases</span>
        </div>
        <div class="bg-slate-900 p-3 rounded-lg border border-slate-700">
          <span class="text-xs text-slate-400 block">Condición Alumno</span>
          <span class="font-bold text-emerald-400">${alumno.estado}</span>
        </div>
        <div class="bg-slate-900 p-3 rounded-lg border border-slate-700">
          <span class="text-xs text-slate-400 block">Cuota (${mesSeleccionado})</span>
          <span class="font-bold text-blue-400">${detallePago.estado} ($${detallePago.monto.toLocaleString()})</span>
        </div>
      </div>

      <div>
        <label class="block text-xs text-slate-400 uppercase mb-1">Observaciones / Seminarios / Torneos</label>
        <div class="bg-slate-900 p-3 rounded-lg border border-slate-700 text-sm text-slate-300 min-h-[60px]">
          ${alumno.observaciones || '<span class="italic text-slate-500">Sin observaciones registradas.</span>'}
        </div>
      </div>
    </div>

    <form id="form-editar-alumno" class="space-y-3 hidden">
      <h4 class="text-sm font-semibold text-amber-400 border-b border-slate-700 pb-1">Modificar Datos del Alumno</h4>
      
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
        <div>
          <label class="block text-xs text-slate-400 mb-1">Nombre y Apellido</label>
          <input type="text" id="edit-nombre" value="${alumno.nombre}" required class="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded text-white">
        </div>
        <div>
          <label class="block text-xs text-slate-400 mb-1">Teléfono</label>
          <input type="tel" id="edit-telefono" value="${alumno.telefono}" required class="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded text-white">
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
        <div>
          <label class="block text-xs text-slate-400 mb-1">Fecha de Nacimiento</label>
          <input type="date" id="edit-fecha" value="${alumno.fechaNacimiento}" required class="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded text-white">
        </div>
        <div>
          <label class="block text-xs text-slate-400 mb-1">Condición</label>
          <select id="edit-estado" class="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded text-white">
            <option value="Activo" ${alumno.estado === "Activo" ? "selected" : ""}>Activo</option>
            <option value="A prueba" ${alumno.estado === "A prueba" ? "selected" : ""}>A prueba</option>
            <option value="Inactivo" ${alumno.estado === "Inactivo" ? "selected" : ""}>Inactivo</option>
          </select>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
        <div>
          <label class="block text-xs text-slate-400 mb-1">Cinturón</label>
          <select id="edit-cinturon" class="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded text-white">
            <option value="Blanco" ${alumno.cinturon === "Blanco" ? "selected" : ""}>Blanco</option>
            <option value="Azul" ${alumno.cinturon === "Azul" ? "selected" : ""}>Azul</option>
            <option value="Morado" ${alumno.cinturon === "Morado" ? "selected" : ""}>Morado</option>
            <option value="Marrón" ${alumno.cinturon === "Marrón" ? "selected" : ""}>Marrón</option>
            <option value="Negro" ${alumno.cinturon === "Negro" ? "selected" : ""}>Negro</option>
          </select>
        </div>
        <div>
          <label class="block text-xs text-slate-400 mb-1">Grados (Tiras)</label>
          <select id="edit-grados" class="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded text-white">
            <option value="0" ${alumno.grados === 0 ? "selected" : ""}>0 Grados</option>
            <option value="1" ${alumno.grados === 1 ? "selected" : ""}>1 Grado</option>
            <option value="2" ${alumno.grados === 2 ? "selected" : ""}>2 Grados</option>
            <option value="3" ${alumno.grados === 3 ? "selected" : ""}>3 Grados</option>
            <option value="4" ${alumno.grados === 4 ? "selected" : ""}>4 Grados</option>
          </select>
        </div>
      </div>

      <div class="text-sm">
        <label class="block text-xs text-slate-400 mb-1">Observaciones</label>
        <textarea id="edit-observaciones" rows="2" class="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded text-white">${alumno.observaciones || ""}</textarea>
      </div>

      <div class="flex justify-end space-x-2 pt-2">
        <button type="button" id="btn-cancelar-edit" class="bg-slate-700 hover:bg-slate-600 text-slate-200 px-3 py-1.5 rounded text-xs transition">Cancelar</button>
        <button type="submit" class="bg-amber-600 hover:bg-amber-700 text-slate-950 font-bold px-4 py-1.5 rounded text-xs transition">Guardar Cambios</button>
      </div>
    </form>
  `;

  modalPerfil.classList.remove("hidden");
  modalPerfil.classList.add("flex");

  const btnModoEditar = document.getElementById("btn-modo-editar");
  const seccionVista = document.getElementById("seccion-vista-perfil");
  const formEditar = document.getElementById("form-editar-alumno");
  const btnCancelarEdit = document.getElementById("btn-cancelar-edit");

  btnModoEditar.onclick = () => {
    seccionVista.classList.add("hidden");
    formEditar.classList.remove("hidden");
    btnModoEditar.classList.add("hidden");
  };

  btnCancelarEdit.onclick = () => {
    formEditar.classList.add("hidden");
    seccionVista.classList.remove("hidden");
    btnModoEditar.classList.remove("hidden");
  };

  formEditar.onsubmit = (e) => {
    e.preventDefault();
    const nuevosDatos = {
      nombre: document.getElementById("edit-nombre").value.trim(),
      telefono: document.getElementById("edit-telefono").value.trim(),
      fechaNacimiento: document.getElementById("edit-fecha").value,
      cinturon: document.getElementById("edit-cinturon").value,
      grados: document.getElementById("edit-grados").value,
      estado: document.getElementById("edit-estado").value,
      observaciones: document.getElementById("edit-observaciones").value.trim(),
    };

    alumno.actualizarDatos(nuevosDatos);
    renderizarNomina();
    actualizarDashboardFinanciero();
    mostrarPerfilAlumno(alumno.id);
  };
}
