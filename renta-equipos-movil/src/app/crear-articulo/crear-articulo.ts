import { Component, computed, inject, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { Router } from "@angular/router";
import { CameraErrorCode } from "@capacitor/camera";
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import {
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonInput,
    IonNote,
    IonSelect,
    IonSelectOption,
    IonTextarea,
    IonTitle,
    IonToolbar,
} from "@ionic/angular";
import { defer, finalize } from "rxjs";
import { Categoria } from "../utils/categorias";
import { CrearArticuloApi } from "../services/crear-articulo.api";
import { CatalogoStore } from "../services/catalogo-store";
import { HttpErrorResponse } from "@angular/common/http";
import { mensajesDelCuerpo, mensajeDeApi } from "../services/errores";
import { Foto } from "../services/foto";

type ImagenArticulo = {
    webPath: string;
    archivo: Blob;
};

@Component({
    imports: [
        ReactiveFormsModule,
        IonBackButton,
        IonButton,
        IonButtons,
        IonContent,
        IonHeader,
        IonInput,
        IonNote,
        IonSelect,
        IonSelectOption,
        IonTextarea,
        IonTitle,
        IonToolbar,
    ],
    selector: 'app-crear-articulo',
    templateUrl: './crear-articulo.html',
    styleUrl: './crear-articulo.css'
})
export class CrearArticulo {

    private readonly imagenes = signal<ImagenArticulo[]>([]);
    protected readonly imagenesParaVista = computed(() => this.imagenes().map(({ webPath }) => webPath));
    protected readonly cantidadImagenes = computed(() => this.imagenes().length);
    protected readonly indiceImagenActual = signal(0);
    protected readonly opcionesImagenAbiertas = signal(false);

    protected readonly form = inject(FormBuilder).nonNullable.group({
        nombre: ['', [Validators.required, Validators.maxLength(200)]],
        categoria: ['Cámaras' as Categoria, Validators.required],
        precioPorDia: [500, [Validators.required, Validators.min(0)]],
        existencias: [10, [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)]],
        descripcion: ['', [Validators.required, Validators.maxLength(2000)]]
    });

    private readonly api = inject(CrearArticuloApi);
    private readonly catalogoStore = inject(CatalogoStore);
    private readonly foto = inject(Foto);
    private readonly router = inject(Router);

    protected readonly guardando = signal(false);
    private readonly seleccionandoImagenes = signal(false);
    private readonly guardadoExitoso = signal(false);
    protected readonly erroresServidor = signal<string[]>([]);
    protected readonly erroresImagenes = signal<string[]>([]);
    protected readonly intentoGuardar = signal(false);

    private hayImagenes(): boolean {
        return this.imagenes().length > 0;
    }

    protected hayCupoImg(): boolean {
        return this.imagenes().length < 5;
    }

    protected abrirOpcionesImagen(): void {
        if (this.hayCupoImg() && !this.guardando() && !this.seleccionandoImagenes()) {
            this.opcionesImagenAbiertas.set(true);
        }
    }

    protected cerrarOpcionesImagen(): void {
        this.opcionesImagenAbiertas.set(false);
    }

    protected async agregarDesdeCamara(): Promise<void> {
        this.cerrarOpcionesImagen();
        await this.agregarImagen(async () => [await this.foto.tomarFotoCamara()]);
    }

    protected async agregarDesdeGaleria(): Promise<void> {
        this.cerrarOpcionesImagen();
        await this.agregarImagen(() => this.foto.tomarFotosGaleria(5 - this.imagenes().length));
    }

    private async agregarImagen(seleccionar: () => Promise<string[]>): Promise<void> {
        if (!this.hayCupoImg() || this.guardando() || this.seleccionandoImagenes()) return;

        this.seleccionandoImagenes.set(true);
        this.erroresImagenes.set([]);
        try {
            const rutas = await seleccionar();
            const nuevas: ImagenArticulo[] = [];
            const cupoRestante = 5 - this.imagenes().length;

            for (const webPath of rutas.slice(0, cupoRestante)) {
                const archivo = await this.foto.convertirImgFile(webPath);
                this.validarArchivoImagen(archivo);
                nuevas.push({ webPath, archivo });
            }

            this.imagenes.update((actuales) => [...actuales, ...nuevas]);
            if (nuevas.length > 0 && this.imagenes().length === nuevas.length) {
                this.indiceImagenActual.set(0);
            }
        } catch (error) {
            if (!this.esCancelacionCamara(error)) {
                this.erroresImagenes.set([
                    error instanceof Error ? error.message : 'No se pudieron agregar las imágenes seleccionadas.'
                ]);
            }
        } finally {
            this.seleccionandoImagenes.set(false);
        }
    }

    private validarArchivoImagen(archivo: Blob): void {
        const formatosPermitidos = ['image/jpeg', 'image/png', 'image/webp'];
        if (!formatosPermitidos.includes(archivo.type.toLowerCase())) {
            throw new Error('Las imágenes deben tener formato JPEG, PNG o WebP.');
        }
        if (archivo.size > 5_000_000) {
            throw new Error('Cada imagen debe pesar 5 MB o menos.');
        }
    }

    private esCancelacionCamara(error: unknown): boolean {
        if (typeof error !== 'object' || error === null || !('code' in error)) return false;
        return error.code === CameraErrorCode.TakePhotoCancelled
            || error.code === CameraErrorCode.ChooseMediaCancelled;
    }

    protected eliminarImagenActual(): void {
        const indice = this.indiceImagenActual();
        const restantes = this.imagenes().filter((_, actual) => actual !== indice);
        this.imagenes.set(restantes);
        this.indiceImagenActual.set(Math.min(indice, Math.max(restantes.length - 1, 0)));
        this.erroresImagenes.set([]);
    }

    protected actualizarIndiceImagen(event: Event): void {
        const carrusel = event.currentTarget;
        if (!(carrusel instanceof HTMLElement) || carrusel.clientWidth === 0) return;

        const ultimoIndice = this.imagenes().length - 1;
        if (ultimoIndice < 0) {
            this.indiceImagenActual.set(0);
            return;
        }
        const indice = Math.round(carrusel.scrollLeft / carrusel.clientWidth);
        this.indiceImagenActual.set(Math.max(0, Math.min(indice, ultimoIndice)));
    }

    public hayCambiosSinGuardar(): boolean {
        if (this.guardadoExitoso()) return false;
        return this.guardando()
            || this.seleccionandoImagenes()
            || this.form.dirty
            || this.hayImagenes();
    }

    protected async guardar(): Promise<void> {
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

        if (this.guardando() || this.seleccionandoImagenes()) {
            return;
        }

        this.guardando.set(true);
        this.erroresServidor.set([]);

        const datos = this.form.getRawValue();

        defer(() => this.api.crear(
            {
                nombre: datos.nombre,
                categoria: datos.categoria,
                precioPorDia: datos.precioPorDia.toString(),
                existencias: datos.existencias.toString(),
                descripcion: datos.descripcion
            },
            this.imagenes().map(({ archivo }) => archivo)
        )).pipe(finalize(() => this.guardando.set(false))).subscribe({
            next: () => {
                this.guardadoExitoso.set(true);
                Haptics.impact({ style: ImpactStyle.Medium}); // Pequeña vibración del teléfono
                void this.catalogoStore.recargar({ estado: 'todos' });
                void this.router.navigateByUrl('/catalogo').then((navegado) => {
                    if (!navegado) {
                        this.erroresServidor.set(['El artículo se guardó, pero no se pudo volver al catálogo.']);
                    }
                }).catch((error: unknown) => {
                    this.erroresServidor.set([
                        error instanceof Error ? error.message : 'El artículo se guardó, pero no se pudo volver al catálogo.'
                    ]);
                });
            },
            error: (e: HttpErrorResponse) => {
                const mensajes = e.status === 400 ? mensajesDelCuerpo(e.error) : [];
                this.erroresServidor.set(mensajes.length ? mensajes : [mensajeDeApi(e)]);
            }
        });
    }

}