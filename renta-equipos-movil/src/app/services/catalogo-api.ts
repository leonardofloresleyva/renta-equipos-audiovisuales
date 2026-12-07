import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../config';
import type { ActualizarArticulo } from '../model/actualizar-articulo';
import type { NuevoAjusteExistencia } from '../model/ajuste-existencia';
import type { Articulo } from '../model/articulo';
import type { FiltrosCatalogo } from '../model/filtro-catalogo';
import type { Mantenimiento, NuevoMantenimiento } from '../model/mantenimiento';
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
    if (filtros.estado) {
      params = params.set('estado', filtros.estado);
    }
    if (filtros.precioMinimo !== null && filtros.precioMinimo !== undefined) {
      params = params.set('precioMinimo', filtros.precioMinimo);
    }
    if (filtros.precioMaximo !== null && filtros.precioMaximo !== undefined) {
      params = params.set('precioMaximo', filtros.precioMaximo);
    }

    return this.http
      .get<Sobre<Articulo[]>>(`${API_URL}/inventario/articulos/admin`, { params })
      .pipe(map((respuesta) => respuesta.data));
  }

  obtener(id: number): Observable<Articulo> {
    return this.http
      .get<Sobre<Articulo>>(`${API_URL}/inventario/articulos/${id}`)
      .pipe(map((respuesta) => respuesta.data));
  }

  actualizar(
    id: number,
    datos: ActualizarArticulo,
    fotografiasConservadas: string[],
    imagenes: Blob[],
  ): Observable<Articulo> {
    const formData = new FormData();
    formData.append('nombre', datos.nombre);
    formData.append('descripcion', datos.descripcion);
    formData.append('categoria', datos.categoria);
    formData.append('precioPorDia', datos.precioPorDia);
    fotografiasConservadas.forEach((url) => formData.append('fotografiasConservadas', url));
    imagenes.forEach((img) => formData.append('fotografias', img));

    return this.http
      .patch<Sobre<Articulo>>(`${API_URL}/inventario/articulos/${id}`, formData)
      .pipe(map((respuesta) => respuesta.data));
  }

  cambiarEstado(id: number, activo: boolean): Observable<Articulo> {
    return this.http
      .patch<Sobre<Articulo>>(`${API_URL}/inventario/articulos/${id}/estado`, { activo })
      .pipe(map((respuesta) => respuesta.data));
  }

  ajustarExistencia(datos: NuevoAjusteExistencia): Observable<unknown> {
    return this.http
      .post<Sobre<unknown>>(`${API_URL}/inventario/ajustes-existencia`, datos)
      .pipe(map((respuesta) => respuesta.data));
  }

  registrarMantenimiento(datos: NuevoMantenimiento): Observable<unknown> {
    return this.http
      .post<Sobre<unknown>>(`${API_URL}/inventario/mantenimientos`, datos)
      .pipe(map((respuesta) => respuesta.data));
  }

  listarMantenimientos(articuloId: number): Observable<Mantenimiento[]> {
    const params = new HttpParams().set('articuloId', articuloId);
    return this.http
      .get<Sobre<Mantenimiento[]>>(`${API_URL}/inventario/mantenimientos`, { params })
      .pipe(map((respuesta) => respuesta.data));
  }
}
