import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Categoria } from '../../utils/categorias';
import { CatalogoApi } from '../../services/catalogo-api';
import { Catalogo } from '../../services/catalogo';
import { HttpErrorResponse } from '@angular/common/http';
import { mensajesDelCuerpo, mensajeDeApi } from '../../services/errores';
import { MAX_IMG_SIZE_B } from '../../config';

@Component({
  imports: [RouterLink, ReactiveFormsModule],
  selector: 'app-crear-articulo',
  templateUrl: './crear-articulo.html'
})
export class CrearArticulo {
  
  private readonly destroyRef = inject(DestroyRef);

  protected readonly imagenes = signal(new Map<string, File>());
  protected readonly imagenesParaVista = computed(() =>
    Array.from(this.imagenes(), ([url, archivo]) => ({ url, archivo })),
  );
  protected readonly imagenSeleccionada = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(200)]],
    categoria: ['Cámaras' as Categoria, Validators.required],
    precioPorDia: [500, [Validators.required, Validators.min(0)]],
    existencias: [10, [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)]],
    descripcion: ['', [Validators.required, Validators.maxLength(2000)]]
  });

  protected readonly api = inject(CatalogoApi);
  protected readonly articulos = inject(Catalogo);
  protected readonly route = inject(Router);

  protected readonly guardando = signal(false);
  protected readonly erroresServidor = signal<string[]>([]);
  protected readonly erroresImagenes = signal<string[]>([]);
  protected readonly intentoGuardar = signal(false);

  private guardado = false;

  constructor() {
    this.destroyRef.onDestroy(() => {
      for (const url of this.imagenes().keys()) {
        URL.revokeObjectURL(url);
      }
    });
  }

  private hayImagenes(): boolean {
    return this.imagenes().size > 0;
  }

  protected hayCupoImg(): boolean {
    return this.imagenes().size < 5;
  }

  puedeSalir(): boolean {
    return this.guardado ||!this.form.dirty;
  }

  protected onFileSelected(evento: Event) {
    const input = evento.target as HTMLInputElement;
    const imagen = input.files?.[0];
    input.value = '';

    if (!imagen) return;

    const tiposPermitidos = ['image/jpeg', 'image/png', 'image/webp'];
    if (!tiposPermitidos.includes(imagen.type)) {
      this.erroresImagenes.set(['La imagen debe ser JPEG, PNG o WebP.']);
      return;
    }

    if (imagen.size > MAX_IMG_SIZE_B) {
      this.erroresImagenes.set(['Cada imagen debe pesar como máximo 5 MB.']);
      return;
    }

    if (!this.hayCupoImg()) {
      this.erroresImagenes.set(['Puedes agregar hasta máximo 5 imágenes.']);
      return;
    }

    const url = URL.createObjectURL(imagen);
    
    const siguientes = new Map(this.imagenes());
    siguientes.set(url, imagen);
    this.imagenes.set(siguientes);

    this.imagenSeleccionada.set(url);
    this.erroresImagenes.set([]);
    this.form.markAsDirty();
  }

  protected seleccionarImagen(url: string): void {
    if (this.imagenes().has(url)) {
      this.imagenSeleccionada.set(url);
    }
  }

  protected quitarImg(url: string): void {
    const actuales = this.imagenes();
    if (!actuales.has(url)) {
      return;
    }

    const siguientes = new Map(actuales);
    siguientes.delete(url);
    this.imagenes.set(siguientes);
    URL.revokeObjectURL(url);
    this.form.markAsDirty();

    if (this.imagenSeleccionada() === url) {
      this.imagenSeleccionada.set(siguientes.keys().next().value ?? null);
    }
  }
  
  protected guardar(): void {
    this.intentoGuardar.set(true);

    if (!this.hayImagenes()) {
      this.form.markAllAsTouched();
      this.erroresImagenes.set(['Agrega al menos una imagen para crear el artículo.']);
      return;
    }

    this.erroresImagenes.set([]);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.guardando()) {
      return;
    }

    this.guardando.set(true);
    this.erroresServidor.set([]);

    const datos = this.form.getRawValue();

    const peticion = this.api.crear(
      {
        nombre: datos.nombre,
        categoria: datos.categoria,
        precioPorDia: datos.precioPorDia.toString(),
        existencias: datos.existencias.toString(),
        descripcion: datos.descripcion
      }, [...this.imagenes().values()]
    );

    peticion.subscribe({
      next: () => {
        this.guardado = true;
        this.articulos.recargar();
        this.route.navigate(["/articulos"]);
      },
      error: (e: HttpErrorResponse) => {
        const mensajes = e.status === 400 ? mensajesDelCuerpo(e.error) : [];
        this.erroresServidor.set(mensajes.length ? mensajes : [mensajeDeApi(e)]);
        this.guardando.set(false);
      }
    });
  }

}
