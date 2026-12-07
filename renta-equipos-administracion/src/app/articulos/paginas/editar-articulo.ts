import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BehaviorSubject, catchError, combineLatest, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';
import { API_URL, MAX_IMG_SIZE_B } from '../../config';
import type { Articulo } from '../../model/articulo';
import { CatalogoApi } from '../../services/catalogo-api';
import { Catalogo } from '../../services/catalogo';
import { mensajesDelCuerpo, mensajeDeApi } from '../../services/errores';
import { CATEGORIAS, type Categoria } from '../../utils/categorias';

interface ResultadoCarga {
  articulo: Articulo | null;
  cargando: boolean;
  error: string | null;
  noEncontrado: boolean;
}

@Component({
  imports: [RouterLink, ReactiveFormsModule],
  selector: 'app-editar-articulo',
  templateUrl: './editar-articulo.html',
})
export class EditarArticulo {
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly catalogoApi = inject(CatalogoApi);
  private readonly catalogo = inject(Catalogo);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reintentos = new BehaviorSubject(0);

  protected readonly id = signal<number | null>(null);
  protected readonly categorias = CATEGORIAS;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(200)]],
    categoria: ['Cámaras' as Categoria, Validators.required],
    precioPorDia: [0, [Validators.required, Validators.min(0)]],
    descripcion: ['', [Validators.required, Validators.maxLength(2000)]],
  });

  protected readonly fotosExistentes = signal<string[]>([]);
  protected readonly nuevasImagenes = signal(new Map<string, File>());
  protected readonly nuevasParaVista = computed(() =>
    Array.from(this.nuevasImagenes(), ([url, archivo]) => ({ url, archivo })),
  );
  protected readonly totalFotos = computed(
    () => this.fotosExistentes().length + this.nuevasImagenes().size,
  );
  protected readonly puedeAgregarFoto = computed(() => this.totalFotos() < 5);
  protected readonly fotoSeleccionada = signal<string | null>(null);

  protected readonly guardando = signal(false);
  protected readonly erroresServidor = signal<string[]>([]);
  protected readonly erroresImagenes = signal<string[]>([]);
  protected readonly intentoGuardar = signal(false);

  private guardado = false;

  private readonly resultado = toSignal(
    combineLatest([
      this.ruta.paramMap.pipe(
        map((parametros) => Number(parametros.get('identificador'))),
        distinctUntilChanged(),
      ),
      this.reintentos,
    ]).pipe(
      switchMap(([id]) => {
        if (!Number.isInteger(id) || id < 1) {
          return of<ResultadoCarga>({
            articulo: null,
            cargando: false,
            error: 'El identificador del artículo no es válido.',
            noEncontrado: true,
          });
        }

        this.id.set(id);

        return this.catalogoApi.obtener(id).pipe(
          map((articulo): ResultadoCarga => {
            this.cargarFormulario(articulo);
            return { articulo, cargando: false, error: null, noEncontrado: false };
          }),
          catchError((error: unknown) => {
            const noEncontrado = error instanceof HttpErrorResponse && error.status === 404;
            return of<ResultadoCarga>({
              articulo: null,
              cargando: false,
              error: noEncontrado
                ? 'No encontramos el artículo solicitado en el catálogo.'
                : mensajeDeApi(error),
              noEncontrado,
            });
          }),
          startWith<ResultadoCarga>({
            articulo: null,
            cargando: true,
            error: null,
            noEncontrado: false,
          }),
        );
      }),
    ),
    {
      initialValue: {
        articulo: null,
        cargando: true,
        error: null,
        noEncontrado: false,
      } as ResultadoCarga,
    },
  );

  protected readonly cargando = computed(() => this.resultado().cargando);
  protected readonly error = computed(() => this.resultado().error);
  protected readonly noEncontrado = computed(() => this.resultado().noEncontrado);
  protected readonly articulo = computed(() => this.resultado().articulo);

  constructor() {
    this.destroyRef.onDestroy(() => {
      for (const url of this.nuevasImagenes().keys()) {
        URL.revokeObjectURL(url);
      }
    });
  }

  private cargarFormulario(articulo: Articulo): void {
    this.form.setValue({
      nombre: articulo.nombre,
      categoria: articulo.categoria as Categoria,
      precioPorDia: articulo.precioPorDia,
      descripcion: articulo.descripcion,
    });
    this.fotosExistentes.set([...articulo.fotografiasUrl]);
    this.fotoSeleccionada.set(articulo.fotografiasUrl[0] ?? null);
    this.form.markAsPristine();
  }

  protected urlFotografia(url: string): string {
    return new URL(url, API_URL).href;
  }

  protected seleccionarFoto(url: string): void {
    this.fotoSeleccionada.set(url);
  }

  private seleccionarSiguiente(): void {
    this.fotoSeleccionada.set(
      this.fotosExistentes()[0] ?? this.nuevasImagenes().keys().next().value ?? null,
    );
  }

  protected onFileSelected(evento: Event): void {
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

    if (!this.puedeAgregarFoto()) {
      this.erroresImagenes.set(['Puedes tener hasta máximo 5 imágenes.']);
      return;
    }

    const url = URL.createObjectURL(imagen);
    const siguientes = new Map(this.nuevasImagenes());
    siguientes.set(url, imagen);
    this.nuevasImagenes.set(siguientes);
    this.fotoSeleccionada.set(url);
    this.form.markAsDirty();
    this.erroresImagenes.set([]);
  }

  protected quitarNueva(url: string): void {
    const actuales = this.nuevasImagenes();
    if (!actuales.has(url)) return;

    const siguientes = new Map(actuales);
    siguientes.delete(url);
    this.nuevasImagenes.set(siguientes);
    URL.revokeObjectURL(url);
    if (this.fotoSeleccionada() === url) this.seleccionarSiguiente();
    this.form.markAsDirty();
  }

  protected quitarExistente(url: string): void {
    this.fotosExistentes.update((lista) => lista.filter((foto) => foto !== url));
    if (this.fotoSeleccionada() === url) this.seleccionarSiguiente();
    this.form.markAsDirty();
  }

  protected reintentar(): void {
    this.reintentos.next(this.reintentos.value + 1);
  }

  protected guardar(): void {
    this.intentoGuardar.set(true);

    if (this.totalFotos() === 0) {
      this.erroresImagenes.set(['Conserva o agrega al menos una imagen.']);
      return;
    }

    this.erroresImagenes.set([]);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.guardando()) return;

    const id = this.id();
    if (id === null) return;

    this.guardando.set(true);
    this.erroresServidor.set([]);

    const datos = this.form.getRawValue();

    this.catalogoApi
      .actualizar(
        id,
        {
          nombre: datos.nombre,
          categoria: datos.categoria,
          descripcion: datos.descripcion,
          precioPorDia: datos.precioPorDia.toString(),
        },
        this.fotosExistentes(),
        [...this.nuevasImagenes().values()],
      )
      .subscribe({
        next: () => {
          this.guardado = true;
          this.catalogo.recargar();
          this.router.navigate(['/articulos', id]);
        },
        error: (error: HttpErrorResponse) => {
          const mensajes = error.status === 400 ? mensajesDelCuerpo(error.error) : [];
          this.erroresServidor.set(mensajes.length ? mensajes : [mensajeDeApi(error)]);
          this.guardando.set(false);
        },
      });
  }

  puedeSalir(): boolean {
    return this.guardado || !this.form.dirty;
  }
}
