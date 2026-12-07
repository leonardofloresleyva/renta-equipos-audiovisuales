import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonNote,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { Sesion } from '../auth/sesion';
import { mensajeDeApi } from '../services/errores';

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    IonButton,
    IonContent,
    IonHeader,
    IonInput,
    IonItem,
    IonNote,
    IonTitle,
    IonToolbar,
  ],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly sesion = inject(Sesion);
  private readonly router = inject(Router);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected readonly vencio = inject(ActivatedRoute).snapshot.queryParamMap.get("motivo") === "expired";

  protected readonly enviando = signal(false);
  protected readonly problema = signal<string | null>(null);

  protected async enviar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.problema.set('Escribe un correo válido y tu contraseña.');
      return;
    }

    this.enviando.set(true);
    this.problema.set(null);

    try {
      const { correo, password } = this.form.getRawValue();
      await this.sesion.entrar(correo, password);
      await this.router.navigateByUrl('/catalogo');
    } catch (error: unknown) {
      this.problema.set(
        error instanceof HttpErrorResponse
          ? mensajeDeApi(error)
          : error instanceof Error
            ? error.message
            : mensajeDeApi(error),
      );
    } finally {
      this.enviando.set(false);
    }
  }
}