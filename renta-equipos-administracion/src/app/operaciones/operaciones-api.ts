import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map } from 'rxjs';
import { API_URL } from '../config';
import type { Sobre } from '../model/sobre';

export interface ReservaOperacion {
  id: number;
  clienteId: number;
  folio: string;
  montoTotal: number;
  fechaEntrega: string;
  fechaRecoleccion: string;
  creadoEn: string;
  estado: 'apartada' | 'entregada' | 'devuelta' | 'cancelada';
  calle: string;
  numero: string;
  colonia: string;
}

export interface ClienteOperacion {
  id: number;
  nombre: string;
  correo: string;
}

export interface ArticuloReservadoOperacion {
  id: number;
  articuloId: number;
  reservaId: number;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface ArticuloOperacion {
  id: number;
  nombre: string;
  descripcion: string;
  precioPorDia: number;
  existencias: number;
  categoria: string;
}

export interface DisponibilidadArticuloOperacion {
  id: number;
  nombre: string;
  existencias: number;
  disponibles: number;
}

export interface BitacoraOperacion {
  id: number;
  reservaId: number;
  fechaHoraEntregada: string;
  fechaHoraRecolectada?: string;
  montoTotalGarantía: number;
  montoDescontadoGarantia?: number;
  montoDevueltoGarantia?: number;
}

export interface BitacoraRecoleccionOperacion extends BitacoraOperacion {
  montoDescontadoGarantia: number;
  montoDevueltoGarantia: number;
}

export interface InspeccionPiezas {
  articuloReservadoId: number;
  piezasCompletas: number;
  piezasDaniadas: number;
  piezasFaltantes: number;
}

@Service()
export class OperacionesApi {
  private readonly http = inject(HttpClient);

  listarReservas(
    fecha: string,
    estado: ReservaOperacion['estado'],
    tipoOperacion: 'entrega' | 'recoleccion',
  ) {
    const params = new HttpParams()
      .set('estado', estado)
      .set('fechaOperacion', `${fecha}T00:00:00.000Z`)
      .set('tipoOperacion', tipoOperacion);

    return this.http
      .get<Sobre<ReservaOperacion[]>>(`${API_URL}/reservas`, { params })
      .pipe(map((respuesta) => respuesta.data));
  }

  listarReservasPeriodo(fechaInicio: string, fechaFin: string) {
    const params = new HttpParams()
      .set('fechaEntrega', `${fechaInicio}T00:00:00.000Z`)
      .set('fechaRecoleccion', `${fechaFin}T23:59:59.999Z`);
    return this.http
      .get<Sobre<ReservaOperacion[]>>(`${API_URL}/reservas`, { params })
      .pipe(map((respuesta) => respuesta.data));
  }

  listarArticulos() {
    return this.http
      .get<Sobre<ArticuloOperacion[]>>(`${API_URL}/inventario/articulos`)
      .pipe(map((respuesta) => respuesta.data));
  }

  obtenerDisponibilidadArticulo(articuloId: number, fecha: string) {
    const params = new HttpParams()
      .set('fechaInicio', `${fecha}T00:00:00.000Z`)
      .set('fechaFin', `${fecha}T23:59:59.999Z`);
    return this.http
      .get<Sobre<number>>(`${API_URL}/disponibilidad/${articuloId}`, { params })
      .pipe(map((respuesta) => respuesta.data));
  }

  listarClientes() {
    return this.http
      .get<Sobre<ClienteOperacion[]>>(`${API_URL}/usuarios/clientes`)
      .pipe(map((respuesta) => respuesta.data));
  }

  listarBitacoras() {
    return this.http
      .get<Sobre<BitacoraOperacion[]>>(`${API_URL}/operaciones/bitacoras`)
      .pipe(map((respuesta) => respuesta.data));
  }

  buscarBitacoraPorReserva(reservaId: number) {
    return this.http
      .get<Sobre<BitacoraOperacion>>(
        `${API_URL}/operaciones/bitacoras/reserva/${reservaId}`,
      )
      .pipe(map((respuesta) => respuesta.data));
  }

  listarArticulosReservados(reservaId: number) {
    return this.http
      .get<Sobre<ArticuloReservadoOperacion[]>>(`${API_URL}/reservas/articulos/${reservaId}`)
      .pipe(map((respuesta) => respuesta.data));
  }

  obtenerArticulo(articuloId: number) {
    return this.http
      .get<Sobre<ArticuloOperacion>>(`${API_URL}/inventario/articulos/${articuloId}`)
      .pipe(map((respuesta) => respuesta.data));
  }

  registrarEntrega(reservaId: number) {
    return this.http
      .post<Sobre<BitacoraOperacion>>(`${API_URL}/operaciones/bitacoras`, { reservaId })
      .pipe(map((respuesta) => respuesta.data));
  }

  registrarRecoleccion(bitacoraId: number, inspeccionesPiezas: InspeccionPiezas[]) {
    return this.http
      .patch<Sobre<BitacoraRecoleccionOperacion>>(
        `${API_URL}/operaciones/bitacoras/${bitacoraId}`,
        { inspeccionesPiezas },
      )
      .pipe(map((respuesta) => respuesta.data));
  }
}
