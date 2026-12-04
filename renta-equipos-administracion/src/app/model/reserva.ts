export type EstadoReserva = 'apartada' | 'entregada' | 'devuelta' | 'cancelada';

export interface Reserva {
  id: number;
  clienteId: number;
  folio: string;
  montoTotal: number;
  fechaEntrega: string;
  fechaRecoleccion: string;
  creadoEn: string;
  estado: EstadoReserva;
  calle: string;
  numero: string;
  colonia: string;
}

export interface ArticuloReserva {
  id: number;
  articuloId: number;
  reservaId: number;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface DepositoGarantia {
  id: number;
  reservaId: number;
  monto: number;
}

export type EstadoSolicitud = 'pendiente' | 'aprobada' | 'rechazada';

export interface SolicitudCancelacion {
  clienteId: number;
  reservaId: number;
  fechaSolicitud: string;
  estadoSolicitud: EstadoSolicitud;
}

export interface FiltrosReservaAdmin {
  nombreCliente?: string;
  estado?: EstadoReserva | null;
  fechaEntrega?: string | null;
  fechaRecoleccion?: string | null;
}
