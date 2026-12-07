import { computed, inject, Service, signal } from "@angular/core";
import { Preferences } from "@capacitor/preferences";
import { Usuario } from "../model/usuario";
import { HttpClient } from "@angular/common/http";
import { firstValueFrom } from "rxjs";
import { Sobre } from "../model/sobre";
import { API_URL } from "../config";

const LLAVE = 'renta-equipos-movil.sesion';

interface DatosSesion {
  token: string;
  usuario: Usuario;
  expiraEn: number;
}

/** Lo que regresa POST /auth/login, dentro del sobre. */
interface RespuestaLogin {
  access_token: string;
  expires_in: number;
  usuario: Usuario;
}

@Service()
export class Sesion {
    private readonly http = inject(HttpClient);
    private readonly datos = signal<DatosSesion | null>(null);
    private restauracion: Promise<void> | null = null;

    readonly token = computed(() => this.datos()?.token ?? null);
    readonly usuario = computed(() => this.datos()?.usuario ?? null);
    readonly esAdmin = computed(() => this.usuario()?.rol === 'administrador');

    async restaurar(): Promise<void> {
        if (!this.restauracion) {
            this.restauracion = this.leerGuardada();
        }

        try {
            await this.restauracion;
        } catch (error) {
            this.restauracion = null;
            throw error;
        }
    }

    async entrar(correo: string, password: string): Promise<void> {
        await this.restaurar();

        const respuesta = await firstValueFrom(
            this.http.post<Sobre<RespuestaLogin>>(`${API_URL}/auth/login`, { correo, password})
        );

        const { access_token, usuario } = respuesta.data;

        if (usuario.rol !== 'administrador') {
            throw new Error('Esta cuenta no es de administrador.');
        }

        const datos: DatosSesion = {
            token: access_token,
            usuario,
            expiraEn: Date.now() + respuesta.data.expires_in * 1000,
        };
        await Preferences.set({ key: LLAVE, value: JSON.stringify(datos) });
        this.datos.set(datos);
    }

    async salir(): Promise<void> {
        this.datos.set(null);
        await Preferences.remove({ key: LLAVE });
    }

    private async leerGuardada(): Promise<void> {
        const { value } = await Preferences.get({ key: LLAVE });
        if (!value) return;

        let datos: unknown;
        try {
            datos = JSON.parse(value);
        } catch (error) {
            if (!(error instanceof SyntaxError)) throw error;
            await Preferences.remove({ key: LLAVE });
            return;
        }

        if (!esDatosSesion(datos) || datos.expiraEn <= Date.now()) {
            await Preferences.remove({ key: LLAVE });
            return;
        }

        this.datos.set(datos);
    }
}

function esDatosSesion(datos: unknown): datos is DatosSesion {
    if (!datos || typeof datos !== 'object') return false;

    const sesion = datos as Record<string, unknown>;
    if (
        typeof sesion['token'] !== 'string' ||
        sesion['token'].length === 0 ||
        typeof sesion['expiraEn'] !== 'number' ||
        !Number.isFinite(sesion['expiraEn']) ||
        !sesion['usuario'] ||
        typeof sesion['usuario'] !== 'object'
    ) {
        return false;
    }

    const usuario = sesion['usuario'] as Record<string, unknown>;
    return (
        typeof usuario['correo'] === 'string' &&
        typeof usuario['nombre'] === 'string' &&
        (usuario['rol'] === 'administrador' || usuario['rol'] === 'cliente')
    );
}