import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import { Reservas } from '../../services/reservas';
import { DetalleReserva } from '../componentes/detalle-reserva/detalle-reserva';
import { FiltroReservas } from '../componentes/filtro-reservas/filtro-reservas';
import { TablaReservas } from '../componentes/tabla-reservas/tabla-reservas';
import { formatearFecha, formatearFechaHora } from '../formato-reserva';

@Component({
  imports: [ReactiveFormsModule, FiltroReservas, TablaReservas, DetalleReserva],
  selector: 'app-reservas-page',
  standalone: true,
  templateUrl: './reservas-page.html',
})
export class ReservasPage {
  protected readonly reservas = inject(Reservas);

  protected readonly mostrarCancelacion = signal(false);
  protected readonly formatearFecha = formatearFecha;
  protected readonly formatearFechaHora = formatearFechaHora;

  protected readonly busqueda = new FormControl(
    this.reservas.filtrosActuales().nombreCliente ?? '',
    { nonNullable: true },
  );

  constructor() {
    this.busqueda.valueChanges
      .pipe(
        debounceTime(300),
        map((texto) => texto.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((texto) => this.reservas.buscar(texto));
  }

  protected limpiarFiltros(): void {
    this.busqueda.setValue('', { emitEvent: false });
    this.reservas.limpiarFiltros();
  }

  protected abrirCancelacion(): void {
    this.reservas.limpiarErrorCancelacion();
    this.reservas.limpiarMensajeCancelacion();
    this.mostrarCancelacion.set(true);
  }

  protected cerrarCancelacion(): void {
    if (this.reservas.cancelando()) return;

    this.mostrarCancelacion.set(false);
    this.reservas.limpiarErrorCancelacion();
    this.reservas.limpiarMensajeCancelacion();
  }
}
