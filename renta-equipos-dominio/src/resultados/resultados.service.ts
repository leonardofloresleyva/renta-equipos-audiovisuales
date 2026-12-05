import { Inject, Injectable } from '@nestjs/common';
import { RESULTADOS_REPOSITORY } from './resultados.tokens';
import { type ResultadosRepository } from './repo/resultados.repository';
import { ArticuloMasRentado } from 'src/dominio/entidades';
import {
    CantidadResultadosInvalidaError,
    FechasInvalidasError,
} from 'src/dominio/errores';

@Injectable()
export class ResultadosService {
    constructor(
        @Inject(RESULTADOS_REPOSITORY) private readonly repo: ResultadosRepository
    ) {}

    obtenerIngresosPeriodo(fechaInicio: Date, fechaFin: Date): Promise<number> {
        if (fechaInicio > fechaFin) throw new FechasInvalidasError("Ingrese un rango válido.");
        return this.repo.obtenerIngresosPeriodo(fechaInicio, fechaFin);
    }

    obtenerArticulosMasRentadosPeriodo(
        cantidad: number,
        fechaInicio: Date,
        fechaFin: Date,
    ): Promise<ArticuloMasRentado[]> {
        if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 100) {
            throw new CantidadResultadosInvalidaError();
        }
        if (fechaInicio > fechaFin) throw new FechasInvalidasError("Ingrese un rango válido.");
        return this.repo.obtenerArticulosMasRentadosPeriodo(cantidad, fechaInicio, fechaFin);
    }
}
