import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BehaviorSubject, catchError, combineLatest, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';
import type { Articulo } from '../../model/articulo';
import type { MotivoAjusteExistencia } from '../../model/ajuste-existencia';
import type { Mantenimiento, MotivoMantenimiento } from '../../model/mantenimiento';
import { API_URL, MAX_IMG_SIZE_B } from '../../config';
import { Catalogo } from '../../services/catalogo';
import { CatalogoApi } from '../../services/catalogo-api';
import { mensajeDeApi, mensajesDelCuerpo } from '../../services/errores';
import { CATEGORIAS, type Categoria } from '../../utils/categorias';

interface ResultadoDetalle {
  articulo: Articulo | null;
  cargando: boolean;
  error: string | null;
  noEncontrado: boolean;
  mantenimientos: Mantenimiento[];
  cargandoMantenimientos: boolean;
  errorMantenimientos: string | null;
}

interface ResultadoMantenimientos {
  mantenimientos: Mantenimiento[];
  cargandoMantenimientos: boolean;
  errorMantenimientos: string | null;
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

function obtenerFechaMinimaMantenimiento(): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + 1);
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-detalle-articulo',
  standalone: true,
  templateUrl: './detalle-articulo.html',
})
export class DetalleArticulo {
  private readonly ruta = inject(ActivatedRoute);
  private readonly catalogoApi = inject(CatalogoApi);
  private readonly catalogo = inject(Catalogo);
  private readonly reintentos = new BehaviorSubject(0);
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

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
          return of<ResultadoDetalle>({
            articulo: null,
            cargando: false,
            error: 'El identificador del artículo no es válido.',
            noEncontrado: true,
            mantenimientos: [],
            cargandoMantenimientos: false,
            errorMantenimientos: null,
          });
        }

        const detalle = this.catalogoApi.obtener(id).pipe(
          map(
            (articulo): ResultadoDetalle => ({
              articulo,
              cargando: false,
              error: null,
              noEncontrado: false,
              mantenimientos: [],
              cargandoMantenimientos: false,
              errorMantenimientos: null,
            }),
          ),
          catchError((error: unknown) => {
            const noEncontrado = error instanceof HttpErrorResponse && error.status === 404;
            return of<ResultadoDetalle>({
              articulo: null,
              cargando: false,
              error: noEncontrado ? 'No encontramos el artículo solicitado en el catálogo.' : mensajeDeApi(error),
              noEncontrado,
              mantenimientos: [],
              cargandoMantenimientos: false,
              errorMantenimientos: null,
            });
          }),
          startWith<ResultadoDetalle>({
            articulo: null,
            cargando: true,
            error: null,
            noEncontrado: false,
            mantenimientos: [],
            cargandoMantenimientos: false,
            errorMantenimientos: null,
          }),
        );

        const mantenimientos = this.catalogoApi.listarMantenimientos(id).pipe(
          map(
            (registros): ResultadoMantenimientos => ({
              mantenimientos: [...registros].sort((a, b) => b.id - a.id),
              cargandoMantenimientos: false,
              errorMantenimientos: null,
            }),
          ),
          catchError((error: unknown) =>
            of<ResultadoMantenimientos>({
              mantenimientos: [],
              cargandoMantenimientos: false,
              errorMantenimientos: mensajeDeApi(error),
            }),
          ),
          startWith<ResultadoMantenimientos>({
            mantenimientos: [],
            cargandoMantenimientos: true,
            errorMantenimientos: null,
          }),
        );

        return combineLatest([detalle, mantenimientos]).pipe(
          map(([resultadoDetalle, resultadoMantenimientos]) => ({
            ...resultadoDetalle,
            ...resultadoMantenimientos,
          })),
        );
      }),
    ),
    {
      initialValue: {
        articulo: null,
        cargando: true,
        error: null,
        noEncontrado: false,
        mantenimientos: [],
        cargandoMantenimientos: true,
        errorMantenimientos: null,
      } as ResultadoDetalle,
    },
  );

  protected readonly articuloActualizado = signal<Articulo | null>(null);
  protected readonly articulo = computed(
    () => this.articuloActualizado() ?? this.resultado().articulo,
  );
  protected readonly cargando = computed(() => this.resultado().cargando);
  protected readonly error = computed(() => this.resultado().error);
  protected readonly noEncontrado = computed(() => this.resultado().noEncontrado);
  protected readonly mantenimientos = computed(() => this.resultado().mantenimientos);
  protected readonly cargandoMantenimientos = computed(() => this.resultado().cargandoMantenimientos);
  protected readonly errorMantenimientos = computed(() => this.resultado().errorMantenimientos);
  protected readonly indiceImagen = signal(0);
  protected readonly mostrarModalAjuste = signal(false);
  protected readonly mostrarModalMantenimiento = signal(false);
  protected readonly guardandoAjuste = signal(false);
  protected readonly guardandoMantenimiento = signal(false);
  protected readonly errorAjuste = signal<string | null>(null);
  protected readonly errorMantenimiento = signal<string | null>(null);
  protected readonly mensajeAccion = signal<string | null>(null);
  protected readonly cambiandoEstado = signal(false);
  protected readonly errorEstado = signal<string | null>(null);
  protected readonly fechaMinimaMantenimiento = obtenerFechaMinimaMantenimiento();

  protected readonly categorias = CATEGORIAS;
  protected readonly modoEdicion = signal(false);
  protected readonly guardandoEdicion = signal(false);
  protected readonly erroresEdicion = signal<string[]>([]);
  protected readonly erroresImagenes = signal<string[]>([]);
  protected readonly intentoGuardarEdicion = signal(false);
  protected readonly fotosExistentes = signal<string[]>([]);
  protected readonly nuevasImagenes = signal(new Map<string, File>());
  protected readonly fotoSeleccionada = signal<string | null>(null);
  protected readonly nuevasParaVista = computed(() =>
    Array.from(this.nuevasImagenes(), ([url, archivo]) => ({ url, archivo })),
  );
  protected readonly totalFotos = computed(
    () => this.fotosExistentes().length + this.nuevasImagenes().size,
  );
  protected readonly puedeAgregarFoto = computed(() => this.totalFotos() < 5);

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

  protected readonly formularioEdicion = this.formBuilder.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(200)]],
    categoria: ['Cámaras' as Categoria, Validators.required],
    precioPorDia: [0, [Validators.required, Validators.min(0)]],
    descripcion: ['', [Validators.required, Validators.maxLength(2000)]],
  });

  constructor() {
    this.formularioEdicion.disable({ emitEvent: false });

    this.formularioAjuste.controls.esIncremento.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((esIncremento) => {
        this.formularioAjuste.controls.motivo.setValue(esIncremento ? 'adquisicion' : 'perdida');
        this.formularioAjuste.controls.motivo.markAsUntouched();
      });

    effect(() => {
      const articulo = this.articulo();
      const editando = this.modoEdicion();
      if (!articulo || editando) return;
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
    });

    this.destroyRef.onDestroy(() => {
      for (const url of this.nuevasImagenes().keys()) {
        URL.revokeObjectURL(url);
      }
    });
  }

  protected cambiarImagen(indice: number): void {
    const cantidadImagenes = this.articulo()?.fotografiasUrl.length ?? 0;
    if (indice >= 0 && indice < cantidadImagenes) {
      this.indiceImagen.set(indice);
    }
  }

  protected urlFotografia(url: string): string {
    return new URL(url, API_URL).href;
  }

  protected reintentar(): void {
    this.articuloActualizado.set(null);
    this.reintentos.next(this.reintentos.value + 1);
  }

  protected entrarEdicion(): void {
    const articulo = this.articulo();
    if (!articulo) return;

    this.mostrarModalAjuste.set(false);
    this.mostrarModalMantenimiento.set(false);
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
    this.nuevasImagenes.set(new Map());
    this.fotoSeleccionada.set(articulo.fotografiasUrl[0] ?? null);

    this.modoEdicion.set(true);
  }

  protected cancelarEdicion(): void {
    if (this.hayCambios() && !confirm('Hay cambios sin guardar. ¿Descartarlos?')) {
      return;
    }

    for (const url of this.nuevasImagenes().keys()) {
      URL.revokeObjectURL(url);
    }
    this.nuevasImagenes.set(new Map());
    this.erroresEdicion.set([]);
    this.erroresImagenes.set([]);
    this.intentoGuardarEdicion.set(false);

    this.modoEdicion.set(false);
    this.formularioEdicion.disable({ emitEvent: false });

    const articulo = this.articulo();
    this.fotosExistentes.set(articulo ? [...articulo.fotografiasUrl] : []);
    this.fotoSeleccionada.set(articulo?.fotografiasUrl[0] ?? null);
    this.indiceImagen.set(0);
  }

  protected hayCambios(): boolean {
    return this.formularioEdicion.dirty;
  }

  puedeSalir(): boolean {
    return !this.modoEdicion() || !this.hayCambios();
  }

  protected seleccionarFoto(url: string): void {
    if (this.modoEdicion()) {
      this.fotoSeleccionada.set(url);
    }
  }

  private seleccionarSiguiente(): void {
    this.fotoSeleccionada.set(
      this.fotosExistentes()[0] ?? this.nuevasImagenes().keys().next().value ?? null,
    );
  }

  protected onFileSelected(evento: Event): void {
    if (!this.modoEdicion()) return;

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
    this.formularioEdicion.markAsDirty();
    this.erroresImagenes.set([]);
  }

  protected quitarNueva(url: string): void {
    if (!this.modoEdicion()) return;

    const actuales = this.nuevasImagenes();
    if (!actuales.has(url)) return;

    const siguientes = new Map(actuales);
    siguientes.delete(url);
    this.nuevasImagenes.set(siguientes);
    URL.revokeObjectURL(url);
    if (this.fotoSeleccionada() === url) this.seleccionarSiguiente();
    this.formularioEdicion.markAsDirty();
  }

  protected quitarExistente(url: string): void {
    if (!this.modoEdicion()) return;

    this.fotosExistentes.update((lista) => lista.filter((foto) => foto !== url));
    if (this.fotoSeleccionada() === url) this.seleccionarSiguiente();
    this.formularioEdicion.markAsDirty();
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
        [...this.nuevasImagenes().values()],
      )
      .subscribe({
        next: (actualizado) => {
          this.guardandoEdicion.set(false);
          this.articuloActualizado.set(actualizado);
          this.modoEdicion.set(false);
          this.formularioEdicion.disable({ emitEvent: false });
          this.mensajeAccion.set('Los cambios se guardaron correctamente.');
          this.catalogo.recargar();

          for (const url of this.nuevasImagenes().keys()) {
            URL.revokeObjectURL(url);
          }
          this.nuevasImagenes.set(new Map());
          this.fotosExistentes.set([...actualizado.fotografiasUrl]);
          this.fotoSeleccionada.set(actualizado.fotografiasUrl[0] ?? null);
          this.indiceImagen.set(0);
        },
        error: (error: HttpErrorResponse) => {
          const mensajes = error.status === 400 ? mensajesDelCuerpo(error.error) : [];
          this.erroresEdicion.set(mensajes.length ? mensajes : [mensajeDeApi(error)]);
          this.guardandoEdicion.set(false);
        },
      });
  }

  protected cambiarEstado(articulo: Articulo): void {
    const activando = !articulo.activo;
    const confirmacion = activando
      ? `¿Confirmas reactivar ${articulo.nombre}? Volverá a aparecer en el catálogo del cliente.`
      : `¿Confirmas desactivar ${articulo.nombre}? Dejará de aparecer en el catálogo del cliente y no podrá agregarse a nuevas reservas. Sus reservas actuales se conservan.`;

    if (!confirm(confirmacion)) return;

    this.cambiandoEstado.set(true);
    this.errorEstado.set(null);
    this.mensajeAccion.set(null);

    this.catalogoApi.cambiarEstado(articulo.id, activando).subscribe({
      next: () => {
        this.cambiandoEstado.set(false);
        this.mensajeAccion.set(
          activando
            ? 'El artículo se reactivó correctamente.'
            : 'El artículo se desactivó correctamente.',
        );
        this.catalogo.recargar();
        this.reintentar();
      },
      error: (error: unknown) => {
        this.errorEstado.set(mensajeDeApi(error));
        this.cambiandoEstado.set(false);
      },
    });
  }

  protected recargarMantenimientos(): void {
    this.reintentar();
  }

  protected formatearFechaMantenimiento(fecha: string): string {
    const [anio, mes, dia] = fecha.slice(0, 10).split('-');
    return `${dia}/${mes}/${anio}`;
  }

  protected abrirModalAjuste(): void {
    this.formularioAjuste.reset({
      esIncremento: true,
      cantidad: 1,
      motivo: 'adquisicion',
    });
    this.errorAjuste.set(null);
    this.mensajeAccion.set(null);
    this.mostrarModalAjuste.set(true);
    this.mostrarModalMantenimiento.set(false);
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
    this.mostrarModalAjuste.set(false);
  }

  protected cerrarModalAjuste(): void {
    if (this.guardandoAjuste()) return;

    this.mostrarModalAjuste.set(false);
    this.formularioAjuste.reset({
      esIncremento: true,
      cantidad: 1,
      motivo: 'adquisicion',
    });
    this.errorAjuste.set(null);
  }

  protected cerrarModalMantenimiento(): void {
    if (this.guardandoMantenimiento()) return;

    this.mostrarModalMantenimiento.set(false);
    this.errorMantenimiento.set(null);
  }

  protected guardarAjuste(articulo: Articulo): void {
    if (this.formularioAjuste.invalid) {
      this.formularioAjuste.markAllAsTouched();
      return;
    }

    const datos = this.formularioAjuste.getRawValue();
    if (
      !datos.esIncremento
      && !confirm(`¿Confirmas retirar ${datos.cantidad} pieza(s) de ${articulo.nombre}? Esta operación no se puede deshacer.`)
    ) {
      return;
    }

    this.guardandoAjuste.set(true);
    this.errorAjuste.set(null);

    this.catalogoApi.ajustarExistencia({
      articuloId: articulo.id,
      cantidad: datos.cantidad,
      esIncremento: datos.esIncremento,
      motivo: datos.motivo,
    }).subscribe({
      next: () => {
        this.guardandoAjuste.set(false);
        this.mostrarModalAjuste.set(false);
        this.mensajeAccion.set('El ajuste se registró correctamente y se actualizaron las existencias.');
        this.formularioAjuste.reset({
          esIncremento: true,
          cantidad: 1,
          motivo: 'adquisicion',
        });
        this.catalogo.recargar();
        this.reintentar();
      },
      error: (error: unknown) => {
        this.errorAjuste.set(mensajeDeApi(error));
        this.guardandoAjuste.set(false);
      },
    });
  }

  protected guardarMantenimiento(articulo: Articulo): void {
    if (this.formularioMantenimiento.invalid) {
      this.formularioMantenimiento.markAllAsTouched();
      return;
    }

    const datos = this.formularioMantenimiento.getRawValue();
    if (
      !confirm(
        `¿Confirmas bloquear ${datos.cantidad} pieza(s) de ${articulo.nombre} del ${datos.fechaInicio} al ${datos.fechaTermino} por ${datos.motivo === 'reparacion' ? 'reparación' : 'limpieza'}?`,
      )
    ) {
      return;
    }

    this.guardandoMantenimiento.set(true);
    this.errorMantenimiento.set(null);
    this.catalogoApi.registrarMantenimiento({
      articuloId: articulo.id,
      ...datos,
    }).subscribe({
      next: () => {
        this.guardandoMantenimiento.set(false);
        this.mostrarModalMantenimiento.set(false);
        this.mensajeAccion.set('El mantenimiento se registró correctamente.');
        this.catalogo.recargar();
        this.reintentar();
        this.recargarMantenimientos();
      },
      error: (error: unknown) => {
        this.errorMantenimiento.set(mensajeDeApi(error));
        this.guardandoMantenimiento.set(false);
      },
    });
  }
}
