export class Alumno {
  static alumnos = [];

  constructor(
    nombre,
    telefono,
    fechaNacimiento,
    cinturon,
    grados,
    estado,
    pagos = {},
    observaciones = "",
    id = null,
  ) {
    this.id =
      id || Date.now().toString() + Math.random().toString(36).substring(2, 7);
    this.nombre = nombre;
    this.telefono = telefono;
    this.fechaNacimiento = fechaNacimiento;
    this.cinturon = cinturon;
    this.grados = parseInt(grados);
    this.estado = estado; // 'Activo', 'A prueba', 'Inactivo'
    // pagos soporta formato antiguo ('Al día') y nuevo ({ estado: 'Al día', monto: 45000, medio: 'Transferencia' })
    this.pagos = pagos;
    this.observaciones = observaciones;
  }

  guardar() {
    Alumno.alumnos.push(this);
    Alumno.sincronizarStorage();
  }

  // Normaliza el pago del mes para compatibilidad con datos anteriores
  obtenerDetallePago(mesAnio, valorCuotaDefault = 45000) {
    const registro = this.pagos[mesAnio];
    if (!registro || registro === "Pendiente") {
      return { estado: "Pendiente", monto: 0, medio: "-" };
    }
    if (typeof registro === "string") {
      const monto =
        registro === "Al día"
          ? valorCuotaDefault
          : registro === "Parcial"
            ? valorCuotaDefault / 2
            : 0;
      return { estado: registro, monto, medio: "Efectivo" };
    }
    return {
      estado: registro.estado || "Pendiente",
      monto: parseFloat(registro.monto) || 0,
      medio: registro.medio || "Efectivo",
    };
  }

  obtenerEstadoCuota(mesAnio) {
    return this.obtenerDetallePago(mesAnio).estado;
  }

  registrarPago(mesAnio, estado, monto, medio = "Efectivo") {
    this.pagos[mesAnio] = {
      estado,
      monto: parseFloat(monto) || 0,
      medio,
    };
    Alumno.sincronizarStorage();
  }

  static sincronizarStorage() {
    localStorage.setItem("pretorianos_alumnos", JSON.stringify(Alumno.alumnos));
  }

  static cargarStorage() {
    const alumnosStorage = localStorage.getItem("pretorianos_alumnos");
    if (alumnosStorage) {
      const datos = JSON.parse(alumnosStorage);
      Alumno.alumnos = datos.map(
        (a) =>
          new Alumno(
            a.nombre,
            a.telefono,
            a.fechaNacimiento,
            a.cinturon,
            a.grados,
            a.estado,
            a.pagos || {},
            a.observaciones,
            a.id,
          ),
      );
    } else {
      Alumno.alumnos = [];
    }
  }

  obtenerTotalAsistencias(asistenciasGlobales) {
    return asistenciasGlobales.filter((a) => a.alumnoId === this.id).length;
  }

  obtenerAsistenciasMensuales(asistenciasGlobales, mesAnio) {
    return asistenciasGlobales.filter(
      (a) => a.alumnoId === this.id && a.fecha.startsWith(mesAnio),
    ).length;
  }

  // Calcula progreso hacia el próximo grado o cambio de faixa según reglas configuradas
  calcularProgresoGraduacion(asistenciasGlobales, reglasGraduacion) {
    const totalClases = this.obtenerTotalAsistencias(asistenciasGlobales);
    const clasesPorGrado = reglasGraduacion[this.cinturon] || 40;

    if (this.cinturon === "Negro" || clasesPorGrado <= 0) {
      return {
        etiqueta: "Faixa Preta",
        actual: totalClases,
        meta: 0,
        porcentaje: 100,
        listo: false,
      };
    }

    // Meta acumulada según grado actual (ej: si tiene 1 grado y son 40 por grado, busca llegar a 80 para el 2º)
    const siguienteGrado = this.grados + 1;
    const metaClases = siguienteGrado * clasesPorGrado;
    const clasesEnTramo = Math.max(
      0,
      totalClases - this.grados * clasesPorGrado,
    );
    const porcentaje = Math.min(
      100,
      Math.round((clasesEnTramo / clasesPorGrado) * 100),
    );
    const listo = totalClases >= metaClases;

    const etiqueta =
      this.grados < 4 ? `${siguienteGrado}.º grado` : "Cambio de cinturón";

    return {
      etiqueta,
      actual: clasesEnTramo,
      meta: clasesPorGrado,
      totalClases,
      metaTotal: metaClases,
      porcentaje,
      listo,
    };
  }

  static eliminar(id) {
    Alumno.alumnos = Alumno.alumnos.filter((a) => a.id !== id);
    Alumno.sincronizarStorage();
  }

  static buscarPorId(id) {
    return Alumno.alumnos.find((a) => a.id === id);
  }

  static obtenerEstadisticas(mesAnio) {
    const total = Alumno.alumnos.length;
    const listaActivos = Alumno.alumnos.filter((a) => a.estado === "Activo");
    const activos = listaActivos.length;
    const aPrueba = Alumno.alumnos.filter(
      (a) => a.estado === "A prueba",
    ).length;
    const inactivos = Alumno.alumnos.filter(
      (a) => a.estado === "Inactivo",
    ).length;

    const cuotasAlDia = listaActivos.filter(
      (a) => a.obtenerEstadoCuota(mesAnio) === "Al día",
    ).length;
    const cuotasPendientes = activos - cuotasAlDia;

    return {
      total,
      activos,
      aPrueba,
      inactivos,
      cuotasAlDia,
      cuotasPendientes,
    };
  }

  calcularEdad() {
    if (!this.fechaNacimiento) return "N/D";
    const hoy = new Date();
    const cumple = new Date(`${this.fechaNacimiento}T00:00:00`);
    let edad = hoy.getFullYear() - cumple.getFullYear();
    const m = hoy.getMonth() - cumple.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < cumple.getDate())) {
      edad--;
    }
    return edad;
  }

  actualizarDatos(nuevosDatos) {
    this.nombre = nuevosDatos.nombre;
    this.telefono = nuevosDatos.telefono;
    this.fechaNacimiento = nuevosDatos.fechaNacimiento;
    this.cinturon = nuevosDatos.cinturon;
    this.grados = parseInt(nuevosDatos.grados);
    this.estado = nuevosDatos.estado;
    this.observaciones = nuevosDatos.observaciones;
    Alumno.sincronizarStorage();
  }
}
