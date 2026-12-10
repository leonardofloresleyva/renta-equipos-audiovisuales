import { Injectable } from "@nestjs/common";
import { PiezasMantenimientoRepository } from "../repositorios/piezas.mantenimiento.repository";
import { ARTICULOS, PIEZAS_MANTENIMIENTO } from "src/datos/renta.equipo.seed";
import {
    ArticuloFueraDeServicio,
    FiltrosMantenimiento,
    PiezasMantenimiento
} from "src/dominio/entidades";

@Injectable()
export class PiezasMantenimientoMemoriaRepository implements PiezasMantenimientoRepository {

    private proximoId = 3;

    async listar(): Promise<PiezasMantenimiento[]> {
        return [...PIEZAS_MANTENIMIENTO.values()];
    }

    async listarArticulosMantenimiento(): Promise<ArticuloFueraDeServicio[]> {
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);

        const articulosPorId = new Map<number, ArticuloFueraDeServicio>();
        for (const mantenimiento of PIEZAS_MANTENIMIENTO.values()) {
            if (mantenimiento.fechaInicio > hoy || mantenimiento.fechaTermino < hoy) {
                continue;
            }

            const articulo = ARTICULOS.get(mantenimiento.articuloId);
            if (!articulo) {
                throw new Error(
                    `No se encontró el artículo ${mantenimiento.articuloId} asociado al mantenimiento ${mantenimiento.id}.`,
                );
            }

            const articuloAgrupado = articulosPorId.get(articulo.id);
            if (articuloAgrupado) {
                articuloAgrupado.cantidad += mantenimiento.cantidad;
                continue;
            }

            articulosPorId.set(articulo.id, {
                id: articulo.id,
                nombre: articulo.nombre,
                categoria: articulo.categoria,
                cantidad: mantenimiento.cantidad,
                fotografiaUrl: articulo.fotografiasUrl[0] ?? null,
            });
        }

        return [...articulosPorId.values()];
    }

    async buscarPorId(id: number): Promise<PiezasMantenimiento | null> {
        const piezas = PIEZAS_MANTENIMIENTO.get(id);
        return (piezas) ? piezas : null;
    }

    async busquedaFiltrada(filtros: FiltrosMantenimiento): Promise<PiezasMantenimiento[]> {
        return [...PIEZAS_MANTENIMIENTO.values()].filter((p) => {
            // Filtro por id del articulo
            if (filtros.articuloId !== undefined && (filtros.articuloId !== p.articuloId)) return false;
            // Filtro por id del administrador
            if (filtros.adminId !== undefined && (filtros.adminId !== p.adminId)) return false;
            // Filtro por cantidad mínima
            if (filtros.cantidadMinima !== undefined && (p.cantidad < filtros.cantidadMinima)) return false;
            // Filtro por cantidad máxima
            if (filtros.cantidadMaxima !== undefined && (p.cantidad > filtros.cantidadMaxima)) return false;
            // Filtro por fecha de inicio
            if (filtros.fechaInicio && (p.fechaInicio < filtros.fechaInicio)) return false;
            // Filtro por fecha de término
            if (filtros.fechaTermino && (p.fechaTermino > filtros.fechaTermino)) return false;
            // Filtro por motivo
            if (filtros.motivo && (p.motivo !== filtros.motivo)) return false;
            // Regresa todos si no hay filtro
            return true;
        });
    }

    async crear(datos: Omit<PiezasMantenimiento, 'id'>): Promise<PiezasMantenimiento> {
        const id = this.proximoId++;
        const nuevoPiezasMantenimiento: PiezasMantenimiento = { id: id, ...datos };
        PIEZAS_MANTENIMIENTO.set(id, nuevoPiezasMantenimiento);
        return nuevoPiezasMantenimiento;
    }
}