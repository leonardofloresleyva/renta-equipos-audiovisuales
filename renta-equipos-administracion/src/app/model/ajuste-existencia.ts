export type MotivoAjusteExistencia = 'perdida' | 'adquisicion' | 'deterioro';

export interface NuevoAjusteExistencia {
  articuloId: number;
  cantidad: number;
  esIncremento: boolean;
  motivo: MotivoAjusteExistencia;
}

export interface AjusteExistencia {
  id: number;
  articuloId: number;
  adminId: number;
  cantidad: number;
  esIncremento: boolean;
  motivo: MotivoAjusteExistencia;
  creadoEn: string;
}
