export type OperationRow = {
  folio: string;
  creation: string;
  client: string;
  pieces: number;
  total: string;
};

export const deliveryReservationsMock: OperationRow[] = [
  { folio: 'RV-1048', creation: '02 dic 2025 · 10:42', client: 'Laura Méndez', pieces: 6, total: '$8,450' },
  { folio: 'RV-1051', creation: '02 dic 2025 · 12:15', client: 'Ana Torres', pieces: 6, total: '$8,450' },
  { folio: 'RV-1053', creation: '03 dic 2025 · 09:20', client: 'Omar Salas', pieces: 6, total: '$8,450' },
  { folio: 'RV-1054', creation: '03 dic 2025 · 11:10', client: 'Valeria Cruz', pieces: 6, total: '$8,450' },
  { folio: 'RV-1056', creation: '04 dic 2025 · 10:35', client: 'Pablo García', pieces: 6, total: '$8,450' },
  { folio: 'RV-1058', creation: '04 dic 2025 · 13:06', client: 'Andrés López', pieces: 6, total: '$8,450' },
  { folio: 'RV-1060', creation: '05 dic 2025 · 08:55', client: 'Sofía Vargas', pieces: 6, total: '$8,450' },
  { folio: 'RV-1061', creation: '05 dic 2025 · 09:40', client: 'Marco Ruiz', pieces: 6, total: '$8,450' },
  { folio: 'RV-1062', creation: '06 dic 2025 · 12:30', client: 'Carla Ríos', pieces: 6, total: '$8,450' },
  { folio: 'RV-1063', creation: '06 dic 2025 · 14:15', client: 'Diego Hernández', pieces: 6, total: '$8,450' },
  { folio: 'RV-1064', creation: '07 dic 2025 · 08:20', client: 'Fernanda León', pieces: 6, total: '$8,450' },
  { folio: 'RV-1065', creation: '07 dic 2025 · 11:45', client: 'Elena Reyes', pieces: 6, total: '$8,450' },
];

export const collectionReservationsMock: OperationRow[] = [
  { folio: 'RV-1038', creation: '01 dic 2025 · 08:12', client: 'Daniela Soto', pieces: 6, total: '$8,450' },
  { folio: 'RV-1039', creation: '01 dic 2025 · 09:35', client: 'Ricardo Luna', pieces: 6, total: '$8,450' },
  { folio: 'RV-1040', creation: '01 dic 2025 · 11:48', client: 'Mariana Gil', pieces: 6, total: '$8,450' },
  { folio: 'RV-1041', creation: '02 dic 2025 · 08:20', client: 'Andrés López', pieces: 6, total: '$8,450' },
  { folio: 'RV-1042', creation: '02 dic 2025 · 10:05', client: 'Valeria Cruz', pieces: 6, total: '$8,450' },
  { folio: 'RV-1043', creation: '02 dic 2025 · 12:25', client: 'Pablo García', pieces: 6, total: '$8,450' },
  { folio: 'RV-1044', creation: '03 dic 2025 · 09:16', client: 'Carla Ríos', pieces: 6, total: '$8,450' },
  { folio: 'RV-1045', creation: '03 dic 2025 · 10:40', client: 'Diego Hernández', pieces: 6, total: '$8,450' },
  { folio: 'RV-1046', creation: '03 dic 2025 · 13:52', client: 'Sofía Vargas', pieces: 6, total: '$8,450' },
  { folio: 'RV-1047', creation: '04 dic 2025 · 08:33', client: 'Marco Ruiz', pieces: 6, total: '$8,450' },
  { folio: 'RV-1049', creation: '04 dic 2025 · 11:07', client: 'Elena Reyes', pieces: 6, total: '$8,450' },
  { folio: 'RV-1050', creation: '04 dic 2025 · 14:18', client: 'Fernanda León', pieces: 6, total: '$8,450' },
];
