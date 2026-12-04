import { Component, effect, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { distinctUntilChanged, map } from 'rxjs';
import { EstadoReserva } from '../../../model/reserva';
import { Reservas } from '../../../services/reservas';
import { validarRangoFechas } from '../../validadores/rango-fechas';

interface ValoresFiltro {
  estado: EstadoReserva | 'todas';
  fechaEntrega: string;
  fechaRecoleccion: string;
}

@Component({
  selector: 'app-filtro-reservas',
  imports: [ReactiveFormsModule],
  templateUrl: './filtro-reservas.html',
})
export class FiltroReservas {
  protected readonly reservas = inject(Reservas);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly estados: { valor: EstadoReserva | 'todas'; etiqueta: string }[] = [
    { valor: 'todas', etiqueta: 'Todas' },
    { valor: 'apartada', etiqueta: 'Apartada' },
    { valor: 'entregada', etiqueta: 'Entregada' },
    { valor: 'devuelta', etiqueta: 'Devuelta' },
    { valor: 'cancelada', etiqueta: 'Cancelada' },
  ];

  protected readonly filtros = this.formBuilder.nonNullable.group(
    {
      estado: 'todas' as EstadoReserva | 'todas',
      fechaEntrega: '',
      fechaRecoleccion: '',
    },
    { validators: validarRangoFechas },
  );

  constructor() {
    effect(() => {
      const actuales = this.reservas.filtrosActuales();
      this.filtros.patchValue(
        {
          estado: (actuales.estado ?? 'todas') as EstadoReserva | 'todas',
          fechaEntrega: actuales.fechaEntrega ?? '',
          fechaRecoleccion: actuales.fechaRecoleccion ?? '',
        },
        { emitEvent: false },
      );
    });

    this.filtros.valueChanges
      .pipe(
        map(
          (valores): ValoresFiltro => ({
            estado: valores.estado ?? 'todas',
            fechaEntrega: valores.fechaEntrega ?? '',
            fechaRecoleccion: valores.fechaRecoleccion ?? '',
          }),
        ),
        distinctUntilChanged(
          (a, b) =>
            a.estado === b.estado &&
            a.fechaEntrega === b.fechaEntrega &&
            a.fechaRecoleccion === b.fechaRecoleccion,
        ),
        takeUntilDestroyed(),
      )
      .subscribe((valores) => {
        if (this.filtros.invalid) return;

        this.reservas.filtrar({
          estado: valores.estado === 'todas' ? null : valores.estado,
          fechaEntrega: valores.fechaEntrega || null,
          fechaRecoleccion: valores.fechaRecoleccion || null,
        });
      });
  }

  protected seleccionarEstado(valor: EstadoReserva | 'todas'): void {
    this.filtros.controls.estado.setValue(valor);
  }
}
