export interface DireccionCliente {
  id: number;
  numero: string;
  calle: string;
  colonia: string;
}

export interface Cliente {
  id: number;
  correo: string;
  rol: 'cliente' | 'administrador';
  creadoEn: string;
  nombre: string;
  telefono: string;
  direccion: DireccionCliente;
}
