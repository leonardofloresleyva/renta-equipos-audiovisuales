import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Sesion } from '../../sesion/sesion';
import { HttpErrorResponse } from '@angular/common/http';
import { mensajeDeApi } from '../../services/errores';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  protected readonly sesion = inject(Sesion);
  protected readonly router = inject(Router);
  
  protected readonly form = inject(FormBuilder).nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  protected readonly vencio = inject(ActivatedRoute).snapshot.queryParamMap.get("motivo") === "expired";
  
  protected readonly enviando = signal(false);
  protected readonly problema = signal<string | null>(null);

  protected async enviar() {
    if (this.form.invalid){
      this.problema.set('Escribe el correo y la contraseña');
      return;
    }
    this.enviando.set(true);
    this.problema.set(null);

    try {
      const {correo, password} = this.form.getRawValue();
      await this.sesion.entrar(correo, password);
      this.router.navigate(['/resumen']);
    } catch (error) {
      this.problema.set(
        error instanceof HttpErrorResponse ? mensajeDeApi(error) : (error as Error).message,
      );
    } finally {
      this.enviando.set(false);
    }
  }

}
