export const CATEGORIAS = [
    'Cámaras',
    'Lentes',
    'Audio',
    'Video',
    'Iluminación',
    'Accesorios',
    'Proyectores',
    'Pantallas',
    'Escenarios',
  ] as const;

export type Categoria = (typeof CATEGORIAS)[number];