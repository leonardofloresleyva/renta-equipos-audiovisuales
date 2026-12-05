import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generado/prisma/client';
import type {
  ArticuloFueraDeServicio,
  FiltrosMantenimiento,
  PiezasMantenimiento,
} from 'src/dominio/entidades';
import { PrismaService } from 'src/prisma/prisma.service';
import type { PiezasMantenimientoRepository } from '../repositorios/piezas.mantenimiento.repository';

@Injectable()
export class PiezasMantenimientoPrismaRepository
  implements PiezasMantenimientoRepository
{
  constructor(private readonly prisma: PrismaService) {}

  listar(): Promise<PiezasMantenimiento[]> {
    return this.prisma.piezasMantenimiento.findMany({
      orderBy: { id: 'asc' },
    });
  }

  async listarArticulosMantenimiento(): Promise<ArticuloFueraDeServicio[]> {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const grupos = await this.prisma.piezasMantenimiento.groupBy({
      by: ['articuloId'],
      where: {
        fechaInicio: { lte: hoy },
        fechaTermino: { gte: hoy },
      },
      _sum: { cantidad: true },
      orderBy: { articuloId: 'asc' },
    });

    if (grupos.length === 0) return [];

    const articulos = await this.prisma.articulo.findMany({
      where: { id: { in: grupos.map((grupo) => grupo.articuloId) } },
      select: {
        id: true,
        nombre: true,
        categoria: true,
        fotografiasUrl: {
          orderBy: { id: 'asc' },
          take: 1,
          select: { url: true },
        },
      },
    });
    const articulosPorId = new Map(articulos.map((articulo) => [articulo.id, articulo]));

    return grupos.map((grupo) => {
      const articulo = articulosPorId.get(grupo.articuloId);
      if (!articulo) {
        throw new Error(
          `No se encontró el artículo ${grupo.articuloId} asociado a sus piezas en mantenimiento.`,
        );
      }

      return {
        id: articulo.id,
        nombre: articulo.nombre,
        categoria: articulo.categoria,
        cantidad: grupo._sum.cantidad ?? 0,
        fotografiaUrl: articulo.fotografiasUrl[0]?.url ?? null,
      };
    });
  }

  buscarPorId(id: number): Promise<PiezasMantenimiento | null> {
    return this.prisma.piezasMantenimiento.findUnique({ where: { id } });
  }

  busquedaFiltrada(
    filtros: FiltrosMantenimiento,
  ): Promise<PiezasMantenimiento[]> {
    const where: Prisma.PiezasMantenimientoWhereInput = {};
    if (filtros.articuloId !== undefined) {
      where.articuloId = filtros.articuloId;
    }
    if (filtros.adminId !== undefined) where.adminId = filtros.adminId;
    if (
      filtros.cantidadMinima !== undefined ||
      filtros.cantidadMaxima !== undefined
    ) {
      where.cantidad = {
        ...(filtros.cantidadMinima !== undefined
          ? { gte: filtros.cantidadMinima }
          : {}),
        ...(filtros.cantidadMaxima !== undefined
          ? { lte: filtros.cantidadMaxima }
          : {}),
      };
    }
    if (filtros.fechaInicio !== undefined) {
      where.fechaInicio = { gte: filtros.fechaInicio };
    }
    if (filtros.fechaTermino !== undefined) {
      where.fechaTermino = { lte: filtros.fechaTermino };
    }
    if (filtros.motivo !== undefined) where.motivo = filtros.motivo;

    return this.prisma.piezasMantenimiento.findMany({
      where,
      orderBy: { id: 'asc' },
    });
  }

  crear(datos: Omit<PiezasMantenimiento, 'id'>): Promise<PiezasMantenimiento> {
    return this.prisma.piezasMantenimiento.create({ data: datos });
  }
}
