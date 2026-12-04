import { computed, inject, Service, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  BehaviorSubject,
  catchError,
  combineLatest,
  map,
  of,
  startWith,
  switchMap,
  tap,
} from 'rxjs';
import { Articulo } from '../model/articulo';
import { Cliente } from '../model/cliente';
import {
  ArticuloReserva,
  DepositoGarantia,
  FiltrosReservaAdmin,
  Reserva,
  SolicitudCancelacion,
} from '../model/reserva';
import { fechaEntregaVencida } from '../reservas/formato-reserva';
import { CatalogoApi } from './catalogo-api';
import { mensajeDeApi } from './errores';
import { ReservasApi } from './reservas-api';

interface ResultadoLista {
  cargando: boolean;
  error: string | null;
  reservas: Reserva[];
}

interface ResultadoDetalle {
  cargando: boolean;
  error: string | null;
  articulos: ArticuloReserva[];
  garantia: DepositoGarantia | null;
}

@Service()
export class Reservas {
  private readonly api = inject(ReservasApi);
  private readonly catalogoApi = inject(CatalogoApi);

  readonly clientes = toSignal(
    this.api.listarClientes().pipe(
      map((clientes) => {
        const mapa = new Map<number, Cliente>();
        for (const cliente of clientes) mapa.set(cliente.id, cliente);
        return mapa;
      }),
      catchError(() => of(new Map<number, Cliente>())),
    ),
    { initialValue: new Map<number, Cliente>() },
  );

  readonly catalogo = toSignal(
    this.catalogoApi.listar({}).pipe(catchError(() => of([] as Articulo[]))),
    { initialValue: [] as Articulo[] },
  );

  readonly articulosPorId = computed(() => {
    const mapa = new Map<number, Articulo>();
    for (const articulo of this.catalogo()) mapa.set(articulo.id, articulo);
    return mapa;
  });

  private readonly recargasSolicitudes = new BehaviorSubject(0);

  readonly solicitudesPendientes = toSignal(
    this.recargasSolicitudes.pipe(
      switchMap(() =>
        this.api.listarSolicitudesPendientes().pipe(
          map((solicitudes) => {
            const mapa = new Map<number, SolicitudCancelacion>();
            for (const solicitud of solicitudes) {
              mapa.set(solicitud.reservaId, solicitud);
            }
            return mapa;
          }),
          catchError(() => of(new Map<number, SolicitudCancelacion>())),
        ),
      ),
    ),
    { initialValue: new Map<number, SolicitudCancelacion>() },
  );

  readonly cancelando = signal(false);
  readonly errorCancelacion = signal<string | null>(null);
  readonly mensajeCancelacion = signal<string | null>(null);

  private readonly busquedas = new BehaviorSubject<FiltrosReservaAdmin>({});
  private readonly _filtrosActuales = signal<FiltrosReservaAdmin>({});

  private readonly seleccionadas = new BehaviorSubject<number | null>(null);
  private readonly recargasDetalle = new BehaviorSubject(0);

  private readonly resultado = toSignal(
    this.busquedas.pipe(
      switchMap((filtros) =>
        this.api.listar(filtros).pipe(
          map(
            (reservas): ResultadoLista => ({
              cargando: false,
              error: null,
              reservas,
            }),
          ),
          catchError((e) =>
            of<ResultadoLista>({
              cargando: false,
              error: mensajeDeApi(e),
              reservas: [],
            }),
          ),
          startWith<ResultadoLista>({
            cargando: true,
            error: null,
            reservas: [],
          }),
          tap((resultado) => {
            if (!resultado.cargando && !resultado.error) {
              this.ajustarSeleccion(resultado.reservas);
            }
          }),
        ),
      ),
    ),
    {
      initialValue: {
        cargando: true,
        error: null,
        reservas: [],
      } as ResultadoLista,
    },
  );

  readonly reservas = computed(() => this.resultado().reservas);
  readonly cargando = computed(() => this.resultado().cargando);
  readonly error = computed(() => this.resultado().error);
  readonly filtrosActuales = this._filtrosActuales.asReadonly();

  readonly seleccionadaId = toSignal(this.seleccionadas, {
    initialValue: null,
  });

