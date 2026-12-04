import { Component, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import { Reservas } from '../../services/reservas';
import { DetalleReserva } from '../componentes/detalle-reserva/detalle-reserva';
import { FiltroReservas } from '../componentes/filtro-reservas/filtro-reservas';
import { TablaReservas } from '../componentes/tabla-reservas/tabla-reservas';

@Component({
  imports: [ReactiveFormsModule, RouterLink, FiltroReservas, TablaReservas, DetalleReserva],
  selector: 'app-reservas-page',
  standalone: true,
  templateUrl: './reservas-page.html',
})
export class ReservasPage {
  protected readonly reservas = inject(Reservas);
  private readonly route = inject(ActivatedRoute);

  protected readonly fragment = toSignal(this.route.fragment, {
    initialValue: this.route.snapshot.fragment,
  });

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
}
