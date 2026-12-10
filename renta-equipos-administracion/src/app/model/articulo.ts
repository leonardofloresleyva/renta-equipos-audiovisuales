export interface Articulo {
    id: number;
    nombre: string;
    descripcion: string;
    precioPorDia: number;
    existencias: number;
    categoria: string;
    fotografiasUrl: string[];
    activo: boolean;
}