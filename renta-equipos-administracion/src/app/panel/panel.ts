import { Component, inject } from "@angular/core";
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from "@angular/router";
import { Sesion } from "../sesion/sesion";

@Component({
    selector: "app-panel",
    imports: [RouterOutlet, RouterLink, RouterLinkActive],
    templateUrl: "./panel.html",
    styleUrl: "./panel.css"
})
export class Panel {
    protected readonly sesion = inject(Sesion);
    protected readonly router = inject(Router);

    protected salir(): void {
        this.sesion.salir();
        this.router.navigate(['/login']);
    }
}