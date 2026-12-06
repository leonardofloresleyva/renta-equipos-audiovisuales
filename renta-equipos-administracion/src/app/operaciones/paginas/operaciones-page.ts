import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, forkJoin } from 'rxjs';
import { mensajeDeApi } from '../../services/errores';
import {
  OperacionesApi,
  type ArticuloReservadoOperacion,
  type BitacoraOperacion,
  type ClienteOperacion,
  type DisponibilidadArticuloOperacion,
  type ReservaOperacion,
} from '../operaciones-api';

interface OperationRow {
  reservation: ReservaOperacion;
  clientName: string;
  bitacoraId?: number;
  fechaEntregada?: string;
  montoTotalGarantia?: number;
}

interface OperationItem {
  id: number;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  piezasCompletas: number;
  piezasDaniadas: number;
  piezasFaltantes: number;
}

interface CalendarDay {
  date: string;
  dayNumber: number;
  inMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  deliveries: number;
  collections: number;
}

type InspectionField = 'piezasCompletas' | 'piezasDaniadas' | 'piezasFaltantes';

function fechaLocal(): string {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

function soloFecha(value: string): string {
  return value.slice(0, 10);
}

function fechaLocalDeDate(date: Date): string {
  const mes = String(date.getMonth() + 1).padStart(2, '0');
  const dia = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${mes}-${dia}`;
}

function redondearMoneda(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function diasEntre(inicio: string, fin: string): number {
  const [inicioAnio, inicioMes, inicioDia] = soloFecha(inicio).split('-').map(Number);
  const [finAnio, finMes, finDia] = soloFecha(fin).split('-').map(Number);
  const inicioUtc = Date.UTC(inicioAnio, inicioMes - 1, inicioDia);
  const finUtc = Date.UTC(finAnio, finMes - 1, finDia);
  return Math.floor((finUtc - inicioUtc) / 86_400_000);
}

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-operaciones-page',
  standalone: true,
  templateUrl: './operaciones-page.html',
})
export class OperacionesPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly operacionesApi = inject(OperacionesApi);
  private detalleRequestId = 0;
  private loadRequestId = 0;
  private calendarRequestId = 0;
  private availabilityRequestId = 0;

  protected readonly fragment = toSignal(this.route.fragment, {
    initialValue: this.route.snapshot.fragment,
  });
  protected readonly occupationDate = signal(fechaLocal());
  protected readonly calendarMonth = signal(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1, 12),
  );
  protected readonly weekdayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  protected readonly calendarDays = computed(() => {
    const month = this.calendarMonth();
    const firstOfMonth = new Date(month.getFullYear(), month.getMonth(), 1, 12);
    const gridStart = new Date(
      firstOfMonth.getFullYear(),
      firstOfMonth.getMonth(),
      1 - firstOfMonth.getDay(),
      12,
    );
    const today = fechaLocal();
    const reservations = this.calendarReservations();
    return Array.from({ length: 42 }, (_, index): CalendarDay => {
      const date = new Date(
        gridStart.getFullYear(),
        gridStart.getMonth(),
        gridStart.getDate() + index,
        12,
      );
      const dateString = fechaLocalDeDate(date);
      return {
        date: dateString,
        dayNumber: date.getDate(),
        inMonth: date.getMonth() === month.getMonth(),
        isToday: dateString === today,
        isSelected: dateString === this.occupationDate(),
        deliveries: reservations.filter(
          (reservation) =>
            reservation.estado === 'apartada' &&
            soloFecha(reservation.fechaEntrega) === dateString,
        ).length,
        collections: reservations.filter(
          (reservation) =>
            reservation.estado === 'entregada' &&
            soloFecha(reservation.fechaRecoleccion) === dateString,
        ).length,
      };
    });
  });
  protected readonly monthLabel = computed(() =>
    new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric' }).format(
      this.calendarMonth(),
    ),
  );
  protected readonly calendarReservations = signal<ReservaOperacion[]>([]);
  protected readonly calendarLoading = signal(false);
  protected readonly calendarError = signal<string | null>(null);
  protected readonly availableArticles = signal<DisponibilidadArticuloOperacion[]>([]);
  protected readonly availabilityLoading = signal(false);
  protected readonly availabilityError = signal<string | null>(null);
  protected readonly selectingOtherDate = signal(false);
  protected readonly deliveryReservations = signal<OperationRow[]>([]);
  protected readonly collectionReservations = signal<OperationRow[]>([]);
  protected readonly selectedOperation = signal<OperationRow | null>(null);
  protected readonly selectedItems = signal<OperationItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly detailsLoading = signal(false);
  protected readonly bitacoraLookup = signal<
    'idle' | 'loading' | 'found' | 'not-found' | 'failed'
  >('idle');
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly detailsError = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);

  constructor() {
    void this.loadOperations();
    void this.loadCalendarReservations();
    void this.loadAvailability(this.occupationDate());
  }

  protected selectToday(): void {
    this.selectingOtherDate.set(false);
    this.occupationDate.set(fechaLocal());
    this.calendarMonth.set(
      new Date(new Date().getFullYear(), new Date().getMonth(), 1, 12),
    );
    this.success.set(null);
    void this.loadOperations();
    void this.loadCalendarReservations();
    void this.loadAvailability(this.occupationDate());
  }

  protected selectOtherDate(): void {
    this.selectingOtherDate.set(true);
  }

  protected changeOccupationDate(date: string): void {
    if (!date) return;
    const previousMonth = this.calendarMonth();
    const [year, month] = date.split('-').map(Number);
    this.occupationDate.set(date);
    this.calendarMonth.set(new Date(year, month - 1, 1, 12));
    this.success.set(null);
    void this.loadOperations();
    void this.loadAvailability(date);
    if (
      previousMonth.getFullYear() !== year ||
      previousMonth.getMonth() !== month - 1
    ) {
      void this.loadCalendarReservations();
    }
  }

  protected navigateCalendarMonth(monthOffset: number): void {
    const currentMonth = this.calendarMonth();
    const nextMonth = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth() + monthOffset,
      1,
      12,
    );
    const date = fechaLocalDeDate(nextMonth);
    this.calendarMonth.set(nextMonth);
    this.selectingOtherDate.set(true);
    this.occupationDate.set(date);
    this.success.set(null);
    void this.loadOperations();
    void this.loadCalendarReservations();
    void this.loadAvailability(date);
  }

  protected selectCalendarDate(date: string): void {
    const previousMonth = this.calendarMonth();
    const [year, month] = date.split('-').map(Number);
    this.calendarMonth.set(new Date(year, month - 1, 1, 12));
    this.selectingOtherDate.set(true);
    this.occupationDate.set(date);
    this.success.set(null);
    void this.loadOperations();
    void this.loadAvailability(date);
    if (
      previousMonth.getFullYear() !== year ||
      previousMonth.getMonth() !== month - 1
    ) {
      void this.loadCalendarReservations();
    }
  }

  protected selectOperation(
    operation: OperationRow,
    tipoOperacion: 'entrega' | 'recoleccion',
  ): void {
    this.selectedOperation.set(operation);
    this.selectedItems.set([]);
    this.detailsError.set(null);
    void this.loadReservationDetails(operation, tipoOperacion);
  }

  protected updateInspection(id: number, field: InspectionField, value: number): void {
    const safeValue = Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
    this.selectedItems.update((items) =>
      items.map((item) => (item.id === id ? { ...item, [field]: safeValue } : item)),
    );
  }

  protected inspectionIsComplete(): boolean {
    const items = this.selectedItems();
    return (
      items.length > 0 &&
      items.every(
        (item) =>
          item.piezasCompletas + item.piezasDaniadas + item.piezasFaltantes === item.cantidad,
      )
    );
  }

  protected deliveryStatus(operation: OperationRow): string {
    const today = fechaLocal();
    const currentDate = this.formatDate(today);
    const deliveryDate = soloFecha(operation.reservation.fechaEntrega);
    const collectionDate = soloFecha(operation.reservation.fechaRecoleccion);

    if (today < deliveryDate) {
      return `Fecha actual: ${currentDate}. Aún no se puede entregar; está programada para el ${this.formatDate(deliveryDate)}.`;
    }
    if (today >= collectionDate) {
      return `Fecha actual: ${currentDate}. Ya no se puede entregar: el período terminó el ${this.formatDate(collectionDate)}.`;
    }
    if (today === deliveryDate) return `Fecha actual: ${currentDate}. La entrega se realizará a tiempo.`;
    return `Fecha actual: ${currentDate}. La entrega se realizará tarde; la recolección está programada para el ${this.formatDate(collectionDate)}.`;
  }

  protected canDeliver(operation: OperationRow): boolean {
    const today = fechaLocal();
    return (
      today >= soloFecha(operation.reservation.fechaEntrega) &&
      today < soloFecha(operation.reservation.fechaRecoleccion)
    );
  }

  protected collectionStatus(operation: OperationRow): string {
    if (this.bitacoraLookup() === 'loading') {
      return 'Consultando la bitácora para confirmar que la reserva fue entregada.';
    }
    if (this.bitacoraLookup() === 'not-found') {
      return 'No se encontró la bitácora asociada. La entrega aún no está registrada y no se puede recolectar.';
    }
    if (this.bitacoraLookup() === 'failed') {
      return 'No se pudo consultar la bitácora. No es posible confirmar la recolección.';
    }
    if (!operation.bitacoraId) return 'No hay una bitácora disponible para esta reserva.';
    if (!operation.fechaEntregada) {
      return 'La bitácora no contiene la fecha en que se realizó la entrega.';
    }

    const today = fechaLocal();
    const currentDate = this.formatDate(today);
    const collectionDate = soloFecha(operation.reservation.fechaRecoleccion);

    if (today === collectionDate) return `Fecha actual: ${currentDate}. La recolección se realizará a tiempo.`;
    if (today > collectionDate) {
      const lateDays = diasEntre(collectionDate, today);
      return `Fecha actual: ${currentDate}. La recolección se realizará tarde: ${lateDays} ${lateDays === 1 ? 'día' : 'días'} de retraso.`;
    }
    const earlyDays = diasEntre(today, collectionDate);
    return `Fecha actual: ${currentDate}. La recolección se realizará antes de tiempo: ${earlyDays} ${earlyDays === 1 ? 'día' : 'días'} de adelanto.`;
  }

  protected deliveryIsLate(operation: OperationRow): boolean {
    return (
      this.canDeliver(operation) &&
      fechaLocal() > soloFecha(operation.reservation.fechaEntrega)
    );
  }

  protected collectionIsLate(operation: OperationRow): boolean {
    return (
      this.canCollect(operation) &&
      fechaLocal() > soloFecha(operation.reservation.fechaRecoleccion)
    );
  }

  protected collectionIsEarly(operation: OperationRow): boolean {
    return (
      this.canCollect(operation) &&
      fechaLocal() < soloFecha(operation.reservation.fechaRecoleccion)
    );
  }

  protected canCollect(operation: OperationRow): boolean {
    return !!operation.bitacoraId;
  }

  protected itemDeduction(item: OperationItem): number {
    let remaining = this.selectedOperation()?.montoTotalGarantia ?? 0;
    for (const current of this.selectedItems()) {
      const requested = redondearMoneda(
        current.precioUnitario * (current.piezasDaniadas + current.piezasFaltantes),
      );
      const deduction = Math.min(remaining, requested);
      if (current.id === item.id) return deduction;
      remaining = redondearMoneda(remaining - deduction);
    }
    return 0;
  }

  protected totalDeduction(): number {
    return redondearMoneda(
      this.selectedItems().reduce((total, item) => total + this.itemDeduction(item), 0),
    );
  }

  protected depositRefund(): number {
    return Math.max(
      0,
      redondearMoneda(
        (this.selectedOperation()?.montoTotalGarantia ?? 0) - this.totalDeduction(),
      ),
    );
  }

  protected async confirmDelivery(): Promise<void> {
    const operation = this.selectedOperation();
    if (!operation || this.submitting() || !this.canDeliver(operation)) return;

    this.submitting.set(true);
    this.detailsError.set(null);
    try {
      await firstValueFrom(this.operacionesApi.registrarEntrega(operation.reservation.id));
      this.success.set(`La entrega de ${operation.reservation.folio} se registró correctamente.`);
      this.closeDialog();
      await this.loadOperations();
    } catch (error: unknown) {
      this.detailsError.set(mensajeDeApi(error));
    } finally {
      this.submitting.set(false);
    }
  }

  protected async confirmCollection(): Promise<void> {
    const operation = this.selectedOperation();
    if (
      !operation?.bitacoraId ||
      this.submitting() ||
      !this.canCollect(operation) ||
      !this.inspectionIsComplete()
    ) return;

    const inspecciones = this.selectedItems().map((item) => ({
      articuloReservadoId: item.id,
      piezasCompletas: item.piezasCompletas,
      piezasDaniadas: item.piezasDaniadas,
      piezasFaltantes: item.piezasFaltantes,
    }));

    this.submitting.set(true);
    this.detailsError.set(null);
    try {
      const result = await firstValueFrom(
        this.operacionesApi.registrarRecoleccion(operation.bitacoraId, inspecciones),
      );
      this.success.set(
        `La recolección de ${operation.reservation.folio} se registró. Depósito: ${this.formatCurrency(operation.montoTotalGarantia ?? 0)}; descuento: ${this.formatCurrency(result.montoDescontadoGarantia)}; devolución: ${this.formatCurrency(result.montoDevueltoGarantia)}.`,
      );
      this.closeDialog();
      await this.loadOperations();
    } catch (error: unknown) {
      this.detailsError.set(mensajeDeApi(error));
    } finally {
      this.submitting.set(false);
    }
  }

  protected closeDialog(): void {
    this.selectedOperation.set(null);
    this.selectedItems.set([]);
    void this.router.navigate(['/operaciones'], { fragment: 'operaciones' });
  }

  protected formatDate(value: string): string {
    const dateOnly = value.slice(0, 10);
    const date = new Date(`${dateOnly}T12:00:00`);
    return new Intl.DateTimeFormat('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  }

  protected formatDateTime(value: string): string {
    return new Intl.DateTimeFormat('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value));
  }

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 2,
    }).format(value);
  }

  private async loadOperations(): Promise<void> {
    const requestId = ++this.loadRequestId;
    this.loading.set(true);
    this.error.set(null);

    try {
      const { deliveries, collections, clients, logs } = await firstValueFrom(
        forkJoin({
          deliveries: this.operacionesApi.listarReservas(
            this.occupationDate(),
            'apartada',
            'entrega',
          ),
          collections: this.operacionesApi.listarReservas(
            this.occupationDate(),
            'entregada',
            'recoleccion',
          ),
          clients: this.operacionesApi.listarClientes(),
          logs: this.operacionesApi.listarBitacoras(),
        }),
      );
      if (requestId !== this.loadRequestId) return;

      const clientsById = new Map<number, ClienteOperacion>(
        clients.map((client) => [client.id, client]),
      );
      const logsByReservationId = new Map<number, BitacoraOperacion>(
        logs.filter((log) => !log.fechaHoraRecolectada).map((log) => [log.reservaId, log]),
      );
      this.deliveryReservations.set(
        deliveries
          .filter((reservation) => !logsByReservationId.has(reservation.id))
          .map((reservation) => this.toOperationRow(reservation, clientsById)),
      );
      this.collectionReservations.set(
        collections.map((reservation) => this.toOperationRow(reservation, clientsById)),
      );
    } catch (error: unknown) {
      if (requestId === this.loadRequestId) this.error.set(mensajeDeApi(error));
    } finally {
      if (requestId === this.loadRequestId) this.loading.set(false);
    }
  }

  private async loadCalendarReservations(): Promise<void> {
    const requestId = ++this.calendarRequestId;
    const month = this.calendarMonth();
    const start = fechaLocalDeDate(new Date(month.getFullYear(), month.getMonth(), 1, 12));
    const end = fechaLocalDeDate(new Date(month.getFullYear(), month.getMonth() + 1, 0, 12));
    this.calendarLoading.set(true);
    this.calendarError.set(null);
    try {
      const reservations = await firstValueFrom(
        this.operacionesApi.listarReservasPeriodo(start, end),
      );
      if (requestId === this.calendarRequestId) this.calendarReservations.set(reservations);
    } catch (error: unknown) {
      if (requestId === this.calendarRequestId) this.calendarError.set(mensajeDeApi(error));
    } finally {
      if (requestId === this.calendarRequestId) this.calendarLoading.set(false);
    }
  }

  private async loadAvailability(date: string): Promise<void> {
    const requestId = ++this.availabilityRequestId;
    this.availabilityLoading.set(true);
    this.availabilityError.set(null);
    try {
      const articles = await firstValueFrom(this.operacionesApi.listarArticulos());
      const available = await Promise.all(
        articles.map(async (article) => ({
          id: article.id,
          nombre: article.nombre,
          existencias: article.existencias,
          disponibles: await firstValueFrom(
            this.operacionesApi.obtenerDisponibilidadArticulo(article.id, date),
          ),
        })),
      );
      if (requestId === this.availabilityRequestId) this.availableArticles.set(available);
    } catch (error: unknown) {
      if (requestId === this.availabilityRequestId) {
        this.availabilityError.set(mensajeDeApi(error));
      }
    } finally {
      if (requestId === this.availabilityRequestId) this.availabilityLoading.set(false);
    }
  }

  private toOperationRow(
    reservation: ReservaOperacion,
    clientsById: Map<number, ClienteOperacion>,
    bitacoraId?: number,
    fechaEntregada?: string,
  ): OperationRow {
    return {
      reservation,
      clientName:
        clientsById.get(reservation.clienteId)?.nombre ?? `Cliente #${reservation.clienteId}`,
      bitacoraId,
      fechaEntregada,
    };
  }

  private async loadReservationDetails(
    operation: OperationRow,
    tipoOperacion: 'entrega' | 'recoleccion',
  ): Promise<void> {
    const requestId = ++this.detalleRequestId;
    this.detailsLoading.set(true);
    this.bitacoraLookup.set(tipoOperacion === 'recoleccion' ? 'loading' : 'idle');
    try {
      if (tipoOperacion === 'recoleccion') {
        const bitacora = await firstValueFrom(
          this.operacionesApi.buscarBitacoraPorReserva(operation.reservation.id),
        );
        if (requestId !== this.detalleRequestId) return;
        this.bitacoraLookup.set('found');
        this.selectedOperation.set({
          ...operation,
          bitacoraId: bitacora.id,
          fechaEntregada: bitacora.fechaHoraEntregada,
          montoTotalGarantia: bitacora.montoTotalGarantía,
        });
      }

      const reservedItems = await firstValueFrom(
        this.operacionesApi.listarArticulosReservados(operation.reservation.id),
      );
      const items = await Promise.all(
        reservedItems.map(async (reservedItem: ArticuloReservadoOperacion) => {
          const article = await firstValueFrom(
            this.operacionesApi.obtenerArticulo(reservedItem.articuloId),
          );
          return {
            id: reservedItem.id,
            nombre: article.nombre,
            cantidad: reservedItem.cantidad,
            precioUnitario: reservedItem.precioUnitario,
            piezasCompletas: reservedItem.cantidad,
            piezasDaniadas: 0,
            piezasFaltantes: 0,
          };
        }),
      );

      if (requestId === this.detalleRequestId) this.selectedItems.set(items);
    } catch (error: unknown) {
      if (requestId === this.detalleRequestId) {
        if (tipoOperacion === 'recoleccion') {
          this.bitacoraLookup.set(
            error instanceof HttpErrorResponse && error.status === 404 ? 'not-found' : 'failed',
          );
        }
        this.detailsError.set(mensajeDeApi(error));
      }
    } finally {
      if (requestId === this.detalleRequestId) this.detailsLoading.set(false);
    }
  }
}
