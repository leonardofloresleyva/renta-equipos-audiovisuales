import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../config';
import type { Articulo } from '../model/articulo';
import type { FiltrosCatalogo } from '../model/filtro-catalogo';
import type { Sobre } from '../model/sobre';

@Injectable({ providedIn: 'root' })
export class CatalogoApi {
  private readonly http = inject(HttpClient);

  listar(filtros: FiltrosCatalogo): Observable<Articulo[]> {
    let params = new HttpParams();
    const nombre = filtros.nombre?.trim();
    const categoria = filtros.categoria?.trim();

    if (nombre) {
      params = params.set('nombre', nombre);
    }
    if (categoria) {
      params = params.set('categoria', categoria);
    }
    if (filtros.precioMinimo !== null && filtros.precioMinimo !== undefined) {
      params = params.set('precioMinimo', filtros.precioMinimo);
    }
    if (filtros.precioMaximo !== null && filtros.precioMaximo !== undefined) {
      params = params.set('precioMaximo', filtros.precioMaximo);
    }

    return this.http
      .get<Sobre<Articulo[]>>(`${API_URL}/inventario/articulos`, { params })
      .pipe(map((respuesta) => respuesta.data));
  }
}
