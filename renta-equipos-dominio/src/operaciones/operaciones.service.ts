import { Inject, Injectable } from '@nestjs/common';
import { BITACORA_REPOSITORY } from './operaciones.tokens';
import type { BitacoraReservaRepository } from './repositorios/bitacora.reserva.repository';
import { ReservasService } from 'src/reservas/reservas.service';
import {
    BitacoraReserva,
    NuevoInspeccionPieza,
    RegistroEntradaBitacora,
    porcentajeGarantia,
} from 'src/dominio/entidades';
import {
    DepositoGarantiaRequeridoError,
    EstadoReservaInvalidoError,
    FechasInvalidasError,
    ReservaNoEncontradaError
} from 'src/dominio/errores';

@Injectable()
export class OperacionesService {

    constructor(
        @Inject(BITACORA_REPOSITORY)
        private readonly bitacoraRepo: BitacoraReservaRepository,
        private readonly reservasService: ReservasService
    ) {}

    async listarBitacoras(): Promise<BitacoraReserva[]> {
        return this.bitacoraRepo.listar();
    }

    async buscarBitacoraPorId(id: number): Promise<BitacoraReserva | null> {
        return this.bitacoraRepo.buscarPorId(id);
    }

    async buscarBitacoraPorReserva(reservaId: number): Promise<BitacoraReserva | null> {
        return this.bitacoraRepo.buscarPorReserva(reservaId);
    }

    async registrarEntrega(reservaId: number): Promise<BitacoraReserva> {
        const reserva = await this.reservasService.buscarPorId(reservaId);
        if (!reserva) throw new ReservaNoEncontradaError(reservaId);
        if (reserva.estado !== 'apartada') throw new EstadoReservaInvalidoError();

        const fechaActual = fechaLocal(new Date());
        const fechaEntrega = fechaUtc(reserva.fechaEntrega);
        const fechaRecoleccion = fechaUtc(reserva.fechaRecoleccion);
        if (fechaActual < fechaEntrega || fechaActual >= fechaRecoleccion) {
            throw new FechasInvalidasError(
                `La reserva solo puede entregarse desde el ${fechaEntrega} y antes del ${fechaRecoleccion}.`,
            );
        }

        const depositoGarantia = await this.reservasService.obtenerGarantiaPorReserva(reserva.id);
        if (!depositoGarantia || !depositoGarantia.confirmado) {
            throw new DepositoGarantiaRequeridoError();
        }

        const nuevaBitacora: RegistroEntradaBitacora = {
            reservaId: reservaId,
            montoTotalGarantia: depositoGarantia.monto
        };
        const bitacora = await this.bitacoraRepo.entregar(nuevaBitacora);
        if (!bitacora) throw new EstadoReservaInvalidoError();
        return bitacora;
    }

    async registrarRecoleccion(
        bitacoraId: number,
        inspeccionesPiezas: NuevoInspeccionPieza[]
    ): Promise<BitacoraReserva | null> {
        const bitacora = await this.bitacoraRepo.buscarPorId(bitacoraId);
        if (!bitacora) return null;
        if (bitacora.fechaHoraRecolectada) {
            throw new EstadoReservaInvalidoError(
                'La bitácora ya tiene registrada la recolección.'
            );
        }

        const reserva = await this.reservasService.buscarPorId(bitacora.reservaId);
        if (!reserva) throw new ReservaNoEncontradaError(bitacora.reservaId);
        if (reserva.estado !== 'entregada') throw new EstadoReservaInvalidoError();

        const articulosReservados = await this.reservasService.buscarArticulosPorReserva(
            bitacora.reservaId
        );
        const diasRenta = Math.round(
            (reserva.fechaRecoleccion.getTime() - reserva.fechaEntrega.getTime()) / 86_400_000,
        );
        if (diasRenta <= 0) throw new FechasInvalidasError();
        let garantiaDisponible = bitacora.montoTotalGarantia;
        const articulosInspeccionados = new Set<number>();
        for (const inspeccion of inspeccionesPiezas) {
            if (articulosInspeccionados.has(inspeccion.articuloReservadoId)) {
                throw new EstadoReservaInvalidoError(
                    `El artículo reservado ${inspeccion.articuloReservadoId} aparece más de una vez en las inspecciones.`
                );
            }
            articulosInspeccionados.add(inspeccion.articuloReservadoId);

            const articuloReservado = articulosReservados.find(
                (articulo) => articulo.id === inspeccion.articuloReservadoId
            );
            if (!articuloReservado) {
                throw new EstadoReservaInvalidoError(
                    `El artículo reservado ${inspeccion.articuloReservadoId} no pertenece a la reserva ${bitacora.reservaId}.`
                );
            }
            const piezasInspeccionadas =
                inspeccion.piezasCompletas +
                (inspeccion.piezasDaniadas ?? 0) +
                (inspeccion.piezasFaltantes ?? 0);
            if (
                !Number.isInteger(inspeccion.piezasCompletas) ||
                inspeccion.piezasCompletas < 0 ||
                !Number.isInteger(inspeccion.piezasDaniadas ?? 0) ||
                (inspeccion.piezasDaniadas ?? 0) < 0 ||
                !Number.isInteger(inspeccion.piezasFaltantes ?? 0) ||
                (inspeccion.piezasFaltantes ?? 0) < 0 ||
                piezasInspeccionadas !== articuloReservado.cantidad
            ) {
                throw new EstadoReservaInvalidoError(
                    `La cantidad inspeccionada del artículo reservado ${articuloReservado.id} debe coincidir con la cantidad de la reserva.`
                );
            }
            const piezasConDeduccion =
                (inspeccion.piezasDaniadas ?? 0) + (inspeccion.piezasFaltantes ?? 0);
            const deduccionSolicitada = Math.round(
                articuloReservado.precioUnitario *
                    diasRenta *
                    porcentajeGarantia *
                    piezasConDeduccion *
                    100,
            ) / 100;
            const montoGarantia = Math.min(deduccionSolicitada, garantiaDisponible);
            inspeccion.montoGarantia = montoGarantia;
            garantiaDisponible = Math.round((garantiaDisponible - montoGarantia) * 100) / 100;
        }

        if (articulosInspeccionados.size !== articulosReservados.length) {
            throw new EstadoReservaInvalidoError(
                'Se deben inspeccionar todos los artículos reservados antes de registrar la recolección.',
            );
        }

        const montoDescontadoGarantia =
            Math.round((bitacora.montoTotalGarantia - garantiaDisponible) * 100) / 100;
        const recolectada = await this.bitacoraRepo.recolectar(
            bitacoraId,
            inspeccionesPiezas,
            montoDescontadoGarantia,
            garantiaDisponible,
        );
        if (!recolectada) throw new EstadoReservaInvalidoError();
        return recolectada;
    }

}

function fechaUtc(fecha: Date): string {
    return fecha.toISOString().slice(0, 10);
}

function fechaLocal(fecha: Date): string {
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${fecha.getFullYear()}-${mes}-${dia}`;
}
