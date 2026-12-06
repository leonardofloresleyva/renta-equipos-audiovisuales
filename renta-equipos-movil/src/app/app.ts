import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonApp,
  IonNote,
  IonSearchbar,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import type { Articulo } from './model/articulo';
import { API_URL } from './config';
import { CatalogoApi } from './services/catalogo-api';

@Component({
  selector: 'app-root',
  imports: [
    ReactiveFormsModule,
    IonButton,
    IonCard,
    IonCardContent,
    IonCardHeader,
    IonCardTitle,
    IonContent,
    IonHeader,
    IonApp,
    IonNote,
    IonSearchbar,
    IonSpinner,
    IonTitle,
    IonToolbar,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly catalogoApi = inject(CatalogoApi);

  protected readonly busqueda = new FormControl('', { nonNullable: true });
  protected readonly articulos = signal<Articulo[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() {
    this.cargarArticulos();
  }

  protected buscar(): void {
    this.cargarArticulos();
  }

  protected limpiarBusqueda(): void {
    this.busqueda.setValue('');
    this.cargarArticulos();
  }

  protected reintentar(): void {
    this.cargarArticulos();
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

    this.catalogoApi.listar(this.busqueda.value.trim()).subscribe({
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
