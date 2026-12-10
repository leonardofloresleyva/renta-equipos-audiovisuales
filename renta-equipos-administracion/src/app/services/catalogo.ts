import { computed, inject, Service, signal } from "@angular/core";
import { CatalogoApi } from "./catalogo-api";
import { BehaviorSubject, catchError, map, of, startWith, switchMap } from "rxjs";
import { Articulo } from "../model/articulo";
import { toSignal } from "@angular/core/rxjs-interop";
import { mensajeDeApi } from "./errores";
import { FiltrosCatalogo } from "../model/filtro-catalogo";

interface Resultado {
  cargando: boolean;
  error: string | null;
  articulos: Articulo[];
}

@Service()
export class Catalogo {
    private readonly api = inject(CatalogoApi);

    private readonly busquedas = new BehaviorSubject<FiltrosCatalogo>({});
    private readonly _filtrosActuales = signal<FiltrosCatalogo>({});
    
    private readonly resultado = toSignal(
        this.busquedas.pipe(
        switchMap((filtro) =>
            this.api.listar(filtro).pipe(
                map((articulos): Resultado => ({ cargando: false, error: null, articulos })),
                catchError((e) => of<Resultado>({ cargando: false, error: mensajeDeApi(e), articulos: [] })),
                startWith<Resultado>({ cargando: true, error: null, articulos: [] })
            )
        )
    ),
    { initialValue: { cargando: true, error: null, articulos: [] } as Resultado },
  );

  readonly articulos = computed(() => this.resultado().articulos);
  readonly cargando = computed(() => this.resultado().cargando);
  readonly error = computed(() => this.resultado().error);
  readonly filtrosActuales = this._filtrosActuales.asReadonly();

  aplicarFiltros(filtros: FiltrosCatalogo): void {
    const normalizados: FiltrosCatalogo = {
      ...(filtros.nombre?.trim() ? { nombre: filtros.nombre.trim() } : {}),
      ...(filtros.categoria?.trim() ? { categoria: filtros.categoria.trim() } : {}),
      estado: filtros.estado ?? 'todos',
      precioMinimo: filtros.precioMinimo ?? null,
      precioMaximo: filtros.precioMaximo ?? null,
    };
    this._filtrosActuales.set(normalizados);
    this.busquedas.next(normalizados);
  }

  recargar(): void {
    this.busquedas.next(this.busquedas.value);
  }
}