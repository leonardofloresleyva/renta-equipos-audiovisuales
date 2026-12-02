export type CatalogArticle = {
  id: string;
  name: string;
  description: string;
  category: string;
  kind: 'camera' | 'lens' | 'speaker' | 'projector' | 'microphone' | 'lighting' | 'monitor' | 'console' | 'tripod';
  price: string;
  stock: number;
  imageIndex: number;
};

export const catalogArticlesMock: CatalogArticle[] = [
  { id: 'CAM-001', name: 'Sony Alpha A7 IV', description: 'Cámara mirrorless full-frame', category: 'Cámaras', kind: 'camera', price: '$1,200', stock: 14, imageIndex: 0 },
  { id: 'LEN-014', name: 'Lente Sony 24-70 mm', description: 'Objetivo zoom estándar', category: 'Lentes', kind: 'lens', price: '$850', stock: 9, imageIndex: 0 },
  { id: 'AUD-008', name: 'Bafle JBL EON 715', description: 'Bocina amplificada de 15 pulgadas', category: 'Audio', kind: 'speaker', price: '$700', stock: 12, imageIndex: 0 },
  { id: 'VID-003', name: 'Proyector Epson PowerLite', description: 'Proyección Full HD de alto brillo', category: 'Video', kind: 'projector', price: '$950', stock: 4, imageIndex: 0 },
  { id: 'AUD-019', name: 'Micrófono Sennheiser EW', description: 'Sistema inalámbrico de mano', category: 'Audio', kind: 'microphone', price: '$450', stock: 16, imageIndex: 0 },
  { id: 'ILU-011', name: 'Aputure Amaran 200x', description: 'Luz LED bicolor para estudio', category: 'Iluminación', kind: 'lighting', price: '$620', stock: 7, imageIndex: 0 },
  { id: 'VID-017', name: 'Monitor Atomos Shinobi', description: 'Monitor de campo de 5 pulgadas', category: 'Video', kind: 'monitor', price: '$500', stock: 6, imageIndex: 0 },
  { id: 'AUD-025', name: 'Consola Behringer X32', description: 'Mezcladora digital de 32 canales', category: 'Audio', kind: 'console', price: '$1,800', stock: 2, imageIndex: 0 },
  { id: 'ACC-032', name: 'Trípode Manfrotto 190', description: 'Soporte de aluminio para cámara', category: 'Accesorios', kind: 'tripod', price: '$280', stock: 11, imageIndex: 0 },
];
