export function limitesPeriodoUtc(fechaInicio: Date, fechaFin: Date) {
    return {
        inicioInclusivo: new Date(Date.UTC(
            fechaInicio.getUTCFullYear(),
            fechaInicio.getUTCMonth(),
            fechaInicio.getUTCDate(),
        )),
        finExclusivo: new Date(Date.UTC(
            fechaFin.getUTCFullYear(),
            fechaFin.getUTCMonth(),
            fechaFin.getUTCDate() + 1,
        )),
    };
}