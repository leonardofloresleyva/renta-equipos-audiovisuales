import {
    BitacoraReserva,
    NuevoInspeccionPieza,
    RegistroEntradaBitacora
} from "src/dominio/entidades";

export interface BitacoraReservaRepository {
    listar(): Promise<BitacoraReserva[]>;
    buscarPorId(id: number): Promise<BitacoraReserva | null>;
    buscarPorReserva(idReserva: number): Promise<BitacoraReserva | null>;
    entregar(datos: RegistroEntradaBitacora, fechaOperacion: Date): Promise<BitacoraReserva | null>;
    recolectar(
        id: number,
        reservaId: number,
        inspeccionesPiezas: NuevoInspeccionPieza[],
    ): Promise<BitacoraReserva | null>;
    // eliminar(id: number): Promise<BitacoraReserva | null>;
}