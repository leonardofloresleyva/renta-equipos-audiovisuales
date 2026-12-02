import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-reservas-page',
  standalone: true,
  templateUrl: './reservas-page.html',
})
export class ReservasPage {
  private readonly route = inject(ActivatedRoute);
  protected readonly fragment = toSignal(this.route.fragment, {
    initialValue: this.route.snapshot.fragment,
  });
}
