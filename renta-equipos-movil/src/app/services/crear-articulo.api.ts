import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { map } from "rxjs";
import { API_URL } from "../config";
import { Articulo } from "../model/articulo";
import { NuevoArticulo } from "../model/nuevo-articulo";
import { Sobre } from "../model/sobre";

@Injectable({ providedIn: 'root'})
export class CrearArticuloApi {
    
    private readonly http = inject(HttpClient);

    crear(datos: NuevoArticulo, imagenes: Blob[]) {
        const formData = new FormData();
        formData.append('nombre', datos.nombre);
        formData.append('descripcion', datos.descripcion);
        formData.append('categoria', datos.categoria);
        formData.append('precioPorDia', datos.precioPorDia);
        formData.append('existencias', datos.existencias);
        imagenes.forEach((img) => formData.append('fotografias', img));

        return this.http
        .post<Sobre<Articulo>>(`${API_URL}/inventario/articulos`, formData)
        .pipe(map((r) => r.data));
    }

}