import { ArticuloMasRentado } from "src/dominio/entidades";

export interface ResultadosRepository {
    obtenerIngresosPeriodo(fechaInicio: Date, fechaFin: Date): Promise<number>;
    obtenerArticulosMasRentadosPeriodo(cantidad: number, fechaInicio: Date, fechaFin: Date): Promise<ArticuloMasRentado[]>;
}