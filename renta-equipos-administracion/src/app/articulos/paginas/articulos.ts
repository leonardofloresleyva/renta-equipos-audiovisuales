import { Component, inject } from '@angular/core';
import { ReactiveFormsModule, FormControl, FormGroup, Validators, type ValidatorFn } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged, filter, map } from 'rxjs';
import type { EstadoArticuloFiltro, FiltrosCatalogo } from '../../model/filtro-catalogo';
import { Catalogo } from '../../services/catalogo';
import { TarjetaArticulo } from '../componentes/tarjeta-articulo';
import { CATEGORIAS } from '../../utils/categorias';

const validarRangoPrecio: ValidatorFn = (grupo) => {
  const precioMinimo = grupo.get('precioMinimo')?.value;
  const precioMaximo = grupo.get('precioMaximo')?.value;

  if (typeof precioMinimo !== 'number' || typeof precioMaximo !== 'number') {
    return null;
  }

  return precioMinimo > precioMaximo ? { rangoPrecioInvalido: true } : null;
};

function mismosFiltros(a: FiltrosCatalogo, b: FiltrosCatalogo): boolean {
  return a.nombre === b.nombre
    && a.categoria === b.categoria
    && a.estado === b.estado
    && a.precioMinimo === b.precioMinimo
    && a.precioMaximo === b.precioMaximo;
}

@Component({
  imports: [RouterLink, TarjetaArticulo, ReactiveFormsModule],
  selector: 'app-articulos',
  templateUrl: './articulos.html',
})
export class Articulos {
  private readonly catalogo = inject(Catalogo);
  private readonly filtrosGuardados = this.catalogo.filtrosActuales();

  protected readonly articulos = this.catalogo.articulos;
  protected readonly cargando = this.catalogo.cargando;
  protected readonly error = this.catalogo.error;
  protected readonly categorias = CATEGORIAS;

  protected readonly filtros = new FormGroup(
    {
      nombre: new FormControl(this.filtrosGuardados.nombre ?? '', { nonNullable: true }),
      categoria: new FormControl(this.filtrosGuardados.categoria ?? '', { nonNullable: true }),
      estado: new FormControl<EstadoArticuloFiltro>(
        this.filtrosGuardados.estado ?? 'todos',
        { nonNullable: true },
      ),
      precioMinimo: new FormControl<number | null>(
        this.filtrosGuardados.precioMinimo ?? null,
        Validators.min(0),
      ),
      precioMaximo: new FormControl<number | null>(
        this.filtrosGuardados.precioMaximo ?? null,
        Validators.min(0),
      ),
    },
    { validators: validarRangoPrecio },
  );

  constructor() {
    this.filtros.valueChanges
      .pipe(
        debounceTime(300),
        filter(() => this.filtros.valid),
        map((valores): FiltrosCatalogo => ({
          nombre: valores.nombre?.trim() ?? '',
          categoria: valores.categoria ?? '',
          estado: valores.estado,
          precioMinimo: valores.precioMinimo,
          precioMaximo: valores.precioMaximo,
        })),
        distinctUntilChanged(mismosFiltros),
        takeUntilDestroyed(),
      )
      .subscribe((filtros) => this.catalogo.aplicarFiltros(filtros));
  }

  protected limpiarFiltros(): void {
    this.filtros.reset({
      nombre: '',
      categoria: '',
      estado: 'todos',
      precioMinimo: null,
      precioMaximo: null,
    });
  }

  protected reintentar(): void {
    this.catalogo.recargar();
  }
}
