import { HttpErrorResponse, HttpInterceptorFn } from "@angular/common/http";
import { inject } from "@angular/core";
import { Sesion } from "./sesion";
import { Router } from "@angular/router";
import { catchError, throwError } from "rxjs";

export const conToken: HttpInterceptorFn = (req, next) => {
    const token = inject(Sesion).token();
    if (!token) return next(req);
    return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
}

export const alFallar: HttpInterceptorFn = (req, next) => {
  const sesion = inject(Sesion);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: unknown) => {
      const esLogin = req.url.includes('/auth/login');
      if (error instanceof HttpErrorResponse && error.status === 401 && !esLogin) {
        sesion.salir();
        router.navigate(['/login'], { queryParams: { motivo: 'expired' } });
      }
      return throwError(() => error);
    }),
  );
};