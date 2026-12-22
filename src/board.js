// Edgar Danyael Arellano Hernandez
// github.com/MFKazeBME
export const BOARD = [
  { n: 1, type: 'area', label: 'Urgencias', short: 'URG', color: '#e74c3c' },
  { n: 2, type: 'evento', short: 'EVT', color: '#34495e' },
  { n: 3, type: 'area', label: 'UCI', short: 'UCI', color: '#c0392b' },
  { n: 4, type: 'oport', short: 'OPO', color: '#f1c40f' },
  { n: 5, type: 'area', label: 'Imagenología', short: 'IMA', color: '#3498db' },
  { n: 6, type: 'tesor', short: 'TES', color: '#1abc9c' },
  { n: 7, type: 'area', label: 'Laboratorio', short: 'LAB', color: '#16a085' },
  { n: 8, type: 'evento', short: 'EVT', color: '#34495e' },
  { n: 9, type: 'area', label: 'Quirófano', short: 'QUI', color: '#8e44ad' },
  { n: 10, type: 'norma', short: 'NOR', color: '#7f8c8d' },
  { n: 11, type: 'area', label: 'Rehabilitación', short: 'REH', color: '#27ae60' },
  { n: 12, type: 'evento', short: 'EVT', color: '#34495e' },
  { n: 13, type: 'area', label: 'Mantenimiento', short: 'MAN', color: '#f39c12' },
  { n: 14, type: 'oport', short: 'OPO', color: '#f1c40f' },
  { n: 15, type: 'area', label: 'Farmacia', short: 'FAR', color: '#2980b9' },
  { n: 16, type: 'tesor', short: 'TES', color: '#1abc9c' },
  { n: 17, type: 'area', label: 'Pediatría', short: 'PED', color: '#1e90ae' },
  { n: 18, type: 'norma', short: 'NOR', color: '#7f8c8d' },
  { n: 19, type: 'area', label: 'Consulta', short: 'CON', color: '#2ecc71' },
  { n: 20, type: 'oport', short: 'OPO', color: '#f1c40f' },
];

export const AREA_TILES = BOARD.filter((tile) => tile.type === 'area');

export const PLAYER_COLORS = ['#e8705c', '#4dd0c9', '#d4a84b', '#5cc98a'];
