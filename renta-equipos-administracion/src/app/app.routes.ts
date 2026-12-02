import { Routes } from '@angular/router';
import { ArticulosPage } from './articulos/paginas/articulos-page';
import { LoginPage } from './login/paginas/login-page';
import { OperacionesPage } from './operaciones/paginas/operaciones-page';
import { ReservasPage } from './reservas/paginas/reservas-page';
import { ResumenPage } from './resumen/paginas/resumen-page';

export const appRoutes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'resumen' },
  { path: 'resumen', component: ResumenPage },
  { path: 'reservas', component: ReservasPage },
  { path: 'articulos', component: ArticulosPage },
  { path: 'operaciones', component: OperacionesPage },
  { path: 'login', component: LoginPage },
  { path: '**', redirectTo: 'resumen' },
];
