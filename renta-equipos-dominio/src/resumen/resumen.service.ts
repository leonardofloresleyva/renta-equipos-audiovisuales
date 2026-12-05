import { Inject, Injectable } from '@nestjs/common';
import { RESUMEN_REPOSITORY } from './resumen.tokens';
import { type ResumenRepository } from './repo/resumen.repository';
import { ArticuloMasRentado } from 'src/dominio/entidades';
import {
    CantidadResultadosInvalidaError,
    FechasInvalidasError,
} from 'src/dominio/errores';

@Injectable()
export class ResumenService {
    constructor(
        @Inject(RESUMEN_REPOSITORY) private readonly repo: ResumenRepository
    ) {}

    entregasDelDia(): Promise<number> {
        return this.repo.entregasDelDia();
    }

    recoleccionesPendientes(): Promise<number> {
        return this.repo.recoleccionesPendientes();
    }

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
