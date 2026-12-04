import { Component, input, output } from '@angular/core';
import { Cliente } from '../../../model/cliente';
import { Reserva } from '../../../model/reserva';
import {
  claseEstado,
  etiquetaEstado,
  formatearFecha,
  formatearMoneda,
} from '../../formato-reserva';

@Component({
  selector: 'app-tabla-reservas',
  templateUrl: './tabla-reservas.html',
})
export class TablaReservas {
  readonly reservas = input.required<Reserva[]>();
  readonly clientes = input.required<Map<number, Cliente>>();
  readonly seleccionadaId = input<number | null>(null);

  readonly seleccionar = output<Reserva>();

  protected readonly formatearFecha = formatearFecha;
  protected readonly formatearMoneda = formatearMoneda;
  protected readonly etiquetaEstado = etiquetaEstado;
  protected readonly claseEstado = claseEstado;

  protected clienteDe(reserva: Reserva): Cliente | null {
    return this.clientes().get(reserva.clienteId) ?? null;
  }
}
