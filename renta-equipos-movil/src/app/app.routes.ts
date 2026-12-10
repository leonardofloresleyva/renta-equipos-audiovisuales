import { CanDeactivateFn, Routes } from '@angular/router';
import { yaAutenticado } from './auth/autenticado';
import { soloAdmin } from './auth/solo-admin';
import { Login } from './login/login';

type ComponenteConCambiosSinGuardar = {
  hayCambiosSinGuardar(): boolean;
};

const confirmarSalidaConCambios: CanDeactivateFn<ComponenteConCambiosSinGuardar> = (componente) =>
  !componente.hayCambiosSinGuardar()
  || confirm('Hay cambios sin guardar. ¿Salir de todos modos?');

export const routes: Routes = [
  {
    path: 'login',
    component: Login,
    title: 'Iniciar sesión',
    canActivate: [yaAutenticado],
  },
  {
    path: '',
    canActivate: [soloAdmin],
    children: [
      {
        path: 'catalogo',
        loadComponent: () =>
          import('./catalogo/catalogo').then((modulo) => modulo.Catalogo),
        title: 'Catálogo',
      },
      {
        path: 'articulos/crear',
        loadComponent: () =>
          import('./crear-articulo/crear-articulo').then((modulo) => modulo.CrearArticulo),
        title: 'Crear artículo',
        canDeactivate: [confirmarSalidaConCambios],
      },
      {
        path: 'articulos/:identificador',
        loadComponent: () =>
          import('./detalle-articulo/detalle-articulo').then((modulo) => modulo.DetalleArticulo),
        title: 'Detalle del artículo',
        canDeactivate: [confirmarSalidaConCambios],
      },
      { path: '', pathMatch: 'full', redirectTo: 'catalogo' },
    ],
  },
  { path: '**', redirectTo: '' },
];
