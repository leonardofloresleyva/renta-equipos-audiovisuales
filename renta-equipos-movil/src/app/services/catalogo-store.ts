import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { Articulo } from '../model/articulo';
import type { FiltrosCatalogo } from '../model/filtro-catalogo';
import { CatalogoApi } from './catalogo-api';

type CargaPendiente = {
  clave: string;
  promesa: Promise<void>;
};

@Injectable({ providedIn: 'root' })
export class CatalogoStore {
  private readonly catalogoApi = inject(CatalogoApi);

  readonly articulos = signal<Articulo[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);

  private filtrosActuales: FiltrosCatalogo = {};
  private claveCargada: string | null = null;
  private cargaPendiente: CargaPendiente | null = null;
  private identificadorCarga = 0;

  cargar(filtros: FiltrosCatalogo): Promise<void> {
    const normalizados = this.normalizarFiltros(filtros);
    const clave = JSON.stringify(normalizados);
    this.filtrosActuales = normalizados;

    if (this.claveCargada === clave) {
      return Promise.resolve();
    }
    if (this.cargaPendiente?.clave === clave) {
      return this.cargaPendiente.promesa;
    }

    return this.ejecutarCarga(normalizados, clave);
  }

  recargar(filtros: FiltrosCatalogo = this.filtrosActuales): Promise<void> {
    const normalizados = this.normalizarFiltros(filtros);
    this.filtrosActuales = normalizados;
    return this.ejecutarCarga(normalizados, JSON.stringify(normalizados));
  }

  invalidar(): void {
    this.claveCargada = null;
    this.identificadorCarga += 1;
    this.cargaPendiente = null;
    this.cargando.set(false);
  }

  private ejecutarCarga(filtros: FiltrosCatalogo, clave: string): Promise<void> {
    const identificador = ++this.identificadorCarga;
    this.claveCargada = null;
    this.cargando.set(true);
    this.error.set(null);

    const promesa = firstValueFrom(this.catalogoApi.listar(filtros))
      .then((articulos) => {
        if (identificador !== this.identificadorCarga) return;
        this.articulos.set(articulos);
        this.claveCargada = clave;
      })
      .catch((error: unknown) => {
        if (identificador !== this.identificadorCarga) return;
        this.articulos.set([]);
        this.error.set(this.mensajeDeError(error));
      })
      .finally(() => {
        if (identificador !== this.identificadorCarga) return;
        this.cargando.set(false);
        this.cargaPendiente = null;
      });

    this.cargaPendiente = { clave, promesa };
    return promesa;
  }

  private normalizarFiltros(filtros: FiltrosCatalogo): FiltrosCatalogo {
    return {
      nombre: filtros.nombre?.trim() ?? '',
      categoria: filtros.categoria?.trim() ?? '',
      estado: filtros.estado ?? 'todos',
      precioMinimo: filtros.precioMinimo ?? null,
      precioMaximo: filtros.precioMaximo ?? null,
    };
  }

  private mensajeDeError(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 0) {
      return 'No se pudo conectar con la API. Verifica que esté ejecutándose y vuelve a intentar.';
    }

    if (error instanceof HttpErrorResponse) {
      return `La API respondió con un error (${error.status}). Vuelve a intentar.`;
    }

    return 'Ocurrió un error inesperado al cargar el catálogo. Vuelve a intentar.';
  }
}
