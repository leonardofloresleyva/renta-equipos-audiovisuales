import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { catchError, map, of, throwError } from 'rxjs';
import { API_URL } from '../config';
import { Cliente } from '../model/cliente';
import {
  ArticuloReserva,
  DepositoGarantia,
  FiltrosReservaAdmin,
  Reserva,
  SolicitudCancelacion,
} from '../model/reserva';
import { Sobre } from '../model/sobre';

@Service()
export class ReservasApi {
  private readonly http = inject(HttpClient);

  listar(filtros: FiltrosReservaAdmin) {
    let params = new HttpParams();

    if (filtros.nombreCliente) {
      params = params.set('nombreCliente', filtros.nombreCliente);
    }
    if (filtros.estado) {
      params = params.set('estado', filtros.estado);
    }
    if (filtros.fechaEntrega) {
      params = params.set('fechaEntrega', filtros.fechaEntrega);
    }
    if (filtros.fechaRecoleccion) {
      params = params.set('fechaRecoleccion', filtros.fechaRecoleccion);
    }

    return this.http
      .get<Sobre<Reserva[]>>(`${API_URL}/reservas`, { params })
      .pipe(map((r) => r.data));
  }

  listarArticulos(reservaId: number) {
    return this.http
      .get<Sobre<ArticuloReserva[]>>(`${API_URL}/reservas/articulos/${reservaId}`)
      .pipe(map((r) => r.data));
  }

  obtenerGarantia(reservaId: number) {
    return this.http
      .get<Sobre<DepositoGarantia>>(`${API_URL}/reservas/garantias/${reservaId}`)
      .pipe(
        map((r) => r.data),
        catchError((error: unknown) =>
          error instanceof HttpErrorResponse && error.status === 404
            ? of(null)
            : throwError(() => error),
        ),
      );
  }

  listarClientes() {
    return this.http
      .get<Sobre<Cliente[]>>(`${API_URL}/usuarios/clientes`)
      .pipe(map((r) => r.data));
  }

  listarSolicitudesPendientes() {
    const params = new HttpParams().set('estado', 'pendiente');
    return this.http
      .get<Sobre<SolicitudCancelacion[]>>(
        `${API_URL}/reservas/solicitudes/cancelacion`,
        { params },
      )
      .pipe(map((r) => r.data));
  }

  cancelar(reservaId: number) {
    return this.http
      .delete<Sobre<Reserva>>(`${API_URL}/reservas/${reservaId}`)
      .pipe(map((r) => r.data));
  }
}
