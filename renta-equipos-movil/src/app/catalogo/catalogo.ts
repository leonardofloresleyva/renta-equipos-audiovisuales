import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonAccordion,
  IonAccordionGroup,
  IonButton,
  IonCard,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonNote,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonToolbar,
} from '@ionic/angular';
import { API_URL } from '../config';
import { Sesion } from '../auth/sesion';
import type { Articulo } from '../model/articulo';
import type { FiltrosCatalogo } from '../model/filtro-catalogo';
import { CatalogoApi } from '../services/catalogo-api';
import { CATEGORIAS } from '../utils/categorias';

const validarRangoPrecio: ValidatorFn = (grupo) => {
  const precioMinimo = grupo.get('precioMinimo')?.value;
  const precioMaximo = grupo.get('precioMaximo')?.value;

  if (typeof precioMinimo !== 'number' || typeof precioMaximo !== 'number') {
    return null;
  }

  return precioMinimo > precioMaximo ? { rangoPrecioInvalido: true } : null;
};

@Component({
  selector: 'app-catalogo',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    IonAccordion,
    IonAccordionGroup,
    IonButton,
    IonCard,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonNote,
    IonSearchbar,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    IonToolbar,
  ],
  templateUrl: './catalogo.html',
})
export class Catalogo {
  private readonly catalogoApi = inject(CatalogoApi);
  private readonly sesion = inject(Sesion);
  private readonly router = inject(Router);

  protected readonly categorias = CATEGORIAS;
  protected readonly filtros = new FormGroup(
    {
      nombre: new FormControl('', { nonNullable: true }),
      categoria: new FormControl('', { nonNullable: true }),
      precioMinimo: new FormControl<number | null>(null, Validators.min(0)),
      precioMaximo: new FormControl<number | null>(null, Validators.min(0)),
    },
    { validators: validarRangoPrecio },
  );
  protected readonly articulos = signal<Articulo[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  private readonly indicesImagenes = signal<Record<number, number>>({});

  constructor() {
    this.cargarArticulos();
  }

  protected async cerrarSesion(): Promise<void> {
    await this.sesion.salir();
    await this.router.navigateByUrl('/login');
  }

  protected buscar(): void {
    if (this.filtros.invalid) {
      this.filtros.markAllAsTouched();
      return;
    }

    this.cargarArticulos();
  }

  protected limpiarFiltros(): void {
    this.filtros.reset({
      nombre: '',
      categoria: '',
      precioMinimo: null,
      precioMaximo: null,
    });
    this.cargarArticulos();
  }

  protected reintentar(): void {
    this.cargarArticulos();
  }

  protected indiceImagen(articuloId: number): number {
    return this.indicesImagenes()[articuloId] ?? 0;
  }

  protected cambiarImagen(articulo: Articulo, direccion: -1 | 1): void {
    const cantidadImagenes = articulo.fotografiasUrl.length;
    if (cantidadImagenes < 2) {
      return;
    }

    this.indicesImagenes.update((indices) => {
      const indiceActual = indices[articulo.id] ?? 0;
      return {
        ...indices,
        [articulo.id]: (indiceActual + direccion + cantidadImagenes) % cantidadImagenes,
      };
    });
  }

  protected urlFotografia(url: string): string {
    return new URL(url, API_URL).href;
  }

  protected precioFormateado(precio: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 2,
    }).format(precio);
  }

  private cargarArticulos(): void {
    this.cargando.set(true);
    this.error.set(null);

    const filtros: FiltrosCatalogo = this.filtros.getRawValue();
    this.catalogoApi.listar(filtros).subscribe({
      next: (articulos) => {
        this.articulos.set(articulos);
        this.cargando.set(false);
      },
      error: (error: unknown) => {
        this.articulos.set([]);
        this.error.set(this.mensajeDeError(error));
        this.cargando.set(false);
      },
    });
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