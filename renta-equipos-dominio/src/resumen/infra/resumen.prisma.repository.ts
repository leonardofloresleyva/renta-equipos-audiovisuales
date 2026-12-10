import { Injectable } from "@nestjs/common";
import { ResumenRepository } from "../repo/resumen.repository";
import { PrismaService } from "src/prisma/prisma.service";
import { ArticuloMasRentado } from "src/dominio/entidades";
import { limitesPeriodoUtc } from "utils/periodo-utc";

@Injectable()
export class ResumenPrismaRepository implements ResumenRepository {
    constructor(private readonly prisma: PrismaService) { }

    async entregasDelDia(): Promise<number> {
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);
        const resultado = await this.prisma.reserva.aggregate({
            _count: true,
            where: {
                estado: "apartada",
                fechaEntrega: {
                    lte: hoy
                },
                fechaRecoleccion: {
                    gt: hoy
                }
            }
        });
        return resultado._count;
    }

    async recoleccionesPendientes(): Promise<number> {
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);
        const resultado = await this.prisma.reserva.aggregate({
            _count: true,
            where: {
                estado: "entregada",
                fechaRecoleccion: {
                    gte: hoy
                }
            }
        });
        return resultado._count;
    }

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