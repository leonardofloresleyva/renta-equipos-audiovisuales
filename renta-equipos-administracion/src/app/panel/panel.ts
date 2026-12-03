import { Component } from "@angular/core";
import { RouterOutlet, RouterLink, RouterLinkActive } from "@angular/router";

@Component({
    selector: "app-panel",
    imports: [RouterOutlet, RouterLink, RouterLinkActive],
    templateUrl: "./panel.html"
})
export class Panel {

}