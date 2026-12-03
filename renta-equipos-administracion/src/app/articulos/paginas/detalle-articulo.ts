import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { articulosMock } from '../../mock/catalog-articles.mock';

@Component({
  imports: [RouterLink],
  selector: 'app-detalle-articulo',
  standalone: true,
  templateUrl: './detalle-articulo.html'
})
export class DetalleArticulo {
  private readonly ruta = inject(ActivatedRoute);
  private readonly parametros = toSignal(this.ruta.paramMap, {
    initialValue: this.ruta.snapshot.paramMap,
  });

  protected readonly articulo = computed(() => {
    const identificador = this.parametros().get('identificador');
    return articulosMock.find((articuloActual) => articuloActual.identificador === identificador) ?? null;
  });
  protected readonly indiceImagen = signal(0);
  protected readonly mostrarModalAjuste = signal(false);
  protected readonly mostrarModalMantenimiento = signal(false);
  protected readonly cantidadAjuste = signal(1);
  protected readonly cantidadMantenimiento = signal(1);

  protected cambiarImagen(indice: number): void {
    this.indiceImagen.set(indice);
  }

  protected precioNumerico(precio: string): string {
    return precio.replace(/[$,]/g, '');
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
