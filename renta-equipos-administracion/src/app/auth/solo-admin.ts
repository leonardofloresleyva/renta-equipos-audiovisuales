import { CanActivateFn, Router } from "@angular/router";
import { Sesion } from "./sesion";
import { inject } from "@angular/core";

export const soloAdmin: CanActivateFn = () => {
    const sesion = inject(Sesion);
    if (sesion.esAdmin()) return true;
    return inject(Router).createUrlTree(["/login"]);
}