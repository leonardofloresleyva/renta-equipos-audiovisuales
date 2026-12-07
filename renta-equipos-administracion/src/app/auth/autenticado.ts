import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { Sesion } from "./sesion";
/**
 * Verifica si el usuario ya está autenticado al entrar
 * a la ruta del inicio de sesión. Si ya está autenticado, 
 * el sitio regresa al usuario a la página del resumen.
 * @returns Guard
 */
export const yaAutenticado: CanActivateFn = () => {
    const sesion = inject(Sesion);
    if (!sesion.usuario()) return true;
    return inject(Router).createUrlTree(["/catalogo"]);
}