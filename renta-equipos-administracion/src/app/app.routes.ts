import { Routes } from '@angular/router';
import { ArticulosPage } from './articulos/paginas/articulos-page';
import { Login } from './login/paginas/login';
import { OperacionesPage } from './operaciones/paginas/operaciones-page';
import { ReservasPage } from './reservas/paginas/reservas-page';
import { ResumenPage } from './resumen/paginas/resumen-page';
import { Panel } from './panel/panel';
import { soloAdmin } from './sesion/solo-admin';
import { yaAutenticado } from './sesion/autenticado';

export const routes: Routes = [
  { path: 'login', component: Login, title: 'Iniciar Sesión', canActivate: [yaAutenticado] },
  {
    path: '',
    component: Panel,
    canActivate: [soloAdmin],
    children: [
      { path: 'resumen', component: ResumenPage, title: 'Resumen' },
      { path: 'reservas', component: ReservasPage, title: 'Reservas' },
      { path: 'articulos', component: ArticulosPage, title: 'Artículos' },
      { path: 'operaciones', component: OperacionesPage, title: 'Operaciones' },
      { path: '', pathMatch: 'full', redirectTo: 'resumen' }
    ]
  },
  { path: '**', redirectTo: '' },
];
