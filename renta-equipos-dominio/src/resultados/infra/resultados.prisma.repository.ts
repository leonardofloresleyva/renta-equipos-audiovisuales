import { Injectable } from "@nestjs/common";
import { ResultadosRepository } from "../repo/resultados.repository";
import { PrismaService } from "src/prisma/prisma.service";
import { ArticuloMasRentado } from "src/dominio/entidades";

function limitesPeriodoUtc(fechaInicio: Date, fechaFin: Date) {
    return {
        inicioInclusivo: new Date(Date.UTC(
            fechaInicio.getUTCFullYear(),
            fechaInicio.getUTCMonth(),
            fechaInicio.getUTCDate(),
        )),
        finExclusivo: new Date(Date.UTC(
            fechaFin.getUTCFullYear(),
            fechaFin.getUTCMonth(),
            fechaFin.getUTCDate() + 1,
        )),
    };
}

@Injectable()
export class ResultadosPrismaRepository implements ResultadosRepository {
    constructor(private readonly prisma: PrismaService) { }

    async obtenerIngresosPeriodo(fechaInicio: Date, fechaFin: Date): Promise<number> {
        const { inicioInclusivo, finExclusivo } = limitesPeriodoUtc(fechaInicio, fechaFin);
        const resultado = await this.prisma.reserva.aggregate({
            _sum: { montoTotal: true },
            where: {
                bitacoraReserva: {
                    is: {
                        fechaHoraEntregada: {
                            gte: inicioInclusivo,
                            lt: finExclusivo
                        }
                    }
                }
            }
        });
        return resultado._sum.montoTotal ?? 0;
    }

    async obtenerArticulosMasRentadosPeriodo(
        cantidad: number,
        fechaInicio: Date,
        fechaFin: Date,
    ): Promise<ArticuloMasRentado[]> {
        const { inicioInclusivo, finExclusivo } = limitesPeriodoUtc(fechaInicio, fechaFin);

        const grupos = await this.prisma.articuloReserva.groupBy({
            by: ["articuloId"],
            where: {
                reserva: {
                    is: {
                        bitacoraReserva: {
                            is: {
                                fechaHoraEntregada: {
                                    gte: inicioInclusivo,
                                    lt: finExclusivo
                                }
                            }
                        }
                    }
                }
            },
            _sum: {
                cantidad: true,
                subtotal: true
            },
            orderBy: [
                { _sum: { cantidad: "desc" } },
                { articuloId: "asc" }
            ],
            take: cantidad
        });

        if (grupos.length === 0) return [];

        const articulos = await this.prisma.articulo.findMany({
            where: {
                id: { in: grupos.map((grupo) => grupo.articuloId) },
            },
            select: {
                id: true,
                nombre: true,
                categoria: true,
                fotografiasUrl: {
                    orderBy: { id: "asc" },
                    take: 1,
                    select: { url: true }
                }
            },
        });
        const articulosPorId = new Map(articulos.map((articulo) => [articulo.id, articulo]));

        return grupos.map((grupo) => {
            const articulo = articulosPorId.get(grupo.articuloId);
            if (!articulo) {
                throw new Error(
                    `No se encontró el artículo ${grupo.articuloId} asociado a sus reservas.`,
                );
            }

            return {
                id: articulo.id,
                nombre: articulo.nombre,
                categoria: articulo.categoria,
                cantidad: grupo._sum.cantidad ?? 0,
                subtotal: grupo._sum.subtotal ?? 0,
                fotografiaUrl: articulo.fotografiasUrl[0]?.url ?? null
            };
        });
    }
}