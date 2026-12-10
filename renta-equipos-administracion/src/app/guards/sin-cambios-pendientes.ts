import { CanDeactivateFn } from "@angular/router";

export interface ComponenteConCambiosPendientes {
  puedeSalir(): boolean;
}

export const sinCambiosPendientes: CanDeactivateFn<ComponenteConCambiosPendientes> = (formulario) => {
    return formulario.puedeSalir() || confirm('Hay cambios sin guardar. ¿Salir de todos modos?');
}