  private readonly detalle = toSignal(
    combineLatest([this.seleccionadas, this.recargasDetalle]).pipe(
      switchMap(([id]) => {
        if (id === null) {
          return of<ResultadoDetalle>({
            cargando: false,
            error: null,
            articulos: [],
            garantia: null,
          });
        }

        return combineLatest([
          this.api.listarArticulos(id),
          this.api.obtenerGarantia(id),
        ]).pipe(
          map(
            ([articulos, garantia]): ResultadoDetalle => ({
              cargando: false,
              error: null,
              articulos,
              garantia,
            }),
          ),
          catchError((e) =>
            of<ResultadoDetalle>({
              cargando: false,
              error: mensajeDeApi(e),
              articulos: [],
              garantia: null,
            }),
          ),
          startWith<ResultadoDetalle>({
            cargando: true,
            error: null,
            articulos: [],
            garantia: null,
          }),
        );
      }),
    ),
    {
      initialValue: {
        cargando: false,
        error: null,
        articulos: [],
        garantia: null,
      } as ResultadoDetalle,
    },
  );

  readonly detalleCargando = computed(() => this.detalle().cargando);
  readonly detalleError = computed(() => this.detalle().error);
  readonly detalleArticulos = computed(() => this.detalle().articulos);
  readonly detalleGarantia = computed(() => this.detalle().garantia);

  readonly seleccionada = computed(() => {
    const id = this.seleccionadaId();
    if (id === null) return null;
    return this.reservas().find((reserva) => reserva.id === id) ?? null;
  });

  readonly clienteSeleccionado = computed(() => {
    const reserva = this.seleccionada();
    if (!reserva) return null;
    return this.clientes().get(reserva.clienteId) ?? null;
  });

  readonly solicitudSeleccionada = computed(() => {
    const reserva = this.seleccionada();
    if (!reserva) return null;
    return this.solicitudesPendientes().get(reserva.id) ?? null;
  });

  readonly entregaVencida = computed(() => {
    const reserva = this.seleccionada();
    return reserva ? fechaEntregaVencida(reserva.fechaEntrega) : false;
  });

  readonly puedeCancelarSeleccionada = computed(() => {
    const reserva = this.seleccionada();
    if (!reserva || reserva.estado !== 'apartada') return false;
    return this.solicitudSeleccionada() !== null || this.entregaVencida();
  });

  buscar(texto: string): void {
    this.filtrar({ nombreCliente: texto });
  }

  filtrar(parcial: FiltrosReservaAdmin): void {
    const actuales = this._filtrosActuales();
    const siguiente: FiltrosReservaAdmin = {
      nombreCliente:
        'nombreCliente' in parcial
          ? parcial.nombreCliente?.trim() || undefined
          : actuales.nombreCliente,
      estado: 'estado' in parcial ? (parcial.estado ?? null) : actuales.estado,
      fechaEntrega:
        'fechaEntrega' in parcial
          ? (parcial.fechaEntrega ?? null)
          : actuales.fechaEntrega,
      fechaRecoleccion:
        'fechaRecoleccion' in parcial
          ? (parcial.fechaRecoleccion ?? null)
          : actuales.fechaRecoleccion,
    };
    this._filtrosActuales.set(siguiente);
    this.busquedas.next(siguiente);
  }

  limpiarFiltros(): void {
    this._filtrosActuales.set({});
    this.busquedas.next({});
  }

  recargar(): void {
    this.busquedas.next(this.busquedas.value);
  }

  seleccionar(reserva: Reserva | null): void {
    this.seleccionadas.next(reserva ? reserva.id : null);
  }

  reintentarDetalle(): void {
    this.recargasDetalle.next(this.recargasDetalle.value + 1);
  }

  cancelarSeleccionada(): void {
    const reserva = this.seleccionada();
    if (!reserva || !this.puedeCancelarSeleccionada() || this.cancelando()) {
      return;
    }

    this.cancelando.set(true);
    this.errorCancelacion.set(null);
    this.mensajeCancelacion.set(null);

    this.api.cancelar(reserva.id).subscribe({
      next: () => {
        this.cancelando.set(false);
        this.mensajeCancelacion.set(
          `La reserva #${reserva.folio} se canceló correctamente.`,
        );
        this.recargar();
        this.reintentarDetalle();
        this.recargarSolicitudes();
      },
      error: (error: unknown) => {
        this.cancelando.set(false);
        this.errorCancelacion.set(mensajeDeApi(error));
      },
    });
  }

  limpiarErrorCancelacion(): void {
    this.errorCancelacion.set(null);
  }

  limpiarMensajeCancelacion(): void {
    this.mensajeCancelacion.set(null);
  }

  private recargarSolicitudes(): void {
    this.recargasSolicitudes.next(this.recargasSolicitudes.value + 1);
  }

  private ajustarSeleccion(reservas: Reserva[]): void {
    const actual = this.seleccionadas.value;

    if (reservas.length === 0) {
      if (actual !== null) this.seleccionadas.next(null);
      return;
    }

    if (actual === null || !reservas.some((reserva) => reserva.id === actual)) {
      this.seleccionadas.next(reservas[0].id);
    }
  }
}
