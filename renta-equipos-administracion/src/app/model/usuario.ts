export interface Usuario {
    correo: string;
    nombre: string;
    rol: 'administrador' | 'cliente'
}