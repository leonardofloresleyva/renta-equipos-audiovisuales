import { Controller, Get, Query } from '@nestjs/common';
import { Roles } from 'src/auth/decoradores/rol.decorator';
import { Rol } from 'src/dominio/entidades';
import { ResumenService } from './resumen.service';
import { FiltrosPeriodoDto } from './dto/filtros.periodo.dto';
import { FiltrosArticulosMasVendidosDto } from './dto/filtros.articulos.mas.vendidos.dto';
import { Publico } from 'src/auth/decoradores/publico.decorator';

@Controller('resumen')
@Publico()
export class ResultadosController {
    constructor(private readonly servicio: ResumenService) {}

    @Get("articulos/entregas/hoy")
    async entregasDelDia() {
        return this.servicio.entregasDelDia();
    }

    @Get("reservas/recolecciones/pendientes/hoy")
    async recoleccionesPendientes() {
        return this.servicio.recoleccionesPendientes();
    }

    @Get("ingresos/periodo")
    async obtenerIngresosPeriodo(@Query() dto: FiltrosPeriodoDto) {
        return this.servicio.obtenerIngresosPeriodo(dto.fechaInicio, dto.fechaFin);
    }

    @Get("articulos/rentados/periodo")
    async obtenerArticulosMasVendidosPeriodo(@Query() dto: FiltrosArticulosMasVendidosDto) {
        return this.servicio.obtenerArticulosMasRentadosPeriodo(dto.cantidad, dto.fechaInicio, dto.fechaFin);
    }
}
