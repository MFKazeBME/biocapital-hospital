// Edgar Danyael Arellano Hernandez
// github.com/MFKazeBME
import { GLYPH } from './glyphs.js';
import { addEquip, countOptimal, degrade, pickOptimal, pickWorking } from './equipment.js';

function charge(player, cost, fine, paid, unpaid) {
  if (player.budget >= cost) {
    player.budget -= cost;
    return { fx: `${paid} · −$${cost}`, tone: 'cyan', met: true };
  }
  player.idbMod -= fine;
  return { fx: `${unpaid} · −${fine} IDB`, tone: 'coral' };
}

function comply(player, cost, fine, paid, unpaid) {
  const outcome = charge(player, cost, fine, paid, unpaid);
  if (outcome.met) player.normaPass += 1;
  return outcome;
}

const toll = (cost) =>
  `Cada jugador aporta <strong>$${cost} BMU</strong>. Sin fondos, aporta un equipo, que queda en <strong>falla</strong>.`;

export const DECK_EVENTO = [
  {
    code: 'EVT-01',
    title: 'Recall de Equipo',
    icon: GLYPH.alert,
    text: 'El fabricante retira un modelo por seguridad. Uno de tus equipos en servicio pasa a <strong>falla</strong>.',
    effect: (p) => {
      const unit = pickOptimal(p) || pickWorking(p);
      if (!unit) return { fx: 'Sin equipos en servicio que retirar', tone: 'gold' };
      unit.state = 'falla';
      return { fx: '1 equipo en falla', tone: 'coral' };
    },
  },
  {
    code: 'EVT-02',
    title: 'Hackeo a Equipo IoT',
    icon: GLYPH.bug,
    text: 'Un ciberataque bloquea un equipo conectado. El parche cuesta <strong>$40 BMU</strong>. Sin fondos: <strong>−4 IDB</strong>.',
    effect: (p) => charge(p, 40, 4, 'Parche aplicado', 'Sin fondos'),
  },
  {
    code: 'EVT-03',
    title: 'Sobredemanda',
    icon: GLYPH.users,
    text: 'Llega una oleada de pacientes. Atiendes <strong>+2 pacientes</strong>, pero <strong>un equipo</strong> se desgasta un nivel.',
    effect: (p) => {
      p.patients += 2;
      return { fx: degrade(p) ? '+2 pacientes · 1 equipo desgastado' : '+2 pacientes', tone: 'gold' };
    },
  },
  {
    code: 'EVT-04',
    title: 'Corte de Suministro',
    icon: GLYPH.bolt,
    text: 'Falla el suministro eléctrico de tu área. Si tienes un equipo óptimo, <strong>se degrada</strong>.',
    effect: (p) => {
      const unit = pickOptimal(p);
      if (!unit) return { fx: 'Sin equipos óptimos: no hubo daño', tone: 'gold' };
      unit.state = 'degradado';
      return { fx: '1 equipo degradado', tone: 'coral' };
    },
  },
  {
    code: 'EVT-05',
    title: 'Capacitación Express',
    icon: GLYPH.cap,
    text: 'El personal recibe capacitación de urgencia. Tu desempeño mejora: <strong>+5 IDB</strong>.',
    effect: (p) => {
      p.idbMod += 5;
      return { fx: '+5 IDB', tone: 'green' };
    },
  },
  {
    code: 'EVT-06',
    title: 'Error de Calibración',
    icon: GLYPH.gear,
    text: 'Un equipo entregó lecturas erróneas. Se registra <strong>1 incidente adverso</strong>.',
    effect: (p) => {
      p.incidents += 1;
      return { fx: '+1 incidente · −IDB', tone: 'coral' };
    },
  },
  {
    code: 'EVT-07',
    title: 'Donación de Insumos',
    icon: GLYPH.gift,
    text: 'Una fundación dona insumos críticos. Recibes <strong>$80 BMU</strong>.',
    effect: (p) => {
      p.budget += 80;
      return { fx: '+$80 BMU', tone: 'green' };
    },
  },
  {
    code: 'EVT-08',
    title: 'Inspección Sorpresa',
    icon: GLYPH.search,
    text: 'Llega una inspección no anunciada. Si tienes algún equipo en Falla: <strong>−8 IDB</strong>.',
    effect: (p) => {
      if (p.equipment.some((e) => e.state === 'falla')) {
        p.idbMod -= 8;
        return { fx: 'Falla detectada · −8 IDB', tone: 'coral' };
      }
      return { fx: 'Inspección superada', tone: 'green' };
    },
  },
  {
    code: 'EVT-09',
    title: 'Mantenimiento Comunitario',
    icon: GLYPH.wrench,
    text: 'Brigada técnica voluntaria. Un equipo degradado vuelve a estado <strong>Óptimo</strong>.',
    effect: (p) => {
      const e = p.equipment.find((x) => x.state === 'degradado');
      if (e) {
        e.state = 'optimo';
        return { fx: '1 equipo restaurado', tone: 'green' };
      }
      return { fx: 'Sin equipo que reparar', tone: 'gold' };
    },
  },
  {
    code: 'EVT-10',
    title: 'Falla en Cadena',
    icon: GLYPH.bolt,
    text: 'Una sobrecarga alcanza a <strong>dos equipos en servicio</strong>. Cada uno baja un nivel de estado.',
    effect: (p) => {
      const hit = degrade(p, 2);
      if (!hit) return { fx: 'Sin equipos en servicio: no hubo daño', tone: 'gold' };
      return {
        fx: hit === 2 ? '2 equipos afectados' : '1 equipo afectado: era el único en servicio',
        tone: 'coral',
      };
    },
  },
  {
    code: 'EVT-11',
    title: 'Reconocimiento Institucional',
    icon: GLYPH.medal,
    text: 'Tu área recibe un reconocimiento por buenas prácticas: <strong>+7 IDB</strong>.',
    effect: (p) => {
      p.idbMod += 7;
      return { fx: '+7 IDB', tone: 'green' };
    },
  },
  {
    code: 'EVT-12',
    title: 'Retraso de Refacciones',
    icon: GLYPH.truck,
    text: 'Las refacciones no llegan a tiempo. La logística urgente cuesta <strong>$50 BMU</strong>. Sin fondos: <strong>−5 IDB</strong>.',
    effect: (p) => charge(p, 50, 5, 'Envío urgente', 'Sin fondos'),
  },
];

