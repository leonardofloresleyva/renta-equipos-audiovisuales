import { Component, inject, signal } from '@angular/core';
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
  type ReservaOperacion,
} from '../operaciones-api';

interface OperationRow {
  reservation: ReservaOperacion;
  clientName: string;
  bitacoraId?: number;
}

interface OperationItem {
  id: number;
  nombre: string;
  cantidad: number;
  piezasCompletas: number;
  piezasDaniadas: number;
  piezasFaltantes: number;
}

type InspectionField = 'piezasCompletas' | 'piezasDaniadas' | 'piezasFaltantes';

function fechaLocal(): string {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${hoy.getFullYear()}-${mes}-${dia}`;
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

  protected readonly fragment = toSignal(this.route.fragment, {
    initialValue: this.route.snapshot.fragment,
  });
  protected readonly occupationDate = signal(fechaLocal());
  protected readonly selectingOtherDate = signal(false);
  protected readonly deliveryReservations = signal<OperationRow[]>([]);
  protected readonly collectionReservations = signal<OperationRow[]>([]);
  protected readonly selectedOperation = signal<OperationRow | null>(null);
  protected readonly selectedItems = signal<OperationItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly detailsLoading = signal(false);
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly detailsError = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);

  constructor() {
    void this.loadOperations();
  }

  protected selectToday(): void {
    this.selectingOtherDate.set(false);
    this.occupationDate.set(fechaLocal());
    this.success.set(null);
    void this.loadOperations();
  }

  protected selectOtherDate(): void {
    this.selectingOtherDate.set(true);
  }

  protected changeOccupationDate(date: string): void {
    this.occupationDate.set(date);
    this.success.set(null);
    if (date) void this.loadOperations();
  }

  protected selectOperation(operation: OperationRow): void {
    this.selectedOperation.set(operation);
    this.selectedItems.set([]);
    this.detailsError.set(null);
    void this.loadReservationDetails(operation);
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

  protected async confirmDelivery(): Promise<void> {
    const operation = this.selectedOperation();
    if (!operation || this.submitting()) return;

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
    if (!operation?.bitacoraId || this.submitting() || !this.inspectionIsComplete()) return;

    const inspecciones = this.selectedItems().map((item) => ({
      articuloReservadoId: item.id,
      piezasCompletas: item.piezasCompletas,
      piezasDaniadas: item.piezasDaniadas,
      piezasFaltantes: item.piezasFaltantes,
    }));

    this.submitting.set(true);
    this.detailsError.set(null);
    try {
      await firstValueFrom(
        this.operacionesApi.registrarRecoleccion(operation.bitacoraId, inspecciones),
      );
      this.success.set(
        `La recolección de ${operation.reservation.folio} se registró correctamente.`,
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
            'fechaEntrega',
          ),
          collections: this.operacionesApi.listarReservas(
            this.occupationDate(),
            'entregada',
            'fechaRecoleccion',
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
        deliveries.map((reservation) => this.toOperationRow(reservation, clientsById)),
      );
      this.collectionReservations.set(
        collections.flatMap((reservation) => {
          const log = logsByReservationId.get(reservation.id);
          return log ? [this.toOperationRow(reservation, clientsById, log.id)] : [];
        }),
      );
    } catch (error: unknown) {
      if (requestId === this.loadRequestId) this.error.set(mensajeDeApi(error));
    } finally {
      if (requestId === this.loadRequestId) this.loading.set(false);
    }
  }

  private toOperationRow(
    reservation: ReservaOperacion,
    clientsById: Map<number, ClienteOperacion>,
    bitacoraId?: number,
  ): OperationRow {
    return {
      reservation,
      clientName:
        clientsById.get(reservation.clienteId)?.nombre ?? `Cliente #${reservation.clienteId}`,
      bitacoraId,
    };
  }

  private async loadReservationDetails(operation: OperationRow): Promise<void> {
    const requestId = ++this.detalleRequestId;
    this.detailsLoading.set(true);
    try {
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
            piezasCompletas: reservedItem.cantidad,
            piezasDaniadas: 0,
            piezasFaltantes: 0,
          };
        }),
      );

      if (requestId === this.detalleRequestId) this.selectedItems.set(items);
    } catch (error: unknown) {
      if (requestId === this.detalleRequestId) this.detailsError.set(mensajeDeApi(error));
    } finally {
      if (requestId === this.detalleRequestId) this.detailsLoading.set(false);
    }
  }
}
