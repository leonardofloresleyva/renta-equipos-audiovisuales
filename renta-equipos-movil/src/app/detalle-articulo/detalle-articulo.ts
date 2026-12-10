import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CameraErrorCode } from '@capacitor/camera';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonModal,
  IonNote,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { finalize } from 'rxjs';
import { API_URL } from '../config';
import type { Articulo } from '../model/articulo';
import type { MotivoAjusteExistencia } from '../model/ajuste-existencia';
import type { Mantenimiento, MotivoMantenimiento } from '../model/mantenimiento';
import { CatalogoApi } from '../services/catalogo-api';
import { mensajeDeApi, mensajesDelCuerpo } from '../services/errores';
import { Foto } from '../services/foto';
import { CATEGORIAS, type Categoria } from '../utils/categorias';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

type ImagenNueva = { webPath: string; archivo: Blob };

type VistaImagen = { src: string; clave: string; esNueva: boolean };

const MAX_IMAGENES = 5;
const MAX_IMAGEN_BYTES = 5_000_000;

function obtenerFechaMinimaMantenimiento(): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + 1);
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

const validarRangoMantenimiento: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const fechaInicio = control.get('fechaInicio')?.value;
  const fechaTermino = control.get('fechaTermino')?.value;
  if (typeof fechaInicio !== 'string' || !fechaInicio || typeof fechaTermino !== 'string' || !fechaTermino) {
    return null;
  }
  if (fechaInicio < obtenerFechaMinimaMantenimiento()) {
    return { fechaInicioNoFutura: true };
  }
  return fechaTermino > fechaInicio ? null : { rangoFechas: true };
};

@Component({
  selector: 'app-detalle-articulo',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonInput,
    IonModal,
    IonNote,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    IonTextarea,
    IonTitle,
    IonToolbar,
  ],
  templateUrl: './detalle-articulo.html',
  styleUrl: './detalle-articulo.css',
})
export class DetalleArticulo {
  private readonly catalogoApi = inject(CatalogoApi);
  private readonly ruta = inject(ActivatedRoute);
  private readonly formBuilder = inject(FormBuilder);
  private readonly foto = inject(Foto);
  private readonly alertController = inject(AlertController);

  protected readonly categorias = CATEGORIAS;
  protected readonly fechaMinimaMantenimiento = obtenerFechaMinimaMantenimiento();

  protected readonly articulo = signal<Articulo | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly noEncontrado = signal(false);

  protected readonly mantenimientos = signal<Mantenimiento[]>([]);
  protected readonly cargandoMantenimientos = signal(true);
  protected readonly errorMantenimientos = signal<string | null>(null);

  protected readonly mensajeAccion = signal<string | null>(null);

  protected readonly modoEdicion = signal(false);
  protected readonly guardandoEdicion = signal(false);
  protected readonly erroresEdicion = signal<string[]>([]);
  protected readonly erroresImagenes = signal<string[]>([]);
  protected readonly intentoGuardarEdicion = signal(false);

  protected readonly fotosExistentes = signal<string[]>([]);
  protected readonly nuevasImagenes = signal<ImagenNueva[]>([]);
  protected readonly indiceImagenActual = signal(0);
  protected readonly opcionesImagenAbiertas = signal(false);
  private readonly seleccionandoImagenes = signal(false);

  protected readonly cambiandoEstado = signal(false);
  protected readonly errorEstado = signal<string | null>(null);

  protected readonly mostrarModalAjuste = signal(false);
  protected readonly mostrarModalMantenimiento = signal(false);
  protected readonly guardandoAjuste = signal(false);
  protected readonly guardandoMantenimiento = signal(false);
  protected readonly errorAjuste = signal<string | null>(null);
  protected readonly errorMantenimiento = signal<string | null>(null);

  protected readonly imagenesParaVista = computed<VistaImagen[]>(() => [
    ...this.fotosExistentes().map((url) => ({ src: this.urlFotografia(url), clave: url, esNueva: false })),
    ...this.nuevasImagenes().map((imagen) => ({ src: imagen.webPath, clave: imagen.webPath, esNueva: true })),
  ]);
  protected readonly totalFotos = computed(
    () => this.fotosExistentes().length + this.nuevasImagenes().length,
  );
  protected readonly puedeAgregarFoto = computed(() => this.totalFotos() < MAX_IMAGENES);

