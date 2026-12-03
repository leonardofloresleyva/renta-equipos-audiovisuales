import { HttpErrorResponse } from '@angular/common/http';

export function mensajeDeApi(error: unknown): string {
  
  if (!(error instanceof HttpErrorResponse)) {
    return 'Algo falló y no fue la red. Revisa la consola.';
  }

  if (error.status === 0) {
    return 'No se pudo contactar al servidor.';
  }

  const delServidor = mensajesDelCuerpo(error.error).join('. ') || null;

  switch (error.status) {
    case 400:
      return delServidor ?? 'Los datos que enviaste no son válidos.';
    case 401:
      if (delServidor && delServidor !== 'Unauthorized') return delServidor;
      return 'Tu sesión no es válida o ya venció. Vuelve a ingresar.';
    case 403:
      return 'Tu cuenta no tiene permiso para hacer esto.';
    case 404:
      return 'Eso ya no existe.';
    default:
      return error.status >= 500
        ? 'El servidor tuvo un problema. Inténtalo de nuevo.'
        : (delServidor ?? `Error ${error.status}.`);
  }
}

export function mensajesDelCuerpo(cuerpo: unknown): string[] {
  if (!cuerpo || typeof cuerpo !== 'object') return [];
  const m = (cuerpo as { message?: unknown }).message;
  if (typeof m === 'string') return [m];
  if (Array.isArray(m)) return m.map(String);
  return [];
}
