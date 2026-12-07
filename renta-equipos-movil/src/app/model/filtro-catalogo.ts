export type EstadoArticuloFiltro = 'todos' | 'activos' | 'inactivos';

export interface FiltrosCatalogo {
  nombre?: string;
  categoria?: string;
  precioMinimo?: number | null;
  precioMaximo?: number | null;
  estado?: EstadoArticuloFiltro;
}
