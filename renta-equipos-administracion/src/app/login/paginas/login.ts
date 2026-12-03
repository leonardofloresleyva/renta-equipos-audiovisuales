import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {

  protected readonly router = inject(Router);
  
  protected readonly form = inject(FormBuilder).nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  protected readonly vencio = signal(false); // inutilizado por el momento para incluirlo en el template
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected async enviar() {
    if (this.form.invalid){
      this.error.set('Escribe el correo y la contraseña');
      return;
    }
    this.enviando.set(true);
    this.error.set(null);

    try {
      this.router.navigate(['/resumen']);
    } catch (error) {
      console.log(error);
    } finally {
      this.enviando.set(false);
    }
  }

}
