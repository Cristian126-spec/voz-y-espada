export const CHARACTERS = [
  { id: 'juana', name: 'Juana de Valombre', title: 'La Doncella', portraitId: 'portrait_juana', spriteId: 'sprite_juana', role: 'Heroína espiritual y portadora de la Espada del Juramento', loyalty: 85, isHero: true, bio: 'Campesina de diecisiete años que oye voces en los robledales antiguos y halló una espada sagrada bajo el altar en ruinas.', skillName: 'Luz de las Voces', skillCostFe: 4, skillDesc: 'Restaura +18 PV a aliados cercanos y otorga +4 ATQ este turno.' },
  { id: 'sir_gawain', name: 'Sir Gawain de Montclair', title: 'Capitán de la Mesa Redonda', portraitId: 'portrait_sir_gawain', spriteId: 'sprite_sir_gawain', role: 'Comandante de vanguardia y primer caballero juramentado', loyalty: 80, isHero: true, bio: 'Veterano de armadura plateada y capa azul y roja. Jura proteger al pueblo llano bajo el antiguo código artúrico.', skillName: 'Golpe de la Mesa', skillCostFe: 3, skillDesc: 'Ataque devastador que inflige el doble de daño al objetivo.' },
  { id: 'lady_isolde', name: 'Lady Isolde de Verneuil', title: 'La Consejera', portraitId: 'portrait_lady_isolde', spriteId: 'sprite_lady_isolde', role: 'Estratega diplomática y guardiana de crónicas', loyalty: 75, isHero: false, bio: 'Dama erudita de vestido verde bordado en dorado. Descifra las profecías de Camelot y guía la diplomacia del feudo.' },
  { id: 'maese_thibault', name: 'Maese Thibault', title: 'Mayordomo del Señorío', portraitId: 'portrait_maese_thibault', spriteId: 'sprite_maese_thibault', role: 'Administrador del feudo y consejero de misiones', loyalty: 95, isHero: false, bio: 'Fiel mayordomo de llaves de bronce y cuentas claras. Organiza las obras y presenta las misiones urgentes de Valombre.' },
  { id: 'carlos_vii', name: 'Carlos VII, el Delfín', title: 'El Joven Rey', portraitId: 'portrait_carlos_vii', spriteId: 'sprite_carlos_vii', role: 'Heredero a la corona de Francia', loyalty: 65, isHero: true, bio: 'Joven monarca asediado por la duda. Busca pruebas de fe y valor para reclamar legítimamente el trono.', skillName: 'Estandarte Real', skillCostFe: 4, skillDesc: 'Inspira a todo el ejército aliado (+3 ATQ durante la batalla).' },
  { id: 'lord_malcor', name: 'Lord Malcor de Bréval', title: 'El Noble Ambiguo', portraitId: 'portrait_lord_malcor', spriteId: 'sprite_lord_malcor', role: 'Señor vecino de lealtad volátil', loyalty: 45, isHero: false, bio: 'Señor astuto de capa carmesí y broche de cuervo. Apoya a Valombre mientras prospere, pero puede traicionar si la Mesa flaquea.' }
];
export const BUILDINGS = [
  { id: 'casa_senorial', name: 'Casa Señorial', cat: 'Reino', spriteId: 'building_casa_senorial', levelReq: 1, cost: { oro: 0, madera: 0, piedra: 0 }, xp: 0, pob: 10, yield: { oro: 5 }, desc: 'Corazón del feudo de Valombre.', unique: true },
  { id: 'cabana_campesina', name: 'Cabaña Campesina', cat: 'Viviendas', spriteId: 'building_cabana_campesina', levelReq: 1, cost: { oro: 40, madera: 25, piedra: 10 }, xp: 25, pob: 6, yield: { oro: 4 }, desc: '+6 Población y +4 Oro periódico.' },
  { id: 'aserradero', name: 'Aserradero', cat: 'Producción', spriteId: 'building_aserradero', levelReq: 1, cost: { oro: 50, madera: 15, piedra: 15 }, xp: 30, pob: 0, yield: { madera: 6 }, desc: 'Produce +6 Madera de los robledales.' },
  { id: 'cantera', name: 'Cantera', cat: 'Producción', spriteId: 'building_cantera', levelReq: 1, cost: { oro: 55, madera: 25, piedra: 10 }, xp: 30, pob: 0, yield: { piedra: 5 }, desc: 'Extrae +5 Piedra caliza para murallas.' },
  { id: 'granja', name: 'Granja de Trigo', cat: 'Producción', spriteId: 'building_granja', levelReq: 1, cost: { oro: 45, madera: 20, piedra: 5 }, xp: 25, pob: 4, yield: { oro: 6 }, desc: '+4 Población y +6 Oro por cosecha.' },
  { id: 'cuartel', name: 'Cuartel', cat: 'Militar', spriteId: 'building_cuartel', levelReq: 1, cost: { oro: 80, madera: 35, piedra: 30 }, xp: 45, pob: 0, yield: {}, desc: 'Permite reclutar soldados y ballesteros.' },
  { id: 'mesa_redonda', name: 'Salón de la Mesa', cat: 'Reino', spriteId: 'building_mesa_redonda', levelReq: 2, cost: { oro: 140, madera: 50, piedra: 60 }, xp: 80, pob: 0, yield: { fe: 2 }, desc: 'Reúne a los caballeros y genera +2 Fe.' },
  { id: 'herreria', name: 'Herrería', cat: 'Producción', spriteId: 'building_herreria', levelReq: 2, cost: { oro: 90, madera: 30, piedra: 35 }, xp: 45, pob: 0, yield: { hierro: 4 }, desc: 'Forja +4 Hierro para armas y armaduras.' },
  { id: 'molino', name: 'Molino de Viento', cat: 'Producción', spriteId: 'building_molino', levelReq: 2, cost: { oro: 85, madera: 40, piedra: 25 }, xp: 40, pob: 2, yield: { oro: 10 }, desc: 'Muele grano y genera +10 Oro.' },
  { id: 'capilla', name: 'Capilla de Valombre', cat: 'Reino', spriteId: 'building_capilla', levelReq: 2, cost: { oro: 100, madera: 25, piedra: 45 }, xp: 55, pob: 0, yield: { fe: 3 }, desc: 'Aumenta +3 Fe para habilidades heroicas.' },
  { id: 'mercado', name: 'Mercado Real', cat: 'Ofertas', spriteId: 'building_mercado', levelReq: 3, cost: { oro: 120, madera: 40, piedra: 30, reliquias: 1 }, xp: 70, pob: 0, yield: { oro: 16 }, desc: 'Comercio próspero (+16 Oro) y ofertas especiales.' },
  { id: 'torre_vigia', name: 'Torre de Vigía', cat: 'Militar', spriteId: 'building_torre_vigia', levelReq: 3, cost: { oro: 110, madera: 20, piedra: 55, hierro: 15 }, xp: 65, pob: 0, yield: { fe: 1 }, desc: 'Vigila la frontera contra saqueadores.' }
];
export const UNIT_TEMPLATES = {
  soldado: { id: 'soldado', name: 'Lancero de Valombre', spriteId: 'sprite_soldado', hp: 36, atk: 10, move: 2, range: 1, cost: 40, isHero: false },
  arquero: { id: 'arquero', name: 'Ballestero del Bosque', spriteId: 'sprite_arquero', hp: 26, atk: 12, move: 2, range: 3, cost: 50, isHero: false },
  sir_gawain: { id: 'sir_gawain', name: 'Sir Gawain', spriteId: 'sprite_sir_gawain', hp: 58, atk: 15, move: 2, range: 1, cost: 0, isHero: true, charId: 'sir_gawain' },
  juana: { id: 'juana', name: 'Juana la Doncella', spriteId: 'sprite_juana', hp: 48, atk: 13, move: 2, range: 1, cost: 0, isHero: true, charId: 'juana' },
  carlos_vii: { id: 'carlos_vii', name: 'Carlos VII', spriteId: 'sprite_carlos_vii', hp: 50, atk: 14, move: 2, range: 1, cost: 0, isHero: true, charId: 'carlos_vii' },
  saqueador: { id: 'saqueador', name: 'Saqueador Fronterizo', spriteId: 'sprite_saqueador', hp: 32, atk: 9, move: 2, range: 1, cost: 0, isHero: false }
};
export const INITIAL_MISSIONS = [
  { id: 'm_cabana', title: 'Un techo para el pueblo', desc: 'Construye una Cabaña Campesina para alojar a las familias de Valombre.', reqType: 'build', reqTarget: 'cabana_campesina', reqCount: 1, gotoTile: [6, 8], reward: { oro: 80, fe: 3, reliquias: 1, xp: 45 }, intro: 'Mi señor, las familias regresan tras el invierno. Alzad una Cabaña Campesina al sur del solar.' },
  { id: 'm_produccion', title: 'Madera y piedra', desc: 'Construye un Aserradero y una Cantera para abastecer las obras.', reqType: 'build_set', reqTargets: ['aserradero', 'cantera'], gotoTile: [4, 6], reward: { oro: 110, fe: 2, reliquias: 1, xp: 60 }, intro: 'Sin vigas ni sillares no habrá fortaleza. Levantad un Aserradero y una Cantera.' },
  { id: 'm_cuartel', title: 'Acero y juramento', desc: 'Construye un Cuartel y vence en una escaramuza táctica.', reqType: 'battle_wins', reqCount: 1, gotoTile: [8, 5], reward: { oro: 150, fe: 5, reliquias: 2, xp: 90 }, intro: 'Saqueadores merodean el camino real. Alzad un Cuartel y rechazadlos en batalla.' },
  { id: 'm_mesa', title: 'La llamada de la Mesa', desc: 'Alcanza el Nivel 2 y construye el Salón de la Mesa Redonda.', reqType: 'build', reqTarget: 'mesa_redonda', reqCount: 1, gotoTile: [7, 4], reward: { oro: 220, fe: 8, reliquias: 3, xp: 120 }, intro: 'Lady Isolde y la Doncella aguardan. Es hora de erigir el Salón de la Mesa Redonda.' }
];
export const STORY_SCENES = {
  intro: [
    { bg: 'bg_salon_feudo', char: 'maese_thibault', text: 'Bienvenido de nuevo a Valombre, mi señor. Año 1428: el feudo resiste entre cenizas, pero aún queda esperanza.' },
    { bg: 'bg_capilla_bosque', char: 'juana', text: 'Las voces me guiaron hasta esta capilla antigua... Bajo el altar yacía esta espada, esperando a quienes juren proteger al reino.' },
    { bg: 'bg_salon_feudo', char: 'sir_gawain', text: 'Por mi honor, esa hoja lleva los grabados de Camelot. Si alzáis de nuevo la Mesa Redonda, mi acero es vuestro.' }
  ],
  victory_skirmish: [
    { bg: 'bg_campamento', char: 'sir_gawain', text: '¡Los saqueadores huyen! Vuestra estrategia y la Fe de la Mesa han mantenido firme el estandarte de Valombre.' },
    { bg: 'bg_campamento', char: 'lord_malcor', text: 'Impresionante escaramuza, vecino. Mientras vuestras arcas y victorias crezcan, Bréval recordará esta alianza.' }
  ]
};
export const LEVEL_UNLOCKS = {
  2: 'Salón de la Mesa Redonda, Herrería, Molino de Viento y Capilla de Valombre.',
  3: 'Mercado Real, Torre de Vigía y bonificación de +15% a la producción.'
};
