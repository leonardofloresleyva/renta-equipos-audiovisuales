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
} from '../model/reserva';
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
      fechaInicio:
        'fechaInicio' in parcial
          ? (parcial.fechaInicio ?? null)
          : actuales.fechaInicio,
      fechaFin:
        'fechaFin' in parcial ? (parcial.fechaFin ?? null) : actuales.fechaFin,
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
