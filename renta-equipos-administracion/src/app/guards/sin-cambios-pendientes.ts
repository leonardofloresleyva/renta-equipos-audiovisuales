import { CanDeactivateFn } from "@angular/router";
import { CrearArticulo } from "../articulos/paginas/crear-articulo";

export const sinCambiosPendientes: CanDeactivateFn<CrearArticulo> = (formulario) => {
    return formulario.puedeSalir() || confirm('Hay cambios sin guardar. ¿Salir de todos modos?');
}