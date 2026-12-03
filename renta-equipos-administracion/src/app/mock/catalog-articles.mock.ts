export type ArticuloCatalogo = {
  identificador: string;
  nombre: string;
  descripcion: string;
  categoria: string;
  tipo: 'camera' | 'lens' | 'speaker' | 'projector' | 'microphone' | 'lighting' | 'monitor' | 'console' | 'tripod';
  precio: string;
  existencias: number;
};

export const articulosMock: ArticuloCatalogo[] = [
  { identificador: 'CAM-001', nombre: 'Sony Alpha A7 IV', descripcion: 'Cámara mirrorless full-frame', categoria: 'Cámaras', tipo: 'camera', precio: '$1,200', existencias: 14 },
  { identificador: 'LEN-014', nombre: 'Lente Sony 24-70 mm', descripcion: 'Objetivo zoom estándar', categoria: 'Lentes', tipo: 'lens', precio: '$850', existencias: 9 },
  { identificador: 'AUD-008', nombre: 'Bafle JBL EON 715', descripcion: 'Bocina amplificada de 15 pulgadas', categoria: 'Audio', tipo: 'speaker', precio: '$700', existencias: 12 },
  { identificador: 'VID-003', nombre: 'Proyector Epson PowerLite', descripcion: 'Proyección Full HD de alto brillo', categoria: 'Video', tipo: 'projector', precio: '$950', existencias: 4 },
  { identificador: 'AUD-019', nombre: 'Micrófono Sennheiser EW', descripcion: 'Sistema inalámbrico de mano', categoria: 'Audio', tipo: 'microphone', precio: '$450', existencias: 16 },
  { identificador: 'ILU-011', nombre: 'Aputure Amaran 200x', descripcion: 'Luz LED bicolor para estudio', categoria: 'Iluminación', tipo: 'lighting', precio: '$620', existencias: 7 },
  { identificador: 'VID-017', nombre: 'Monitor Atomos Shinobi', descripcion: 'Monitor de campo de 5 pulgadas', categoria: 'Video', tipo: 'monitor', precio: '$500', existencias: 6 },
  { identificador: 'AUD-025', nombre: 'Consola Behringer X32', descripcion: 'Mezcladora digital de 32 canales', categoria: 'Audio', tipo: 'console', precio: '$1,800', existencias: 2 },
  { identificador: 'ACC-032', nombre: 'Trípode Manfrotto 190', descripcion: 'Soporte de aluminio para cámara', categoria: 'Accesorios', tipo: 'tripod', precio: '$280', existencias: 11 },
];