export const DECK_NORMA = [
  {
    code: 'NOR-01',
    title: 'Auditoría COFEPRIS',
    icon: GLYPH.scale,
    text: 'Se revisa tu historial de mantenimiento. Con <strong>2 equipos óptimos</strong> o más: <strong>+3 IDB</strong>. Con menos: <strong>−10 IDB</strong>.',
    effect: (p) => {
      if (countOptimal(p) >= 2) {
        p.idbMod += 3;
        p.normaPass += 1;
        return { fx: 'Aprobado · +3 IDB', tone: 'green' };
      }
      p.idbMod -= 10;
      return { fx: 'Rechazado · −10 IDB', tone: 'coral' };
    },
  },
  {
    code: 'NOR-02',
    title: 'NOM-016-SSA3',
    icon: GLYPH.clipboard,
    text: 'Se verifica la infraestructura y el equipamiento mínimos de tu área. Regularizarla cuesta <strong>$30 BMU</strong>. Sin fondos: <strong>−5 IDB</strong>.',
    effect: (p) => comply(p, 30, 5, 'Área en regla', 'Sin regularizar'),
  },
  {
    code: 'NOR-03',
    title: 'NMX-CC-9001',
    icon: GLYPH.medal,
    text: 'Norma de mejora continua. Si atendiste <strong>≥3 pacientes</strong>: <strong>+4 IDB</strong>.',
    effect: (p) => {
      if (p.patients >= 3) {
        p.idbMod += 4;
        p.normaPass += 1;
        return { fx: 'Cumplido · +4 IDB', tone: 'green' };
      }
      return { fx: 'Sin efecto', tone: 'gold' };
    },
  },
  {
    code: 'NOR-04',
    title: 'Expediente Técnico',
    icon: GLYPH.clipboard,
    text: 'Toca documentar tus equipos. La gestión cuesta <strong>$25 BMU</strong>. Sin fondos: <strong>−4 IDB</strong>.',
    effect: (p) => comply(p, 25, 4, 'Documentado', 'Incompleto'),
  },
  {
    code: 'NOR-05',
    title: 'Verificación Eléctrica',
    icon: GLYPH.bolt,
    text: 'Revisión de seguridad eléctrica. Si tienes equipo en Falla: <strong>−6 IDB</strong>. Si no: <strong>+3 IDB</strong>.',
    effect: (p) => {
      if (p.equipment.some((e) => e.state === 'falla')) {
        p.idbMod -= 6;
        return { fx: 'No conforme · −6 IDB', tone: 'coral' };
      }
      p.idbMod += 3;
      p.normaPass += 1;
      return { fx: 'Conforme · +3 IDB', tone: 'green' };
    },
  },
  {
    code: 'NOR-06',
    title: 'Plan de Contingencia',
    icon: GLYPH.shield,
    text: 'Presenta tu plan ante riesgos. Otorga protección: ignora la próxima degradación de jornada.',
    effect: (p) => {
      p.shield = true;
      p.normaPass += 1;
      return { fx: 'Protección activa', tone: 'cyan' };
    },
  },
  {
    code: 'NOR-07',
    title: 'Tarifa Regulatoria',
    icon: GLYPH.scale,
    text: 'Vence la cuota anual de operación: <strong>$35 BMU</strong>. Sin fondos: <strong>−5 IDB</strong>.',
    effect: (p) => charge(p, 35, 5, 'Cuota pagada', 'Adeudo'),
  },
  {
    code: 'NOR-08',
    title: 'Acreditación de Calidad',
    icon: GLYPH.medal,
    text: 'Tu área aspira a acreditación. Si tienes <strong>≥3 equipos óptimos</strong>: <strong>+8 IDB</strong>.',
    effect: (p) => {
      if (countOptimal(p) >= 3) {
        p.idbMod += 8;
        p.normaPass += 1;
        return { fx: 'Acreditado · +8 IDB', tone: 'green' };
      }
      return { fx: 'No alcanza · sin efecto', tone: 'gold' };
    },
  },
];

