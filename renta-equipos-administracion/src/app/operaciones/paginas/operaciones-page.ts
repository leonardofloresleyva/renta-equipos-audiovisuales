import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  collectionReservationsMock,
  deliveryReservationsMock,
  type OperationRow,
} from '../../mock/operation-reservations.mock';

@Component({
  imports: [RouterLink],
  selector: 'app-operaciones-page',
  standalone: true,
  templateUrl: './operaciones-page.html',
})
export class OperacionesPage {
  private readonly route = inject(ActivatedRoute);
  protected readonly fragment = toSignal(this.route.fragment, {
    initialValue: this.route.snapshot.fragment,
  });
  protected readonly deliveryReservations = deliveryReservationsMock;
  protected readonly collectionReservations = collectionReservationsMock;
  protected readonly selectedOperation = signal<OperationRow | null>(deliveryReservationsMock[0] ?? null);

  protected selectOperation(operation: OperationRow): void {
    this.selectedOperation.set(operation);
  }
}
