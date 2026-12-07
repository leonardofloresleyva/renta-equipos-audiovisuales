import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_URL } from '../config';
import type { Articulo } from '../model/articulo';
import { CatalogoApi } from './catalogo-api';

describe('CatalogoApi', () => {
  let api: CatalogoApi;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(CatalogoApi);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('envía los filtros del catálogo y devuelve los datos', () => {
    const articulos: Articulo[] = [
      {
        id: 1,
        nombre: 'Proyector',
        descripcion: 'Proyector para eventos',
        precioPorDia: 500,
        existencias: 2,
        categoria: 'Proyectores',
        fotografiasUrl: ['/uploads/seed/proyector.jpg'],
        activo: true,
      },
    ];
    let resultado: Articulo[] | undefined;

    api
      .listar({
        nombre: 'Proyector',
        categoria: 'Proyectores',
        estado: 'activos',
        precioMinimo: 100,
        precioMaximo: 800,
      })
      .subscribe((respuesta) => (resultado = respuesta));

    const request = httpMock.expectOne(
      (req) => req.url === `${API_URL}/inventario/articulos/admin`,
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('nombre')).toBe('Proyector');
    expect(request.request.params.get('categoria')).toBe('Proyectores');
    expect(request.request.params.get('estado')).toBe('activos');
    expect(request.request.params.get('precioMinimo')).toBe('100');
    expect(request.request.params.get('precioMaximo')).toBe('800');
    request.flush({ data: articulos });

    expect(resultado).toEqual(articulos);
  });

  it('consulta todos los artículos cuando no hay filtro', () => {
    let resultado: Articulo[] | undefined;

    api.listar({}).subscribe((respuesta) => (resultado = respuesta));

    const request = httpMock.expectOne(`${API_URL}/inventario/articulos/admin`);
    expect(request.request.method).toBe('GET');
    request.flush({ data: [] });

    expect(resultado).toEqual([]);
  });
});
