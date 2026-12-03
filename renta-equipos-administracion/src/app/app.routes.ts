import { Routes } from '@angular/router';
import { ArticulosPage } from './articulos/paginas/articulos-page';
import { Login } from './login/paginas/login-page';
import { OperacionesPage } from './operaciones/paginas/operaciones-page';
import { ReservasPage } from './reservas/paginas/reservas-page';
import { ResumenPage } from './resumen/paginas/resumen-page';
import { Panel } from './panel/panel';

export const routes: Routes = [
  { path: 'login', component: Login },
  {
    path: '',
    component: Panel,
    children: [
      { path: 'resumen', component: ResumenPage },
      { path: 'reservas', component: ReservasPage },
      { path: 'articulos', component: ArticulosPage },
      { path: 'operaciones', component: OperacionesPage },
      { path: '', pathMatch: 'full', redirectTo: 'resumen' }
    ]
  },
  { path: '**', redirectTo: '' },
];
