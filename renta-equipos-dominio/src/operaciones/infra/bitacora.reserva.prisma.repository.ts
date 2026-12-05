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
    fechaOperacion: Date,
  ): Promise<BitacoraReserva | null> {
    return this.prisma.$transaction(async (transaction) => {
      const actualizacion = await transaction.reserva.updateMany({
        where: {
          id: datos.reservaId,
          estado: 'apartada',
          fechaEntrega: { lte: fechaOperacion },
          fechaRecoleccion: { gt: fechaOperacion },
        },
        data: { estado: 'entregada' },
      });
      if (actualizacion.count === 0) return null;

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
    reservaId: number,
    inspeccionesPiezas: NuevoInspeccionPieza[],
  ): Promise<BitacoraReserva | null> {
    return this.prisma.$transaction(async (transaction) => {
      const actualizacionReserva = await transaction.reserva.updateMany({
        where: { id: reservaId, estado: 'entregada' },
        data: { estado: 'devuelta' },
      });
      if (actualizacionReserva.count === 0) return null;

      const actualizacionBitacora = await transaction.bitacoraReserva.updateMany({
        where: { id, reservaId, fechaHoraRecolectada: null },
        data: { fechaHoraRecolectada: new Date() },
      });
      if (actualizacionBitacora.count === 0) {
        throw new Error('La bitácora cambió durante el registro de la recolección.');
      }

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

      const bitacora = await transaction.bitacoraReserva.findUniqueOrThrow({
        where: { id },
      });
      return aDominio(bitacora);
    });
  }
}
