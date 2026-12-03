import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BehaviorSubject, catchError, combineLatest, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';
import type { Articulo } from '../../model/articulo';
import type { MotivoAjusteExistencia } from '../../model/ajuste-existencia';
import { API_URL } from '../../config';
import { Catalogo } from '../../services/catalogo';
import { CatalogoApi } from '../../services/catalogo-api';
import { mensajeDeApi } from '../../services/errores';

interface ResultadoDetalle {
  articulo: Articulo | null;
  cargando: boolean;
  error: string | null;
  noEncontrado: boolean;
}

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-detalle-articulo',
  standalone: true,
  templateUrl: './detalle-articulo.html',
})
export class DetalleArticulo {
  private readonly ruta = inject(ActivatedRoute);
  private readonly catalogoApi = inject(CatalogoApi);
  private readonly catalogo = inject(Catalogo);
  private readonly reintentos = new BehaviorSubject(0);
  private readonly formBuilder = inject(FormBuilder);

  private readonly resultado = toSignal(
    combineLatest([
      this.ruta.paramMap.pipe(
        map((parametros) => Number(parametros.get('identificador'))),
        distinctUntilChanged(),
      ),
      this.reintentos,
    ]).pipe(
      switchMap(([id]) => {
        if (!Number.isInteger(id) || id < 1) {
          return of<ResultadoDetalle>({
            articulo: null,
            cargando: false,
            error: 'El identificador del artículo no es válido.',
            noEncontrado: true,
          });
        }

        return this.catalogoApi.obtener(id).pipe(
          map(
            (articulo): ResultadoDetalle => ({
              articulo,
              cargando: false,
              error: null,
              noEncontrado: false,
            }),
          ),
          catchError((error: unknown) => {
            const noEncontrado = error instanceof HttpErrorResponse && error.status === 404;
            return of<ResultadoDetalle>({
              articulo: null,
              cargando: false,
              error: mensajeDeApi(error),
              noEncontrado,
            });
          }),
          startWith<ResultadoDetalle>({
            articulo: null,
            cargando: true,
            error: null,
            noEncontrado: false,
          }),
        );
      }),
    ),
    {
      initialValue: {
        articulo: null,
        cargando: true,
        error: null,
        noEncontrado: false,
      } as ResultadoDetalle,
    },
  );

  protected readonly articulo = computed(() => this.resultado().articulo);
  protected readonly cargando = computed(() => this.resultado().cargando);
  protected readonly error = computed(() => this.resultado().error);
  protected readonly noEncontrado = computed(() => this.resultado().noEncontrado);
  protected readonly indiceImagen = signal(0);
  protected readonly mostrarModalAjuste = signal(false);
  protected readonly mostrarModalMantenimiento = signal(false);
  protected readonly cantidadMantenimiento = signal(1);
  protected readonly guardandoAjuste = signal(false);
  protected readonly errorAjuste = signal<string | null>(null);
  protected readonly mensajeAjuste = signal<string | null>(null);

  protected readonly formularioAjuste = this.formBuilder.nonNullable.group({
    esIncremento: [true],
    cantidad: [1, [Validators.required, Validators.min(1), Validators.pattern(/^[1-9]\d*$/)]],
    motivo: ['adquisicion' as MotivoAjusteExistencia],
  });

  constructor() {
    this.formularioAjuste.controls.esIncremento.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((esIncremento) => {
        this.formularioAjuste.controls.motivo.setValue(esIncremento ? 'adquisicion' : 'perdida');
        this.formularioAjuste.controls.motivo.markAsUntouched();
      });
  }

  protected cambiarImagen(indice: number): void {
    const cantidadImagenes = this.articulo()?.fotografiasUrl.length ?? 0;
    if (indice >= 0 && indice < cantidadImagenes) {
      this.indiceImagen.set(indice);
    }
  }

  protected urlFotografia(url: string): string {
    return new URL(url, API_URL).href;
  }

  protected reintentar(): void {
    this.reintentos.next(this.reintentos.value + 1);
  }

  protected abrirModalAjuste(): void {
    this.formularioAjuste.reset({
      esIncremento: true,
      cantidad: 1,
      motivo: 'adquisicion',
    });
    this.errorAjuste.set(null);
    this.mensajeAjuste.set(null);
    this.mostrarModalAjuste.set(true);
    this.mostrarModalMantenimiento.set(false);
  }

  protected abrirModalMantenimiento(): void {
    this.mostrarModalMantenimiento.set(true);
    this.mostrarModalAjuste.set(false);
  }

  protected cerrarModalAjuste(): void {
    if (this.guardandoAjuste()) return;

    this.mostrarModalAjuste.set(false);
    this.formularioAjuste.reset({
      esIncremento: true,
      cantidad: 1,
      motivo: 'adquisicion',
    });
    this.errorAjuste.set(null);
  }

  protected cerrarModalMantenimiento(): void {
    this.mostrarModalMantenimiento.set(false);
  }

  protected guardarAjuste(articulo: Articulo): void {
    if (this.formularioAjuste.invalid) {
      this.formularioAjuste.markAllAsTouched();
      return;
    }

    const datos = this.formularioAjuste.getRawValue();
    if (
      !datos.esIncremento
      && !confirm(`¿Confirmas retirar ${datos.cantidad} pieza(s) de ${articulo.nombre}? Esta operación no se puede deshacer.`)
    ) {
      return;
    }

    this.guardandoAjuste.set(true);
    this.errorAjuste.set(null);

    this.catalogoApi.ajustarExistencia({
      articuloId: articulo.id,
      cantidad: datos.cantidad,
      esIncremento: datos.esIncremento,
      motivo: datos.motivo,
    }).subscribe({
      next: () => {
        this.guardandoAjuste.set(false);
        this.mostrarModalAjuste.set(false);
        this.mensajeAjuste.set('El ajuste se registró correctamente y se actualizaron las existencias.');
        this.formularioAjuste.reset({
          esIncremento: true,
          cantidad: 1,
          motivo: 'adquisicion',
        });
        this.catalogo.recargar();
        this.reintentar();
      },
      error: (error: unknown) => {
        this.errorAjuste.set(mensajeDeApi(error));
        this.guardandoAjuste.set(false);
      },
    });
  }

  protected cambiarCantidadMantenimiento(cambio: -1 | 1): void {
    this.cantidadMantenimiento.update((cantidadActual) => Math.max(1, cantidadActual + cambio));
  }
}
