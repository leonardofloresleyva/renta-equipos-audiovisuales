import { Injectable } from '@nestjs/common';
import {
  BitacoraReserva,
  NuevoInspeccionPieza,
  RegistroEntradaBitacora,
} from 'src/dominio/entidades';
import { PrismaService } from 'src/prisma/prisma.service';
import { BitacoraReservaRepository } from '../repositorios/bitacora.reserva.repository';
import { Prisma } from 'src/generado/prisma/client';

type BitacoraPrisma = Omit<
  Prisma.BitacoraReservaGetPayload<{ include: { inspeccionesPieza: true } }>,
  'montoTotalGarantia' | 'montoDescontadoGarantia' | 'montoDevueltoGarantia'
> & {
  montoTotalGarantia: number;
  montoDescontadoGarantia: number | null;
  montoDevueltoGarantia: number | null;
};

function aDominio(bitacora: BitacoraPrisma): BitacoraReserva {
  const montoInspecciones = Math.round(
    bitacora.inspeccionesPieza.reduce(
      (total, inspeccion) => total + Number(inspeccion.montoGarantia ?? 0),
      0,
    ) * 100,
  ) / 100;
  return {
    id: bitacora.id,
    reservaId: bitacora.reservaId,
    fechaHoraEntregada: bitacora.fechaHoraEntregada,
    fechaHoraRecolectada: bitacora.fechaHoraRecolectada ?? undefined,
    montoTotalGarantia: Number(bitacora.montoTotalGarantia),
    ...(bitacora.fechaHoraRecolectada && {
      montoDescontadoGarantia:
        bitacora.montoDescontadoGarantia === null
          ? montoInspecciones
          : Number(bitacora.montoDescontadoGarantia),
      montoDevueltoGarantia:
        bitacora.montoDevueltoGarantia === null
          ? Math.max(
              0,
              Math.round((Number(bitacora.montoTotalGarantia) - montoInspecciones) * 100) / 100,
            )
          : Number(bitacora.montoDevueltoGarantia),
    }),
  };
}

@Injectable()
export class BitacoraReservaPrismaRepository implements BitacoraReservaRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listar(): Promise<BitacoraReserva[]> {
    const bitacoras = await this.prisma.bitacoraReserva.findMany({
      include: { inspeccionesPieza: true },
      orderBy: { id: 'asc' },
    });
    return bitacoras.map(aDominio);
  }

  async buscarPorId(id: number): Promise<BitacoraReserva | null> {
    const bitacora = await this.prisma.bitacoraReserva.findUnique({
      where: { id },
      include: { inspeccionesPieza: true },
    });
    return bitacora ? aDominio(bitacora) : null;
  }

  async buscarPorReserva(idReserva: number): Promise<BitacoraReserva | null> {
    const bitacora = await this.prisma.bitacoraReserva.findUnique({
      where: { reservaId: idReserva },
      include: { inspeccionesPieza: true },
    });
    return bitacora ? aDominio(bitacora) : null;
  }

  async entregar(
    datos: RegistroEntradaBitacora,
  ): Promise<BitacoraReserva | null> {
    return this.prisma.$transaction(async (transaction) => {
      await transaction.reserva.update({
        where: { id: datos.reservaId },
        data: { estado: 'entregada' },
      });

      const bitacora = await transaction.bitacoraReserva.create({
        data: {
          reservaId: datos.reservaId,
          fechaHoraEntregada: new Date(),
          montoTotalGarantia: datos.montoTotalGarantia,
        },
        include: { inspeccionesPieza: true },
      });
      return aDominio(bitacora);
    });
  }

  async recolectar(
    id: number,
    inspeccionesPiezas: NuevoInspeccionPieza[],
    montoDescontadoGarantia: number,
    montoDevueltoGarantia: number,
  ): Promise<BitacoraReserva | null> {
    return this.prisma.$transaction(async (transaction) => {
      const bitacora = await transaction.bitacoraReserva.findUniqueOrThrow({
        where: { id },
      });
      const deposito = await transaction.depositoGarantia.updateMany({
        where: { reservaId: bitacora.reservaId },
        data: { confirmado: true },
      });
      if (deposito.count === 0) return null;

      await transaction.reserva.update({
        where: { id: bitacora.reservaId },
        data: { estado: 'devuelta' },
      });
      await transaction.bitacoraReserva.update({
        where: { id },
        data: {
          fechaHoraRecolectada: new Date(),
          montoDescontadoGarantia,
          montoDevueltoGarantia,
        },
      });

      if (inspeccionesPiezas.length > 0) {
        await transaction.inspeccionPieza.createMany({
          data: inspeccionesPiezas.map((inspeccion) => ({
            articuloReservadoId: inspeccion.articuloReservadoId,
            bitacoraReservaId: id,
            piezasCompletas: inspeccion.piezasCompletas,
            piezasDaniadas: inspeccion.piezasDaniadas,
            piezasFaltantes: inspeccion.piezasFaltantes,
            montoGarantia: inspeccion.montoGarantia,
          })),
        });
      }

      const bitacoraActualizada = await transaction.bitacoraReserva.findUniqueOrThrow({
        where: { id },
        include: { inspeccionesPieza: true },
      });
      return aDominio(bitacoraActualizada);
    });
  }
}
