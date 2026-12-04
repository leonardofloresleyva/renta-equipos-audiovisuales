import { Component, input, output } from '@angular/core';
import { API_URL } from '../../../config';
import { Articulo } from '../../../model/articulo';
import { Cliente } from '../../../model/cliente';
import {
  ArticuloReserva,
  DepositoGarantia,
  Reserva,
} from '../../../model/reserva';
import {
  claseEstado,
  diasDeReserva,
  etiquetaEstado,
  formatearFecha,
  formatearFechaHora,
  formatearMoneda,
} from '../../formato-reserva';

@Component({
  selector: 'app-detalle-reserva',
  templateUrl: './detalle-reserva.html',
  host: {
    role: 'region',
    'aria-label': 'Detalle de la reserva',
  },
})
export class DetalleReserva {
  readonly reserva = input<Reserva | null>(null);
  readonly cliente = input<Cliente | null>(null);
  readonly articulos = input<ArticuloReserva[]>([]);
  readonly garantia = input<DepositoGarantia | null>(null);
  readonly catalogo = input<Map<number, Articulo>>(new Map());
  readonly cargando = input(false);
  readonly errorDetalle = input<string | null>(null);
  readonly puedeCancelar = input(false);
  readonly cancelando = input(false);

  readonly reintentar = output<void>();
  readonly cancelar = output<void>();

  protected readonly formatearFecha = formatearFecha;
  protected readonly formatearFechaHora = formatearFechaHora;
  protected readonly formatearMoneda = formatearMoneda;
  protected readonly etiquetaEstado = etiquetaEstado;
  protected readonly claseEstado = claseEstado;

  protected dias(): number {
    const reserva = this.reserva();
    return reserva ? diasDeReserva(reserva) : 1;
  }

  protected articuloDe(articulo: ArticuloReserva): Articulo | null {
    return this.catalogo().get(articulo.articuloId) ?? null;
  }

  protected precioLinea(articulo: ArticuloReserva): number {
    return articulo.subtotal * this.dias();
  }

  protected imagenArticulo(articulo: ArticuloReserva): string | null {
    const url = this.articuloDe(articulo)?.fotografiasUrl?.[0];
    return url ? new URL(url, API_URL).href : null;
  }

  protected cantidadArticulos(): number {
    return this.articulos().length;
  }

  protected cantidadPiezas(): number {
    return this.articulos().reduce(
      (total, articulo) => total + articulo.cantidad,
      0,
    );
  }

  protected montoArticulos(): number {
    return this.reserva()?.montoTotal ?? 0;
  }

  protected montoGarantia(): number {
    return this.garantia()?.monto ?? 0;
  }

  protected montoTotal(): number {
    return this.montoArticulos() + this.montoGarantia();
  }
}
