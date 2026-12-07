export type EstadoArticuloFiltro = 'todos' | 'activos' | 'inactivos';

export interface FiltrosCatalogo {
  nombre?: string;
  categoria?: string;
  precioMinimo?: number | null;
  precioMaximo?: number | null;
  estado?: EstadoArticuloFiltro;
};

export function crearParams(filtros: FiltrosCatalogo): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  const nombre = filtros.nombre?.trim();

  if (nombre) params['nombre'] = nombre;

  if (filtros.categoria) params['categoria'] = filtros.categoria;

  if (filtros.estado) params['estado'] = filtros.estado;

  if (filtros.precioMinimo !== null && filtros.precioMinimo !== undefined) {
    params['precioMinimo'] = filtros.precioMinimo;
  }
  
  if (filtros.precioMaximo !== null && filtros.precioMaximo !== undefined) {
    params['precioMaximo'] = filtros.precioMaximo;
  }

  return params;
}