import { Component, WritableSignal, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../../config';
import { ArticuloFueraDeServicio } from '../../model/articulo-fuera-de-servicio';
import { ArticuloMasRentado } from '../../model/articulo-mas-rentado';
import { mensajeDeApi } from '../../services/errores';
import { ResumenApi } from '../../services/resumen-api';

type EstadoCarga<T> =
  | { estado: 'cargando' }
  | { estado: 'error'; mensaje: string }
  | { estado: 'listo'; datos: T };

type ClaveSolicitud =
  | 'entregas'
  | 'recolecciones'
  | 'mantenimiento'
  | 'ingresos'
  | 'rentados';

type PeriodoPreset = 'semana' | 'mes' | 'anio' | 'personalizado';
type LimiteTop = 5 | 10 | 20 | 50;

function fechaLocal(fecha: Date): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

function restarMeses(fecha: Date, meses: number): Date {
  const resultado = new Date(fecha.getFullYear(), fecha.getMonth() - meses, 1);
  const ultimoDia = new Date(
    resultado.getFullYear(),
    resultado.getMonth() + 1,
    0,
  ).getDate();
  resultado.setDate(Math.min(fecha.getDate(), ultimoDia));
  return resultado;
}

function rangoParaPeriodo(periodo: Exclude<PeriodoPreset, 'personalizado'>): {
  inicio: string;
  fin: string;
} {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const inicio = new Date(hoy);
  if (periodo === 'semana') {
    inicio.setDate(inicio.getDate() - 6);
  } else if (periodo === 'mes') {
    inicio.setTime(restarMeses(hoy, 1).getTime());
  } else {
    inicio.setTime(restarMeses(hoy, 12).getTime());
  }

  return { inicio: fechaLocal(inicio), fin: fechaLocal(hoy) };
}

@Component({
  imports: [FormsModule],
  selector: 'app-resumen-page',
  templateUrl: './resumen-page.html',
})
export class ResumenPage {
  private readonly api = inject(ResumenApi);
  private readonly versiones: Record<ClaveSolicitud, number> = {
    entregas: 0,
    recolecciones: 0,
    mantenimiento: 0,
    ingresos: 0,
    rentados: 0,
  };

  protected readonly entregasDelDia = signal<EstadoCarga<number>>({
    estado: 'cargando',
  });
  protected readonly recoleccionesPendientes = signal<EstadoCarga<number>>({
    estado: 'cargando',
  });
  protected readonly piezasFueraDeServicio = signal<
    EstadoCarga<ArticuloFueraDeServicio[]>
  >({ estado: 'cargando' });
  protected readonly ingresosAcumulados = signal<EstadoCarga<number>>({
    estado: 'cargando',
  });
  protected readonly articulosMasRentados = signal<
    EstadoCarga<ArticuloMasRentado[]>
  >({ estado: 'cargando' });

  protected readonly periodo = signal<PeriodoPreset>('mes');
  protected readonly fechaInicio = signal('');
  protected readonly fechaFin = signal('');
  protected readonly limiteTop = signal<LimiteTop>(5);
  protected readonly opcionesTop: readonly LimiteTop[] = [5, 10, 20, 50];

  constructor() {
    const rango = rangoParaPeriodo('mes');
    this.fechaInicio.set(rango.inicio);
    this.fechaFin.set(rango.fin);
    this.cargarDatosGenerales();
    this.cargarDatosDelPeriodo();
  }

  protected cambiarPeriodo(periodo: PeriodoPreset): void {
    this.periodo.set(periodo);
    if (periodo !== 'personalizado') {
      const rango = rangoParaPeriodo(periodo);
      this.fechaInicio.set(rango.inicio);
      this.fechaFin.set(rango.fin);
    }
    this.cargarDatosDelPeriodo();
  }

  protected cambiarFechaInicio(fecha: string): void {
    this.fechaInicio.set(fecha);
    if (this.periodo() === 'personalizado') this.cargarDatosDelPeriodo();
  }

  protected cambiarFechaFin(fecha: string): void {
    this.fechaFin.set(fecha);
    if (this.periodo() === 'personalizado') this.cargarDatosDelPeriodo();
  }

  protected cambiarLimiteTop(limite: LimiteTop): void {
    this.limiteTop.set(limite);
    this.cargarArticulosMasRentados();
  }

  protected etiquetaPeriodo(): string {
    switch (this.periodo()) {
      case 'semana':
        return 'ÚLTIMA SEMANA';
      case 'mes':
        return 'ÚLTIMO MES';
      case 'anio':
        return 'ÚLTIMO AÑO';
      case 'personalizado':
        return 'PERÍODO PERSONALIZADO';
    }
  }

  protected formatearMoneda(valor: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 2,
    }).format(valor);
  }

  protected urlFotografia(url: string): string {
    return new URL(url, API_URL).href;
  }

  protected reintentarEntregas(): void {
    void this.cargar(
      'entregas',
      this.entregasDelDia,
      () => firstValueFrom(this.api.entregasDelDia()),
    );
  }

  protected reintentarRecolecciones(): void {
    void this.cargar(
      'recolecciones',
      this.recoleccionesPendientes,
      () => firstValueFrom(this.api.recoleccionesPendientes()),
    );
  }

  protected reintentarMantenimiento(): void {
    void this.cargar(
      'mantenimiento',
      this.piezasFueraDeServicio,
      () => firstValueFrom(this.api.articulosFueraDeServicio()),
    );
  }

  protected reintentarPeriodo(): void {
    this.cargarDatosDelPeriodo();
  }

  private cargarDatosGenerales(): void {
    this.reintentarEntregas();
    this.reintentarRecolecciones();
    this.reintentarMantenimiento();
  }

  private cargarDatosDelPeriodo(): void {
    const inicio = this.fechaInicio();
    const fin = this.fechaFin();
    if (!inicio || !fin || inicio > fin) {
      const mensaje = inicio && fin
        ? 'La fecha de inicio debe ser anterior o igual a la fecha de fin.'
        : 'Selecciona ambas fechas para consultar el período.';
      this.invalidarSolicitud('ingresos', this.ingresosAcumulados, mensaje);
      this.invalidarSolicitud('rentados', this.articulosMasRentados, mensaje);
      return;
    }

    void this.cargar(
      'ingresos',
      this.ingresosAcumulados,
      () => firstValueFrom(this.api.ingresosAcumulados(inicio, fin)),
    );
    this.cargarArticulosMasRentados();
  }

  private cargarArticulosMasRentados(): void {
    const inicio = this.fechaInicio();
    const fin = this.fechaFin();
    if (!inicio || !fin || inicio > fin) return;

    void this.cargar(
      'rentados',
      this.articulosMasRentados,
      () =>
        firstValueFrom(
          this.api.articulosMasRentados(this.limiteTop(), inicio, fin),
        ),
    );
  }

  private async cargar<T>(
    clave: ClaveSolicitud,
    estado: WritableSignal<EstadoCarga<T>>,
    solicitud: () => Promise<T>,
  ): Promise<void> {
    const version = ++this.versiones[clave];
    estado.set({ estado: 'cargando' });

    try {
      const datos = await solicitud();
      if (version === this.versiones[clave]) {
        estado.set({ estado: 'listo', datos });
      }
    } catch (error: unknown) {
      if (version === this.versiones[clave]) {
        estado.set({ estado: 'error', mensaje: mensajeDeApi(error) });
      }
    }
  }

  private invalidarSolicitud<T>(
    clave: ClaveSolicitud,
    estado: WritableSignal<EstadoCarga<T>>,
    mensaje: string,
  ): void {
    this.versiones[clave]++;
    estado.set({ estado: 'error', mensaje });
  }
}
