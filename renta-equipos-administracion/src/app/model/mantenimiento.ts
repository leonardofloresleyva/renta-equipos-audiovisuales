export type MotivoMantenimiento = 'reparacion' | 'limpieza';

export interface NuevoMantenimiento {
  articuloId: number;
  cantidad: number;
  fechaInicio: string;
  fechaTermino: string;
  motivo: MotivoMantenimiento;
}

export interface Mantenimiento {
  id: number;
  articuloId: number;
  adminId: number;
  cantidad: number;
  fechaInicio: string;
  fechaTermino: string;
  motivo: MotivoMantenimiento;
}
