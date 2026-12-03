import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BehaviorSubject, catchError, combineLatest, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';
import type { Articulo } from '../../model/articulo';
import { API_URL } from '../../config';
import { CatalogoApi } from '../../services/catalogo-api';
import { mensajeDeApi } from '../../services/errores';

interface ResultadoDetalle {
  articulo: Articulo | null;
  cargando: boolean;
  error: string | null;
  noEncontrado: boolean;
}

@Component({
  imports: [RouterLink],
  selector: 'app-detalle-articulo',
  standalone: true,
  templateUrl: './detalle-articulo.html',
})
export class DetalleArticulo {
  private readonly ruta = inject(ActivatedRoute);
  private readonly catalogoApi = inject(CatalogoApi);
  private readonly reintentos = new BehaviorSubject(0);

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
  protected readonly cantidadAjuste = signal(1);
  protected readonly cantidadMantenimiento = signal(1);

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
    this.mostrarModalAjuste.set(true);
    this.mostrarModalMantenimiento.set(false);
  }

  protected abrirModalMantenimiento(): void {
    this.mostrarModalMantenimiento.set(true);
    this.mostrarModalAjuste.set(false);
  }

  protected cerrarModalAjuste(): void {
    this.mostrarModalAjuste.set(false);
  }

  protected cerrarModalMantenimiento(): void {
    this.mostrarModalMantenimiento.set(false);
  }

  protected cambiarCantidadAjuste(cambio: -1 | 1): void {
    this.cantidadAjuste.update((cantidadActual) => Math.max(1, cantidadActual + cambio));
  }

  protected cambiarCantidadMantenimiento(cambio: -1 | 1): void {
    this.cantidadMantenimiento.update((cantidadActual) => Math.max(1, cantidadActual + cambio));
  }
}
