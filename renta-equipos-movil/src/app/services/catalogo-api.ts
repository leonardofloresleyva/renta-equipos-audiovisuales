import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../config';
import type { Articulo } from '../model/articulo';
import type { Sobre } from '../model/sobre';

@Injectable({ providedIn: 'root' })
export class CatalogoApi {
  private readonly http = inject(HttpClient);

  listar(nombre: string): Observable<Articulo[]> {
    const params = nombre ? new HttpParams().set('nombre', nombre) : new HttpParams();

    return this.http
      .get<Sobre<Articulo[]>>(`${API_URL}/inventario/articulos`, { params })
      .pipe(map((respuesta) => respuesta.data));
  }
}