  protected readonly formularioEdicion = this.formBuilder.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(200)]],
    categoria: ['Cámaras' as Categoria, Validators.required],
    precioPorDia: [0, [Validators.required, Validators.min(0)]],
    descripcion: ['', [Validators.required, Validators.maxLength(2000)]],
  });

  protected readonly formularioAjuste = this.formBuilder.nonNullable.group({
    esIncremento: [true],
    cantidad: [1, [Validators.required, Validators.min(1), Validators.pattern(/^[1-9]\d*$/)]],
    motivo: ['adquisicion' as MotivoAjusteExistencia],
  });

  protected readonly formularioMantenimiento = this.formBuilder.nonNullable.group(
    {
      cantidad: [1, [Validators.required, Validators.min(1), Validators.pattern(/^[1-9]\d*$/)]],
      fechaInicio: ['', Validators.required],
      fechaTermino: ['', Validators.required],
      motivo: ['reparacion' as MotivoMantenimiento],
    },
    { validators: validarRangoMantenimiento },
  );

  protected claseActivo(): string {
    const claseCancelar = 'danger-button';
    return !this.articulo()?.activo ? 'activate-button' : claseCancelar;
  }

  constructor() {
    this.formularioEdicion.disable({ emitEvent: false });

    this.formularioAjuste.controls.esIncremento.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((esIncremento) => {
        this.formularioAjuste.controls.motivo.setValue(esIncremento ? 'adquisicion' : 'perdida');
        this.formularioAjuste.controls.motivo.markAsUntouched();
      });

    this.ruta.paramMap.pipe(takeUntilDestroyed()).subscribe((parametros) => {
      const id = Number(parametros.get('identificador'));
      if (!Number.isInteger(id) || id < 1) {
        this.articulo.set(null);
        this.cargando.set(false);
        this.error.set('El identificador del artículo no es válido.');
        this.noEncontrado.set(true);
        return;
      }
      this.cargar(id);
    });
  }

  protected urlFotografia(url: string): string {
    return new URL(url, API_URL).href;
  }

  protected formatearFecha(fecha: string): string {
    const [anio, mes, dia] = fecha.slice(0, 10).split('-');
    return `${dia}/${mes}/${anio}`;
  }

  protected reintentar(): void {
    const id = this.articulo()?.id ?? this.idActual();
    if (id !== null) {
      this.cargar(id);
    }
  }

  private idActual(): number | null {
    const id = Number(this.ruta.snapshot.paramMap.get('identificador'));
    return Number.isInteger(id) && id >= 1 ? id : null;
  }

  private cargar(id: number): void {
    this.cargando.set(true);
    this.error.set(null);
    this.noEncontrado.set(false);
    this.modoEdicion.set(false);
    this.mensajeAccion.set(null);
    this.errorEstado.set(null);

    this.catalogoApi.obtener(id).subscribe({
      next: (articulo) => {
        this.articulo.set(articulo);
        this.prepararVista(articulo);
        this.cargando.set(false);
        this.cargarMantenimientos(id);
      },
      error: (error: unknown) => {
        this.articulo.set(null);
        this.cargando.set(false);
        const noEncontrado = error instanceof HttpErrorResponse && error.status === 404;
        this.noEncontrado.set(noEncontrado);
        this.error.set(noEncontrado ? 'No encontramos el artículo solicitado en el catálogo.' : mensajeDeApi(error));
      },
    });
  }

  private prepararVista(articulo: Articulo): void {
    this.formularioEdicion.reset(
      {
        nombre: articulo.nombre,
        categoria: articulo.categoria as Categoria,
        precioPorDia: articulo.precioPorDia,
        descripcion: articulo.descripcion,
      },
      { emitEvent: false },
    );
    this.formularioEdicion.disable({ emitEvent: false });
  }

  private cargarMantenimientos(id: number): void {
    this.cargandoMantenimientos.set(true);
    this.errorMantenimientos.set(null);
    this.catalogoApi.listarMantenimientos(id).subscribe({
      next: (registros) => {
        this.mantenimientos.set([...registros].sort((a, b) => b.id - a.id));
        this.cargandoMantenimientos.set(false);
      },
      error: (error: unknown) => {
        this.mantenimientos.set([]);
        this.errorMantenimientos.set(mensajeDeApi(error));
        this.cargandoMantenimientos.set(false);
      },
    });
  }

  protected entrarEdicion(): void {
    const articulo = this.articulo();
    if (!articulo) return;

    this.mensajeAccion.set(null);
    this.errorEstado.set(null);
    this.erroresEdicion.set([]);
    this.erroresImagenes.set([]);
    this.intentoGuardarEdicion.set(false);

    this.formularioEdicion.reset({
      nombre: articulo.nombre,
      categoria: articulo.categoria as Categoria,
      precioPorDia: articulo.precioPorDia,
      descripcion: articulo.descripcion,
    });
    this.formularioEdicion.enable({ emitEvent: false });
    this.formularioEdicion.markAsPristine();

    this.fotosExistentes.set([...articulo.fotografiasUrl]);
    this.nuevasImagenes.set([]);
    this.indiceImagenActual.set(0);

    this.modoEdicion.set(true);
  }

  protected async cancelarEdicion(): Promise<void> {
    if (this.hayCambiosSinGuardar() && !(await this.confirmar('Hay cambios sin guardar. ¿Descartarlos?'))) {
      return;
    }

    this.nuevasImagenes.set([]);
    this.erroresEdicion.set([]);
    this.erroresImagenes.set([]);
    this.intentoGuardarEdicion.set(false);
    this.opcionesImagenAbiertas.set(false);

    this.modoEdicion.set(false);
    this.formularioEdicion.disable({ emitEvent: false });

    const articulo = this.articulo();
    if (articulo) {
      this.prepararVista(articulo);
    }
    this.fotosExistentes.set([]);
    this.indiceImagenActual.set(0);
  }

  public hayCambiosSinGuardar(): boolean {
    return this.modoEdicion() && this.formularioEdicion.dirty;
  }

  protected abrirOpcionesImagen(): void {
    if (this.puedeAgregarFoto() && !this.guardandoEdicion() && !this.seleccionandoImagenes()) {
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
    await this.agregarImagen(() =>
      this.foto.tomarFotosGaleria(MAX_IMAGENES - this.totalFotos()),
    );
  }

  private async agregarImagen(seleccionar: () => Promise<string[]>): Promise<void> {
    if (!this.puedeAgregarFoto() || this.guardandoEdicion() || this.seleccionandoImagenes()) return;

    this.seleccionandoImagenes.set(true);
    this.erroresImagenes.set([]);
    try {
      const rutas = await seleccionar();
      const nuevas: ImagenNueva[] = [];
      const cupoRestante = MAX_IMAGENES - this.totalFotos();

      for (const webPath of rutas.slice(0, cupoRestante)) {
        const archivo = await this.foto.convertirImgFile(webPath);
        this.validarArchivoImagen(archivo);
        nuevas.push({ webPath, archivo });
      }

      this.nuevasImagenes.update((actuales) => [...actuales, ...nuevas]);
      this.formularioEdicion.markAsDirty();
      if (nuevas.length > 0) {
        this.indiceImagenActual.set(this.imagenesParaVista().length - nuevas.length);
      }
    } catch (error) {
      if (!this.esCancelacionCamara(error)) {
        this.erroresImagenes.set([
          error instanceof Error ? error.message : 'No se pudieron agregar las imágenes seleccionadas.',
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
    if (archivo.size > MAX_IMAGEN_BYTES) {
      throw new Error('Cada imagen debe pesar 5 MB o menos.');
    }
  }

  private esCancelacionCamara(error: unknown): boolean {
    if (typeof error !== 'object' || error === null || !('code' in error)) return false;
    return (
      error.code === CameraErrorCode.TakePhotoCancelled ||
      error.code === CameraErrorCode.ChooseMediaCancelled
    );
  }

  protected eliminarImagenActual(): void {
    const vistas = this.imagenesParaVista();
    const indice = this.indiceImagenActual();
    const actual = vistas[indice];
    if (!actual) return;

    if (actual.esNueva) {
      this.nuevasImagenes.update((lista) => lista.filter((imagen) => imagen.webPath !== actual.clave));
    } else {
      this.fotosExistentes.update((lista) => lista.filter((url) => url !== actual.clave));
    }

    const restantes = this.imagenesParaVista().length;
    this.indiceImagenActual.set(Math.min(indice, Math.max(restantes - 1, 0)));
    this.formularioEdicion.markAsDirty();
    this.erroresImagenes.set([]);
  }

  protected actualizarIndiceImagen(event: Event): void {
    const carrusel = event.currentTarget;
    if (!(carrusel instanceof HTMLElement) || carrusel.clientWidth === 0) return;

    const ultimoIndice = this.imagenesParaVista().length - 1;
    if (ultimoIndice < 0) {
      this.indiceImagenActual.set(0);
      return;
    }
    const indice = Math.round(carrusel.scrollLeft / carrusel.clientWidth);
    this.indiceImagenActual.set(Math.max(0, Math.min(indice, ultimoIndice)));
  }

  protected guardarEdicion(): void {
    const articulo = this.articulo();
    if (!articulo || !this.modoEdicion()) return;

    this.intentoGuardarEdicion.set(true);

    if (this.totalFotos() === 0) {
      this.erroresImagenes.set(['Conserva o agrega al menos una imagen.']);
      return;
    }

    this.erroresImagenes.set([]);
    if (this.formularioEdicion.invalid) {
      this.formularioEdicion.markAllAsTouched();
      return;
    }

    if (this.guardandoEdicion()) return;

    this.guardandoEdicion.set(true);
    this.erroresEdicion.set([]);

    const datos = this.formularioEdicion.getRawValue();

    this.catalogoApi
      .actualizar(
        articulo.id,
        {
          nombre: datos.nombre,
          categoria: datos.categoria,
          descripcion: datos.descripcion,
          precioPorDia: datos.precioPorDia.toString(),
        },
        this.fotosExistentes(),
        this.nuevasImagenes().map((imagen) => imagen.archivo)
      )
      .pipe(finalize(() => this.guardandoEdicion.set(false)))
      .subscribe({
        next: (actualizado) => {
          this.articulo.set(actualizado);
          this.modoEdicion.set(false);
          this.formularioEdicion.disable({ emitEvent: false });
          this.mensajeAccion.set('Los cambios se guardaron correctamente.');
          this.vibracion();
          this.nuevasImagenes.set([]);
          this.fotosExistentes.set([]);
          this.indiceImagenActual.set(0);
          this.cargarMantenimientos(actualizado.id);
          
        },
        error: (error: HttpErrorResponse) => {
          const mensajes = error.status === 400 ? mensajesDelCuerpo(error.error) : [];
          this.erroresEdicion.set(mensajes.length ? mensajes : [mensajeDeApi(error)]);
        },
      });
  }

  protected async cambiarEstado(articulo: Articulo): Promise<void> {
    const activando = !articulo.activo;
    const encabezado = activando ? 'Reactivar artículo' : 'Desactivar artículo';
    const mensaje = activando
      ? `¿Confirmas reactivar ${articulo.nombre}? Volverá a aparecer en el catálogo del cliente.`
      : `¿Confirmas desactivar ${articulo.nombre}? Dejará de aparecer en el catálogo del cliente y no podrá agregarse a nuevas reservas. Sus reservas actuales se conservan.`;

    const alerta = await this.alertController.create({
      header: encabezado,
      message: mensaje,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Confirmar', handler: () => this.ejecutarCambioEstado(articulo, activando) },
      ],
    });
    await alerta.present();
  }

  private ejecutarCambioEstado(articulo: Articulo, activando: boolean): void {
    this.cambiandoEstado.set(true);
    this.errorEstado.set(null);
    this.mensajeAccion.set(null);

    this.catalogoApi.cambiarEstado(articulo.id, activando).subscribe({
      next: (actualizado) => {
        this.cambiandoEstado.set(false);
        this.articulo.set(actualizado);
        this.prepararVista(actualizado);
        this.mensajeAccion.set(
          activando ? 'El artículo se reactivó correctamente.' : 'El artículo se desactivó correctamente.',
        );
        this.vibracion();
      },
      error: (error: unknown) => {
        this.errorEstado.set(mensajeDeApi(error));
        this.cambiandoEstado.set(false);
      },
    });
  }

  protected abrirModalAjuste(): void {
    this.formularioAjuste.reset({ esIncremento: true, cantidad: 1, motivo: 'adquisicion' });
    this.errorAjuste.set(null);
    this.mensajeAccion.set(null);
    this.mostrarModalAjuste.set(true);
  }

  protected cerrarModalAjuste(): void {
    if (this.guardandoAjuste()) return;
    this.mostrarModalAjuste.set(false);
    this.errorAjuste.set(null);
  }

  protected abrirModalMantenimiento(): void {
    this.formularioMantenimiento.reset({
      cantidad: 1,
      fechaInicio: '',
      fechaTermino: '',
      motivo: 'reparacion',
    });
    this.errorMantenimiento.set(null);
    this.mensajeAccion.set(null);
    this.mostrarModalMantenimiento.set(true);
  }

  protected cerrarModalMantenimiento(): void {
    if (this.guardandoMantenimiento()) return;
    this.mostrarModalMantenimiento.set(false);
    this.errorMantenimiento.set(null);
  }

  protected async guardarAjuste(articulo: Articulo): Promise<void> {
    if (this.formularioAjuste.invalid) {
      this.formularioAjuste.markAllAsTouched();
      return;
    }

    const datos = this.formularioAjuste.getRawValue();
    if (
      !datos.esIncremento &&
      !(await this.confirmar(`¿Confirmas retirar ${datos.cantidad} pieza(s) de ${articulo.nombre}? Esta operación no se puede deshacer.`))
    ) {
      return;
    }

    this.guardandoAjuste.set(true);
    this.errorAjuste.set(null);

    this.catalogoApi
      .ajustarExistencia({
        articuloId: articulo.id,
        cantidad: datos.cantidad,
        esIncremento: datos.esIncremento,
        motivo: datos.motivo,
      })
      .subscribe({
        next: () => {
          this.guardandoAjuste.set(false);
          this.mostrarModalAjuste.set(false);
          this.mensajeAccion.set('El ajuste se registró correctamente y se actualizaron las existencias.');
          this.vibracion();
          this.recargarArticulo();
        },
        error: (error: unknown) => {
          this.errorAjuste.set(mensajeDeApi(error));
          this.guardandoAjuste.set(false);
        },
      });
  }

  protected async guardarMantenimiento(articulo: Articulo): Promise<void> {
    if (this.formularioMantenimiento.invalid) {
      this.formularioMantenimiento.markAllAsTouched();
      return;
    }

    const datos = this.formularioMantenimiento.getRawValue();
    const confirmado = await this.confirmar(
      `¿Confirmas bloquear ${datos.cantidad} pieza(s) de ${articulo.nombre} del ${datos.fechaInicio} al ${datos.fechaTermino} por ${datos.motivo === 'reparacion' ? 'reparación' : 'limpieza'}?`,
    );
    if (!confirmado) return;

    this.guardandoMantenimiento.set(true);
    this.errorMantenimiento.set(null);

    this.catalogoApi
      .registrarMantenimiento({
        articuloId: articulo.id,
        cantidad: datos.cantidad,
        fechaInicio: datos.fechaInicio,
        fechaTermino: datos.fechaTermino,
        motivo: datos.motivo,
      })
      .subscribe({
        next: () => {
          this.guardandoMantenimiento.set(false);
          this.mostrarModalMantenimiento.set(false);
          this.mensajeAccion.set('El mantenimiento se registró correctamente.');
          this.vibracion();
          this.recargarArticulo();
        },
        error: (error: unknown) => {
          this.errorMantenimiento.set(mensajeDeApi(error));
          this.guardandoMantenimiento.set(false);
        },
      });
  }

  private recargarArticulo(): void {
    const id = this.articulo()?.id ?? this.idActual();
    if (id !== null) {
      this.catalogoApi.obtener(id).subscribe({
        next: (articulo) => {
          this.articulo.set(articulo);
          this.prepararVista(articulo);
          this.cargarMantenimientos(id);
        },
        error: (error: unknown) => {
          this.errorEstado.set(mensajeDeApi(error));
        },
      });
    }
  }

  private async confirmar(mensaje: string): Promise<boolean> {
    return new Promise((resolver) => {
      void this.alertController
        .create({
          header: 'Confirmación',
          message: mensaje,
          buttons: [
            { text: 'Cancelar', role: 'cancel', handler: () => resolver(false) },
            { text: 'Confirmar', handler: () => resolver(true) },
          ],
        })
        .then(async (alerta) => {
          await alerta.present();
        });
    });
  }

  private async vibracion(): Promise<void> {
    return Haptics.impact({ style: ImpactStyle.Medium });
  }
}
