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
  Prisma.BitacoraReservaGetPayload<object>,
  'montoTotalGarantia'
> & { montoTotalGarantia: number };

function aDominio(bitacora: BitacoraPrisma): BitacoraReserva {
  return {
    id: bitacora.id,
    reservaId: bitacora.reservaId,
    fechaHoraEntregada: bitacora.fechaHoraEntregada,
    fechaHoraRecolectada: bitacora.fechaHoraRecolectada ?? undefined,
    montoTotalGarantia: Number(bitacora.montoTotalGarantia),
  };
}

@Injectable()
export class BitacoraReservaPrismaRepository implements BitacoraReservaRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listar(): Promise<BitacoraReserva[]> {
    const bitacoras = await this.prisma.bitacoraReserva.findMany({
      orderBy: { id: 'asc' },
    });
    return bitacoras.map(aDominio);
  }

  async buscarPorId(id: number): Promise<BitacoraReserva | null> {
    const bitacora = await this.prisma.bitacoraReserva.findUnique({
      where: { id },
    });
    return bitacora ? aDominio(bitacora) : null;
  }

  async buscarPorReserva(idReserva: number): Promise<BitacoraReserva | null> {
    const bitacora = await this.prisma.bitacoraReserva.findUnique({
      where: { reservaId: idReserva },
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
      });
      return aDominio(bitacora);
    });
  }

  async recolectar(
    id: number,
    inspeccionesPiezas: NuevoInspeccionPieza[],
  ): Promise<BitacoraReserva | null> {
    return this.prisma.$transaction(async (transaction) => {
      const bitacora = await transaction.bitacoraReserva.findUniqueOrThrow({
        where: { id },
      });

      await transaction.reserva.update({
        where: { id: bitacora.reservaId },
        data: { estado: 'devuelta' },
      });
      await transaction.bitacoraReserva.update({
        where: { id },
        data: { fechaHoraRecolectada: new Date() },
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
      });
      return aDominio(bitacoraActualizada);
    });
  }
}
