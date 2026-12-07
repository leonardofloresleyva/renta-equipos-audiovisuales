import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { Sesion } from "./sesion";
/**
 * Verifica si el usuario ya está autenticado al entrar
 * a la ruta del inicio de sesión. Si ya está autenticado,
 * redirige a la página del catálogo.
 * @returns Guard
 */
export const yaAutenticado: CanActivateFn = async () => {
    const sesion = inject(Sesion);
    const router = inject(Router);
    await sesion.restaurar();
    if (!sesion.esAdmin()) return true;
    return router.createUrlTree(["/catalogo"]);
}