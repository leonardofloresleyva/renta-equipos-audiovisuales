import { BitacoraReserva } from 'src/dominio/entidades';

export interface BitacoraReservaRespuestaDto {
  id: number;
  reservaId: number;
  fechaHoraEntregada: Date;
  fechaHoraRecolectada?: Date;
  montoTotalGarantía: number;
  montoDescontadoGarantia?: number;
  montoDevueltoGarantia?: number;
}

export function aBitacoraReservaDto(
  bitacora: BitacoraReserva,
): BitacoraReservaRespuestaDto {
  return {
    id: bitacora.id,
    reservaId: bitacora.reservaId,
    fechaHoraEntregada: bitacora.fechaHoraEntregada,
    ...(bitacora.fechaHoraRecolectada && {
      fechaHoraRecolectada: bitacora.fechaHoraRecolectada,
      montoDescontadoGarantia: bitacora.montoDescontadoGarantia ?? 0,
      montoDevueltoGarantia: bitacora.montoDevueltoGarantia ?? bitacora.montoTotalGarantia,
    }),
    montoTotalGarantía: bitacora.montoTotalGarantia,
  };
}
