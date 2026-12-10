export type MotivoAjusteExistencia = 'perdida' | 'adquisicion' | 'deterioro';

export interface NuevoAjusteExistencia {
  articuloId: number;
  cantidad: number;
  esIncremento: boolean;
  motivo: MotivoAjusteExistencia;
}
