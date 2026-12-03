import { Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Articulo } from '../../model/articulo';
import { API_URL } from '../../config';

@Component({
  imports: [RouterLink],
  selector: 'app-tarjeta-articulo',
  standalone: true,
  templateUrl: './tarjeta-articulo.html'
})
export class TarjetaArticulo {
  readonly articulo = input.required<Articulo>();
  protected readonly indiceImagen = signal(0);

  protected cambiarImagen(direccion: -1 | 1): void {
    const cantidadImagenes = this.articulo().fotografiasUrl.length;
    if (cantidadImagenes < 2) return;

    this.indiceImagen.update(
      (indiceActual) => (indiceActual + direccion + cantidadImagenes) % cantidadImagenes,
    );
  }

  protected urlFotografia(url: string): string {
    return new URL(url, API_URL).href;
  }

  protected precioFormateado(precio: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 2,
    }).format(precio);
  }
}
