import {
  BITACORAS,
  DEPOSITOS_GARANTIA,
  INSPECIONES_PIEZA,
  RESERVAS,
} from 'src/datos/renta.equipo.seed';
import { BitacoraReservaMemoriaRepository } from './bitacora.reserva.memoria.repository';

const reservaId = 9901;
const bitacoraId = 9901;
const depositoId = 9901;

describe('BitacoraReservaMemoriaRepository', () => {
  afterEach(() => {
    BITACORAS.delete(bitacoraId);
    DEPOSITOS_GARANTIA.delete(depositoId);
    RESERVAS.delete(reservaId);
    for (const [id, inspeccion] of INSPECIONES_PIEZA) {
      if (inspeccion.bitacoraReservaId === bitacoraId) INSPECIONES_PIEZA.delete(id);
    }
  });

  it('confirms the associated deposit when recording a collection', async () => {
    RESERVAS.set(reservaId, {
      id: reservaId,
      clienteId: 1,
      folio: 'TEST9901',
      montoTotal: 100,
      fechaEntrega: new Date('2026-12-01T00:00:00.000Z'),
      fechaRecoleccion: new Date('2026-12-03T00:00:00.000Z'),
      creadoEn: new Date('2026-11-30T00:00:00.000Z'),
      estado: 'entregada',
      direccionEntrega: {
        id: reservaId,
        numero: '1',
        calle: 'Calle de prueba',
        colonia: 'Centro',
      },
    });
    BITACORAS.set(bitacoraId, {
      id: bitacoraId,
      reservaId,
      fechaHoraEntregada: new Date('2026-12-01T10:00:00.000Z'),
      montoTotalGarantia: 20,
    });
    DEPOSITOS_GARANTIA.set(depositoId, {
      id: depositoId,
      reservaId,
      monto: 20,
      confirmado: false,
      devuelto: false,
    });

    await new BitacoraReservaMemoriaRepository().recolectar(bitacoraId, [], 0, 20);

    expect(DEPOSITOS_GARANTIA.get(depositoId)?.confirmado).toBe(true);
    expect(BITACORAS.get(bitacoraId)).toMatchObject({
      montoDescontadoGarantia: 0,
      montoDevueltoGarantia: 20,
    });
  });
});