export const DECK_OPORT = [
  {
    code: 'OPO-01',
    title: 'Donación Privada',
    icon: GLYPH.gift,
    text: 'Un benefactor dona un equipo. Lo recibes en estado <strong>Óptimo</strong> sin costo.',
    effect: (p) => {
      addEquip(p, 'optimo');
      return { fx: '+1 equipo óptimo', tone: 'green' };
    },
  },
  {
    code: 'OPO-02',
    title: 'Beca Institucional',
    icon: GLYPH.coins,
    text: 'Tu propuesta gana una beca de financiamiento. Recibes <strong>$120 BMU</strong>.',
    effect: (p) => {
      p.budget += 120;
      return { fx: '+$120 BMU', tone: 'green' };
    },
  },
  {
    code: 'OPO-03',
    title: 'Convenio Universitario',
    icon: GLYPH.cap,
    text: 'Alianza con la universidad. Atiendes <strong>+2 pacientes</strong> con apoyo de estudiantes.',
    effect: (p) => {
      p.patients += 2;
      return { fx: '+2 pacientes', tone: 'green' };
    },
  },
  {
    code: 'OPO-04',
    title: 'Equipo en Comodato',
    icon: GLYPH.chip,
    text: 'Un proveedor te presta <strong>un equipo óptimo</strong> y se encarga de su mantenimiento: no se desgasta en <strong>3 jornadas</strong>, y después se devuelve.',
    effect: (p) => {
      addEquip(p, 'optimo', { loan: 3 });
      return { fx: '+1 equipo óptimo en préstamo', tone: 'green' };
    },
  },
  {
    code: 'OPO-05',
    title: 'Programa de Eficiencia',
    icon: GLYPH.pulse,
    text: 'Optimizas procesos internos. Ganas <strong>+6 IDB</strong> de desempeño.',
    effect: (p) => {
      p.idbMod += 6;
      return { fx: '+6 IDB', tone: 'green' };
    },
  },
  {
    code: 'OPO-06',
    title: 'Mantenimiento Gratuito',
    icon: GLYPH.wrench,
    text: 'Servicio técnico de cortesía. Todos tus equipos suben un nivel de estado.',
    effect: (p) => {
      p.equipment.forEach((e) => {
        if (e.state === 'falla') e.state = 'degradado';
        else if (e.state === 'degradado') e.state = 'optimo';
      });
      return { fx: 'Todos los equipos mejoran', tone: 'green' };
    },
  },
  {
    code: 'OPO-07',
    title: 'Reconocimiento Público',
    icon: GLYPH.medal,
    text: 'La comunidad valora tu gestión. <strong>+8 IDB</strong> de reputación.',
    effect: (p) => {
      p.idbMod += 8;
      return { fx: '+8 IDB', tone: 'green' };
    },
  },
  {
    code: 'OPO-08',
    title: 'Subsidio de Operación',
    icon: GLYPH.vault,
    text: 'El hospital aprueba un subsidio. Recibes <strong>$90 BMU</strong> y <strong>+2 IDB</strong>.',
    effect: (p) => {
      p.budget += 90;
      p.idbMod += 2;
      return { fx: '+$90 · +2 IDB', tone: 'green' };
    },
  },
];

export const DECK_CRISIS = [
  {
    code: 'CG-01',
    jornada: 3,
    title: 'Brote Infeccioso',
    icon: GLYPH.virus,
    text: `Un brote satura el hospital y hay que contenerlo. ${toll(60)}`,
    cost: 60,
    penalty: 15,
  },
  {
    code: 'CG-02',
    jornada: 6,
    title: 'Falla Eléctrica Total',
    icon: GLYPH.bolt,
    text: `El sistema eléctrico colapsa y hace falta energía de respaldo. ${toll(70)}`,
    cost: 70,
    penalty: 15,
  },
  {
    code: 'CG-03',
    jornada: 9,
    title: 'Auditoría Externa Nacional',
    icon: GLYPH.search,
    text: `Una auditoría federal revisa todo el hospital y pide regularizar documentos. ${toll(80)}`,
    cost: 80,
    penalty: 15,
  },
];
