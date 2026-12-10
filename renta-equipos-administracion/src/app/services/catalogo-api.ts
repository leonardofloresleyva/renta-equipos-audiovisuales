import { HttpClient, HttpParams } from "@angular/common/http";
import { inject, Service } from "@angular/core";
import { Articulo } from "../model/articulo";
import { map } from "rxjs";
import { API_URL } from "../config";
import { Sobre } from "../model/sobre";
import { NuevoArticulo } from "../model/nuevo-articulo";
import { ActualizarArticulo } from "../model/actualizar-articulo";
import { crearParams, FiltrosCatalogo } from "../model/filtro-catalogo";
import { AjusteExistencia, NuevoAjusteExistencia } from "../model/ajuste-existencia";
import { Mantenimiento, NuevoMantenimiento } from "../model/mantenimiento";

@Service()
export class CatalogoApi {
    
    private readonly http = inject(HttpClient);

    listar(filtros: FiltrosCatalogo) {
        const params = crearParams(filtros);
        return this.http
            .get<Sobre<Articulo[]>>(`${API_URL}/inventario/articulos/admin`, { params })
            .pipe(map((r) => r.data));
    }

    crear(datos: NuevoArticulo, imagenes: File[]) {
        const formData = new FormData();
        formData.append('nombre', datos.nombre);
        formData.append('descripcion', datos.descripcion);
        formData.append('categoria', datos.categoria);
        formData.append('precioPorDia', datos.precioPorDia);
        formData.append('existencias', datos.existencias);
        imagenes.forEach((img) => formData.append('fotografias', img, img.name));

        return this.http
        .post<Sobre<Articulo>>(`${API_URL}/inventario/articulos`, formData)
        .pipe(map((r) => r.data));
    }

    actualizar(
        id: number,
        datos: ActualizarArticulo,
        fotografiasConservadas: string[],
        imagenes: File[],
    ) {
        const formData = new FormData();
        formData.append('nombre', datos.nombre);
        formData.append('descripcion', datos.descripcion);
        formData.append('categoria', datos.categoria);
        formData.append('precioPorDia', datos.precioPorDia);
        fotografiasConservadas.forEach((url) => formData.append('fotografiasConservadas', url));
        imagenes.forEach((img) => formData.append('fotografias', img, img.name));

        return this.http
            .patch<Sobre<Articulo>>(`${API_URL}/inventario/articulos/${id}`, formData)
            .pipe(map((r) => r.data));
    }

    obtener(id: number) {
        return this.http.get<Sobre<Articulo>>(`${API_URL}/inventario/articulos/${id}`).pipe(map((r) => r.data));
    }

    cambiarEstado(id: number, activo: boolean) {
        return this.http
            .patch<Sobre<Articulo>>(`${API_URL}/inventario/articulos/${id}/estado`, { activo })
            .pipe(map((r) => r.data));
    }

    ajustarExistencia(datos: NuevoAjusteExistencia) {
        return this.http
            .post<Sobre<AjusteExistencia>>(`${API_URL}/inventario/ajustes-existencia`, datos)
            .pipe(map((r) => r.data));
    }

    registrarMantenimiento(datos: NuevoMantenimiento) {
        return this.http
            .post<Sobre<Mantenimiento>>(`${API_URL}/inventario/mantenimientos`, datos)
            .pipe(map((r) => r.data));
    }

    listarMantenimientos(articuloId: number) {
        const params = new HttpParams().set('articuloId', articuloId);
        return this.http
            .get<Sobre<Mantenimiento[]>>(`${API_URL}/inventario/mantenimientos`, { params })
            .pipe(map((r) => r.data));
    }
}