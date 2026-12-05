import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map } from 'rxjs';
import { API_URL } from '../config';
import { ArticuloFueraDeServicio } from '../model/articulo-fuera-de-servicio';
import { ArticuloMasRentado } from '../model/articulo-mas-rentado';
import { Sobre } from '../model/sobre';

@Service()
export class ResumenApi {
  private readonly http = inject(HttpClient);

  entregasDelDia() {
    return this.http
      .get<Sobre<number>>(`${API_URL}/resumen/articulos/entregas/hoy`)
      .pipe(map((respuesta) => respuesta.data));
  }

  recoleccionesPendientes() {
    return this.http
      .get<Sobre<number>>(`${API_URL}/resumen/reservas/recolecciones/pendientes/hoy`)
      .pipe(map((respuesta) => respuesta.data));
  }

  articulosMasRentados(cantidad: number, fechaInicio: string, fechaFin: string) {
    const params = new HttpParams()
      .set('cantidad', cantidad)
      .set('fechaInicio', fechaInicio)
      .set('fechaFin', fechaFin);

    return this.http
      .get<Sobre<ArticuloMasRentado[]>>(
        `${API_URL}/resumen/articulos/rentados/periodo`,
        { params },
      )
      .pipe(map((respuesta) => respuesta.data));
  }

  ingresosAcumulados(fechaInicio: string, fechaFin: string) {
    const params = new HttpParams()
      .set('fechaInicio', fechaInicio)
      .set('fechaFin', fechaFin);

    return this.http
      .get<Sobre<number>>(`${API_URL}/resumen/ingresos/periodo`, { params })
      .pipe(map((respuesta) => respuesta.data));
  }

  articulosFueraDeServicio() {
    return this.http
      .get<Sobre<ArticuloFueraDeServicio[]>>(
        `${API_URL}/inventario/articulos/mantenimiento`,
      )
      .pipe(map((respuesta) => respuesta.data));
  }
}