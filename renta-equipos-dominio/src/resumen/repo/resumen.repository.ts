import { ArticuloMasRentado } from "src/dominio/entidades";

export interface ResumenRepository {
    entregasDelDia(): Promise<number>;
    recoleccionesPendientes(): Promise<number>;
    obtenerIngresosPeriodo(fechaInicio: Date, fechaFin: Date): Promise<number>;
    obtenerArticulosMasRentadosPeriodo(cantidad: number, fechaInicio: Date, fechaFin: Date): Promise<ArticuloMasRentado[]>;
}