import { Routes } from '@angular/router';
import { Login } from './login/paginas/login';
import { Panel } from './panel/panel';
import { soloAdmin } from './auth/solo-admin';
import { yaAutenticado } from './auth/autenticado';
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
        path: 'articulos/:identificador/editar', 
        loadComponent: () => 
          import('./articulos/paginas/editar-articulo').then((m) => m.EditarArticulo), 
        title: 'Editar artículo', 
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
