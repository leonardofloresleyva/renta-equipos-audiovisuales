import { Test } from '@nestjs/testing';
import type { BitacoraReserva } from 'src/dominio/entidades';
import { BITACORA_REPOSITORY } from './operaciones.tokens';
import { OperacionesService } from './operaciones.service';
import { ReservasService } from 'src/reservas/reservas.service';

describe('OperacionesService', () => {
  let service: OperacionesService;
  let bitacoraRepository: {
    buscarPorId: jest.Mock;
    recolectar: jest.Mock;
  };
  let reservasService: {
    buscarPorId: jest.Mock;
    buscarArticulosPorReserva: jest.Mock;
  };

  beforeEach(async () => {
    const bitacora: BitacoraReserva = {
      id: 8,
      reservaId: 14,
      fechaHoraEntregada: new Date('2026-12-01T10:00:00.000Z'),
      montoTotalGarantia: 20,
    };
    bitacoraRepository = {
      buscarPorId: jest.fn().mockResolvedValue(bitacora),
      recolectar: jest.fn().mockImplementation(async (
        _id,
        inspeccionesPiezas,
        montoDescontadoGarantia,
        montoDevueltoGarantia,
      ) => ({
        ...bitacora,
        fechaHoraRecolectada: new Date('2026-12-05T10:00:00.000Z'),
        montoDescontadoGarantia,
        montoDevueltoGarantia,
      })),
    };
    reservasService = {
      buscarPorId: jest.fn().mockResolvedValue({
        id: 14,
        estado: 'entregada',
        fechaEntrega: new Date('2026-12-01T00:00:00.000Z'),
        fechaRecoleccion: new Date('2026-12-03T00:00:00.000Z'),
      }),
      buscarArticulosPorReserva: jest.fn().mockResolvedValue([
        { id: 21, cantidad: 2, precioUnitario: 15 },
      ]),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        OperacionesService,
        { provide: BITACORA_REPOSITORY, useValue: bitacoraRepository },
        { provide: ReservasService, useValue: reservasService },
      ],
    }).compile();
    service = moduleRef.get(OperacionesService);
  });

  it('deducts 20 percent of each damaged or missing piece rental share', async () => {
    bitacoraRepository.buscarPorId.mockResolvedValue({
      id: 8,
      reservaId: 14,
      fechaHoraEntregada: new Date('2026-12-01T10:00:00.000Z'),
      montoTotalGarantia: 880,
    });
    reservasService.buscarArticulosPorReserva.mockResolvedValue([
      { id: 21, cantidad: 4, precioUnitario: 550 },
    ]);

    const result = await service.registrarRecoleccion(8, [
      {
        articuloReservadoId: 21,
        piezasCompletas: 2,
        piezasDaniadas: 0,
        piezasFaltantes: 2,
      },
    ]);

    const [bitacoraId, inspecciones, descontado, devuelto] =
      bitacoraRepository.recolectar.mock.calls[0];
    expect(bitacoraId).toBe(8);
    expect(inspecciones[0].montoGarantia).toBe(440);
    expect([descontado, devuelto]).toEqual([440, 440]);
    expect(result).toMatchObject({
      montoDescontadoGarantia: 440,
      montoDevueltoGarantia: 440,
    });
  });

  it('does not charge for intact pieces', async () => {
    const result = await service.registrarRecoleccion(8, [
      {
        articuloReservadoId: 21,
        piezasCompletas: 1,
        piezasDaniadas: 1,
        piezasFaltantes: 0,
      },
    ]);

    const [bitacoraId, inspecciones, descontado, devuelto] =
      bitacoraRepository.recolectar.mock.calls[0];
    expect(bitacoraId).toBe(8);
    expect(inspecciones[0].montoGarantia).toBe(6);
    expect([descontado, devuelto]).toEqual([6, 14]);
    expect(result).toMatchObject({
      montoDescontadoGarantia: 6,
      montoDevueltoGarantia: 14,
    });
  });
});
