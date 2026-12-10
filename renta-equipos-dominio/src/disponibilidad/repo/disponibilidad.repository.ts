export interface DisponibilidadRepository {
    obtenerExistenciasArticulo(id: number): Promise<{ existencias: number; activo: boolean } | null>;
    obtenerPiezasMantenimiento(articuloId: number): Promise<number>;
    obtenerPiezasMantenimientoPeriodo(articuloId: number, fechaInicio: Date, fechaFin: Date): Promise<number>;
    obtenerPiezasReservadas(articuloId: number): Promise<number>;
    obtenerPiezasReservadasPeriodo(articuloId: number, fechaInicio: Date, fechaFin: Date): Promise<number>;
}