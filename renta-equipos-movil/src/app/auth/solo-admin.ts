import { CanActivateFn, Router } from "@angular/router";
import { Sesion } from "./sesion";
import { inject } from "@angular/core";

export const soloAdmin: CanActivateFn = async () => {
    const sesion = inject(Sesion);
    const router = inject(Router);
    await sesion.restaurar();
    if (sesion.esAdmin()) return true;
    return router.createUrlTree(["/login"]);
}