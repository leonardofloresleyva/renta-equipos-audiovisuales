import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { articulosMock } from '../../mock/catalog-articles.mock';
import { TarjetaArticulo } from '../componentes/tarjeta-articulo';

@Component({
  imports: [RouterLink, TarjetaArticulo],
  selector: 'app-articulos',
  templateUrl: './articulos.html'
})
export class Articulos {
  protected readonly articulos = articulosMock;
}
