import { Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ArticuloCatalogo } from '../../mock/catalog-articles.mock';

@Component({
  imports: [RouterLink],
  selector: 'app-tarjeta-articulo',
  standalone: true,
  templateUrl: './tarjeta-articulo.html'
})
export class TarjetaArticulo {
  readonly articulo = input.required<ArticuloCatalogo>();
  protected readonly indiceImagen = signal(0);

  protected cambiarImagen(direccion: -1 | 1): void {
    this.indiceImagen.update((indiceActual) => (indiceActual + direccion + 3) % 3);
  }
}
