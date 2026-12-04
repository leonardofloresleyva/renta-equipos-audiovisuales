import { EstadoReserva, Reserva } from '../model/reserva';

const ETIQUETAS: Record<EstadoReserva, string> = {
  apartada: 'Apartada',
  entregada: 'Entregada',
  devuelta: 'Devuelta',
  cancelada: 'Cancelada',
};

const CLASES: Record<EstadoReserva, string> = {
  apartada: 'status-reserved',
  entregada: 'status-delivered',
  devuelta: 'status-returned',
  cancelada: 'status-cancelled',
};

export function etiquetaEstado(estado: EstadoReserva): string {
  return ETIQUETAS[estado];
}

export function claseEstado(estado: EstadoReserva): string {
  return CLASES[estado];
}

export function formatearFecha(fecha: string): string {
  const valor = new Date(fecha);
  if (Number.isNaN(valor.getTime())) return '—';

  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(valor);
}

export function formatearFechaHora(fecha: string): string {
  const valor = new Date(fecha);
  if (Number.isNaN(valor.getTime())) return '—';

  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(valor);
}

export function formatearMoneda(valor: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(valor);
}

export function fechaEntregaVencida(fechaEntrega: string): boolean {
  const entrega = new Date(fechaEntrega);
  if (Number.isNaN(entrega.getTime())) return false;

  const hoy = new Date();
  const entregaDia = Date.UTC(
    entrega.getUTCFullYear(),
    entrega.getUTCMonth(),
    entrega.getUTCDate(),
  );
  const hoyDia = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());

  return hoyDia > entregaDia;
}

export function diasDeReserva(
  reserva: Pick<Reserva, 'fechaEntrega' | 'fechaRecoleccion'>,
): number {
  const inicio = new Date(reserva.fechaEntrega).getTime();
  const fin = new Date(reserva.fechaRecoleccion).getTime();

  if (!Number.isFinite(inicio) || !Number.isFinite(fin) || fin <= inicio) {
    return 1;
  }

  return Math.max(1, Math.round((fin - inicio) / 86_400_000));
}
