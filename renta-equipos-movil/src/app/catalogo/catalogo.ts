import { Component, inject, OnDestroy, signal } from '@angular/core';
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
import type { EstadoArticuloFiltro } from '../model/filtro-catalogo';
import { CatalogoStore } from '../services/catalogo-store';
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
export class Catalogo implements OnDestroy {
  private readonly catalogoStore = inject(CatalogoStore);
  private readonly sesion = inject(Sesion);
  private readonly router = inject(Router);

  protected readonly categorias = CATEGORIAS;
  protected readonly filtros = new FormGroup(
    {
      nombre: new FormControl('', { nonNullable: true }),
      categoria: new FormControl('', { nonNullable: true }),
      estado: new FormControl<EstadoArticuloFiltro>('todos', { nonNullable: true }),
      precioMinimo: new FormControl<number | null>(null, Validators.min(0)),
      precioMaximo: new FormControl<number | null>(null, Validators.min(0)),
    },
    { validators: validarRangoPrecio },
  );
  protected readonly articulos = this.catalogoStore.articulos;
  protected readonly cargando = this.catalogoStore.cargando;
  protected readonly error = this.catalogoStore.error;
  private readonly indicesImagenes = signal<Record<number, number>>({});

  constructor() {
    void this.catalogoStore.cargar(this.filtros.getRawValue());
  }

  ngOnDestroy(): void {
    this.catalogoStore.invalidar();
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

    void this.catalogoStore.recargar(this.filtros.getRawValue());
  }

  protected limpiarFiltros(): void {
    this.filtros.reset({
      nombre: '',
      categoria: '',
      estado: 'todos',
      precioMinimo: null,
      precioMaximo: null,
    });
    void this.catalogoStore.recargar(this.filtros.getRawValue());
  }

  protected reintentar(): void {
    void this.catalogoStore.recargar(this.filtros.getRawValue());
  }

  protected indiceImagen(articuloId: number): number {
    return this.indicesImagenes()[articuloId] ?? 0;
  }

  protected cambiarImagen(articulo: Articulo, direccion: -1 | 1, carrusel: HTMLElement): void {
    const cantidadImagenes = articulo.fotografiasUrl.length;
    if (cantidadImagenes < 2) {
      return;
    }

    const nuevoIndice =
      (this.indiceImagen(articulo.id) + direccion + cantidadImagenes) % cantidadImagenes;
    this.indicesImagenes.update((indices) => {
      return {
        ...indices,
        [articulo.id]: nuevoIndice,
      };
    });
    carrusel.scrollTo({ left: nuevoIndice * carrusel.clientWidth, behavior: 'smooth' });
  }

  protected actualizarIndiceImagen(articulo: Articulo, event: Event): void {
    const carrusel = event.currentTarget;
    if (!(carrusel instanceof HTMLElement) || carrusel.clientWidth === 0) return;

    const indice = Math.round(carrusel.scrollLeft / carrusel.clientWidth);
    const ultimoIndice = articulo.fotografiasUrl.length - 1;
    const indiceSeguro = Math.max(0, Math.min(indice, ultimoIndice));
    this.indicesImagenes.update((indices) => ({
      ...indices,
      [articulo.id]: indiceSeguro,
    }));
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

}