import { computed, inject, Service, signal } from "@angular/core";
import { Usuario } from "../model/usuario";
import { HttpClient } from "@angular/common/http";
import { firstValueFrom } from "rxjs";
import { Sobre } from "../model/sobre";
import { API_URL } from "../config";

const LLAVE = 'renta-equipos-admin.sesion';

interface DatosSesion {
  token: string;
  usuario: Usuario;
}

/** Lo que regresa POST /auth/login, dentro del sobre. */
interface RespuestaLogin {
  access_token: string;
  usuario: Usuario;
}

@Service()
export class Sesion {
    private readonly http = inject(HttpClient);
    private readonly datos = signal<DatosSesion | null>(leerGuardada());

    readonly token = computed(() => this.datos()?.token ?? null);
    readonly usuario = computed(() => this.datos()?.usuario ?? null);
    readonly esAdmin = computed(() => this.usuario()?.rol === 'administrador');

    async entrar(correo: string, password: string): Promise<void> {
        const respuesta = await firstValueFrom(
            this.http.post<Sobre<RespuestaLogin>>(`${API_URL}/auth/login`, { correo, password})
        );

        const { access_token, usuario } = respuesta.data;

        if (usuario.rol !== 'administrador') {
            throw new Error('Esta cuenta no es de administrador.');
        }

        const datos = { token: access_token, usuario };
        localStorage.setItem(LLAVE, JSON.stringify(datos));
        this.datos.set(datos);
    }

    salir(): void {
        localStorage.removeItem(LLAVE);
        this.datos.set(null);
    }
}

function leerGuardada(): DatosSesion | null {
  try {
    const crudo = localStorage.getItem(LLAVE);
    return crudo ? (JSON.parse(crudo) as DatosSesion) : null;
  } catch {
    return null;
  }
}