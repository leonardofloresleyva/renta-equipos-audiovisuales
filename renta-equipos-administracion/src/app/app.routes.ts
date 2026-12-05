import { Routes } from '@angular/router';
import { Login } from './login/paginas/login';
import { OperacionesPage } from './operaciones/paginas/operaciones-page';
import { ReservasPage } from './reservas/paginas/reservas-page';
import { ResumenPage } from './resumen/paginas/resumen-page';
import { Panel } from './panel/panel';
import { soloAdmin } from './auth/solo-admin';
import { yaAutenticado } from './auth/autenticado';
import { Articulos } from './articulos/paginas/articulos';
import { CrearArticulo } from './articulos/paginas/crear-articulo';
import { DetalleArticulo } from './articulos/paginas/detalle-articulo';
import { sinCambiosPendientes } from './guards/sin-cambios-pendientes';

export const routes: Routes = [
  { path: 'login', component: Login, title: 'Iniciar Sesión', canActivate: [yaAutenticado] },
  {
    path: '',
    component: Panel,
    canActivate: [soloAdmin],
    children: [
      { 
        path: 'articulos/crear', 
        loadComponent: () => 
          import('./articulos/paginas/crear-articulo').then((m) => m.CrearArticulo), 
        title: 'Crear artículo', 
        canDeactivate: [sinCambiosPendientes] 
      },
      { 
        path: 'articulos/:identificador', 
        loadComponent: () => 
          import('./articulos/paginas/detalle-articulo').then((m) => m.DetalleArticulo), 
        title: 'Detalle del artículo' 
      },
      { 
        path: 'articulos', 
        loadComponent: () => 
          import('./articulos/paginas/articulos').then((m) => m.Articulos), 
        title: 'Artículos' 
      },
      { 
        path: 'resumen', 
        loadComponent: () => 
          import('./resumen/paginas/resumen-page').then((m) => m.ResumenPage), 
        title: 'Resumen' 
      },
      { 
        path: 'reservas', 
        loadComponent: () => 
          import('./reservas/paginas/reservas-page').then((m) => m.ReservasPage), 
        title: 'Reservas' 
      },
      { 
        path: 'operaciones', 
        loadComponent: () => 
          import('./operaciones/paginas/operaciones-page').then((m) => m.OperacionesPage), 
        title: 'Operaciones' 
      },
      { path: '', pathMatch: 'full', redirectTo: 'resumen' }
    ]
  },
  { path: '**', redirectTo: '' },
];
