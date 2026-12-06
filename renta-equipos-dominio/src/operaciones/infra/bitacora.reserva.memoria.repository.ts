import { BITACORAS, INSPECIONES_PIEZA, RESERVAS } from "src/datos/renta.equipo.seed";
import { DEPOSITOS_GARANTIA } from "src/datos/renta.equipo.seed";
import { BitacoraReservaRepository } from "../repositorios/bitacora.reserva.repository";
import { BitacoraReserva, InspeccionPieza, NuevoInspeccionPieza, RegistroEntradaBitacora } from "src/dominio/entidades";

export class BitacoraReservaMemoriaRepository implements BitacoraReservaRepository {

    private proximoBitacoraId = Math.max(0, ...BITACORAS.keys()) + 1;
    private proximoInspeccionId = Math.max(0, ...INSPECIONES_PIEZA.keys()) + 1;

    async listar(): Promise<BitacoraReserva[]> {
        return [...BITACORAS.values()];
    }

    async buscarPorId(id: number): Promise<BitacoraReserva | null> {
        const bitacora = BITACORAS.get(id);
        return (bitacora) ? bitacora : null;
    }

    async buscarPorReserva(idReserva: number): Promise<BitacoraReserva | null> {
        const bitacora = [...BITACORAS.values()].find((b) => b.reservaId === idReserva);
        return (bitacora) ? bitacora : null;
    }

    async entregar(datos: RegistroEntradaBitacora): Promise<BitacoraReserva | null> {
        const reserva = RESERVAS.get(datos.reservaId);
        if (!reserva) return null;

        const id = this.proximoBitacoraId;
        const nuevaBitacora: BitacoraReserva = {
            id: id,
            reservaId: datos.reservaId,
            fechaHoraEntregada: new Date(),
            montoTotalGarantia: datos.montoTotalGarantia
        };
        reserva.estado = 'entregada';
        RESERVAS.set(reserva.id, reserva);
        BITACORAS.set(id, nuevaBitacora);
        this.proximoBitacoraId++;
        return nuevaBitacora;
    }

    async recolectar(
        id: number,
        inspeccionesPiezas: NuevoInspeccionPieza[],
        montoDescontadoGarantia: number,
        montoDevueltoGarantia: number,
    ): Promise<BitacoraReserva | null> {
        const bitacora = BITACORAS.get(id);
        if (!bitacora) return null;
        const reserva = RESERVAS.get(bitacora.reservaId);
        if (!reserva) return null;
        const deposito = [...DEPOSITOS_GARANTIA.values()].find(
            (item) => item.reservaId === bitacora.reservaId,
        );
        if (!deposito) return null;

        const nuevasInspecciones: InspeccionPieza[] = inspeccionesPiezas.map((p) => ({
            id: this.proximoInspeccionId++,
            articuloReservadoId: p.articuloReservadoId,
            bitacoraReservaId: bitacora.id,
            piezasCompletas: p.piezasCompletas,
            piezasDaniadas: p.piezasDaniadas,
            piezasFaltantes: p.piezasFaltantes,
            montoGarantia: p.montoGarantia,
        }));
        nuevasInspecciones.forEach((inspeccion) => INSPECIONES_PIEZA.set(inspeccion.id, inspeccion));
        reserva.estado = 'devuelta';
        RESERVAS.set(reserva.id, reserva);
        bitacora.fechaHoraRecolectada = new Date();
        bitacora.montoDescontadoGarantia = montoDescontadoGarantia;
        bitacora.montoDevueltoGarantia = montoDevueltoGarantia;
        DEPOSITOS_GARANTIA.set(deposito.id, { ...deposito, confirmado: true });
        BITACORAS.set(id, bitacora);
        return bitacora;
    }
}