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
      { path: 'articulos/crear', component: CrearArticulo, title: 'Crear artículo', canDeactivate: [sinCambiosPendientes] },
      { path: 'articulos/:identificador', component: DetalleArticulo, title: 'Detalle del artículo' },
      { path: 'articulos', component: Articulos, title: 'Artículos' },
      { path: 'resumen', component: ResumenPage, title: 'Resumen' },
      { path: 'reservas', component: ReservasPage, title: 'Reservas' },
      { path: 'operaciones', component: OperacionesPage, title: 'Operaciones' },
      { path: '', pathMatch: 'full', redirectTo: 'resumen' }
    ]
  },
  { path: '**', redirectTo: '' },
];
