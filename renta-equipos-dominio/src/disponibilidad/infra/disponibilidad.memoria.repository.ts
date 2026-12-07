import { ARTICULOS, ARTICULOS_RESERVA, PIEZAS_MANTENIMIENTO, RESERVAS } from "src/datos/renta.equipo.seed";
import { DisponibilidadRepository } from "../repo/disponibilidad.repository";

export class DisponibilidadMemoriaRepository implements DisponibilidadRepository {

    async obtenerExistenciasArticulo(id: number): Promise<{ existencias: number; activo: boolean } | null> {
        const articulo = ARTICULOS.get(id);
        return (articulo) ? { existencias: articulo.existencias, activo: articulo.activo } : null;
    }

    async obtenerPiezasMantenimiento(articuloId: number): Promise<number> {
        let cantidadPiezas = 0;
        [...PIEZAS_MANTENIMIENTO.values()].filter((p) => p.articuloId === articuloId).forEach((p) => cantidadPiezas += p.cantidad);
        return cantidadPiezas;
    }

    async obtenerPiezasMantenimientoPeriodo(articuloId: number, fechaInicio: Date, fechaFin: Date): Promise<number> {
        let cantidadPiezas = 0;
        const piezas = [...PIEZAS_MANTENIMIENTO.values()]
            .filter((p) => p.articuloId === articuloId && (
                (p.fechaInicio <= fechaFin) && (p.fechaTermino >= fechaInicio)
            ));
        piezas.forEach((p) => cantidadPiezas += p.cantidad);
        return cantidadPiezas;
    }

    async obtenerPiezasReservadas(articuloId: number): Promise<number> {
        let piezasReservadas = 0;
        [...ARTICULOS_RESERVA.values()]
            .filter((a) => {
                const estado = RESERVAS.get(a.reservaId)?.estado ?? 'apartada';
                return a.articuloId === articuloId && (estado === 'apartada' || estado === 'entregada');
            })
            .forEach((a) => piezasReservadas += a.cantidad);
        return piezasReservadas;
    }

    async obtenerPiezasReservadasPeriodo(articuloId: number, fechaInicio: Date, fechaFin: Date): Promise<number> {
        let piezasReservadas = 0;
        const reservados = [...ARTICULOS_RESERVA.values()]
            .filter((a) => {
                const reserva = RESERVAS.get(a.reservaId);
                const estado = reserva?.estado ?? 'apartada';
                return a.articuloId === articuloId &&
                    (estado === 'apartada' || estado === 'entregada') &&
                    (reserva?.fechaEntrega ?? new Date()) <= fechaFin &&
                    (reserva?.fechaRecoleccion ?? new Date()) >= fechaInicio;
            });
        reservados.forEach((a) => piezasReservadas += a.cantidad);
        return piezasReservadas;
    }
}