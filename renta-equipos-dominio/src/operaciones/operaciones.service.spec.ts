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
      recolectar: jest.fn().mockImplementation(async (_id, inspeccionesPiezas) => ({
        ...bitacora,
        fechaHoraRecolectada: new Date('2026-12-05T10:00:00.000Z'),
        inspeccionesPiezas,
      })),
    };
    reservasService = {
      buscarPorId: jest.fn().mockResolvedValue({
        id: 14,
        estado: 'entregada',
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

  it('limits per-piece deductions to the guarantee deposit', async () => {
    const result = await service.registrarRecoleccion(8, [
      {
        articuloReservadoId: 21,
        piezasCompletas: 0,
        piezasDaniadas: 1,
        piezasFaltantes: 1,
      },
    ]);

    expect(bitacoraRepository.recolectar).toHaveBeenCalledWith(8, [
      expect.objectContaining({ montoGarantia: 20 }),
    ]);
    expect(result).toMatchObject({
      montoDescontadoGarantia: 20,
      montoDevueltoGarantia: 0,
    });
  });

  it('returns the remaining deposit when the deduction is below its total', async () => {
    const result = await service.registrarRecoleccion(8, [
      {
        articuloReservadoId: 21,
        piezasCompletas: 1,
        piezasDaniadas: 1,
        piezasFaltantes: 0,
      },
    ]);

    expect(bitacoraRepository.recolectar).toHaveBeenCalledWith(8, [
      expect.objectContaining({ montoGarantia: 15 }),
    ]);
    expect(result).toMatchObject({
      montoDescontadoGarantia: 15,
      montoDevueltoGarantia: 5,
    });
  });
});
