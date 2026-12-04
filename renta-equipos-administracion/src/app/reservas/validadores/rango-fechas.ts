import type { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const validarRangoFechas: ValidatorFn = (
  grupo: AbstractControl,
): ValidationErrors | null => {
  const inicio = grupo.get('fechaEntrega')?.value;
  const fin = grupo.get('fechaRecoleccion')?.value;

  if (typeof inicio !== 'string' || !inicio) return null;
  if (typeof fin !== 'string' || !fin) return null;

  return fin >= inicio ? null : { rangoFechas: true };
};
