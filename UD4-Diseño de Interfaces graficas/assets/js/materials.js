/**
 * Material necesario expresado como en el juego: bloques, stacks y shulkers.
 *   1 stack   = 64 bloques
 *   1 shulker = 27 stacks = 1728 bloques
 * Todo se calcula con números enteros (división entera y resto): nunca «34,5 stacks»,
 * sino «34 stacks y 32 bloques». Sin DOM, se prueba en tests/ui.html.
 */
export const BLOCKS_PER_STACK = 64;
export const STACKS_PER_SHULKER = 27;
export const BLOCKS_PER_SHULKER = BLOCKS_PER_STACK * STACKS_PER_SHULKER; // 1728

const fmt = new Intl.NumberFormat('es-ES');
const count = (n, one, many) => `${fmt.format(n)} ${n === 1 ? one : many}`;

/** Une las partes no nulas: «5 stacks y 10 bloques», «5 stacks», «10 bloques». */
function join(parts) {
  const list = parts.filter(Boolean);
  if (list.length <= 1) return list[0] ?? '';
  return `${list.slice(0, -1).join(', ')} y ${list[list.length - 1]}`;
}

/** Desglose numérico: shulkers completos, stacks y bloques sueltos (y también stacks totales). */
export function breakdown(total) {
  const blocks = Math.max(0, Math.trunc(total));
  const shulkers = Math.floor(blocks / BLOCKS_PER_SHULKER);
  const outside = blocks % BLOCKS_PER_SHULKER;
  return {
    total: blocks,
    stacks: Math.floor(blocks / BLOCKS_PER_STACK),      // stacks completos del total
    stackRemainder: blocks % BLOCKS_PER_STACK,          // bloques que no llenan un stack
    shulkers,                                           // shulkers completos
    outsideStacks: Math.floor(outside / BLOCKS_PER_STACK), // material fuera de los shulkers…
    outsideBlocks: outside % BLOCKS_PER_STACK,          // …en stacks y bloques sueltos
  };
}

/** «34 stacks y 32 bloques» · «2 stacks» · «Menos de 1 stack (56 bloques)». */
export function describeStacks(total) {
  const b = breakdown(total);
  if (b.total === 0) return '0 stacks';
  if (b.stacks === 0) return `Menos de 1 stack (${count(b.total, 'bloque', 'bloques')})`;
  return join([count(b.stacks, 'stack', 'stacks'), b.stackRemainder ? count(b.stackRemainder, 'bloque', 'bloques') : '']);
}

/**
 * «Menos de 1 shulker (cabe en uno)» · «1 shulker completo, sin material fuera» ·
 * «2 shulkers completos + 5 stacks y 10 bloques fuera».
 */
export function describeShulkers(total) {
  const b = breakdown(total);
  if (b.total === 0) return '0 shulkers';
  if (b.shulkers === 0) return 'Menos de 1 shulker (cabe en uno)';
  const full = `${count(b.shulkers, 'shulker completo', 'shulkers completos')}`;
  const rest = join([
    b.outsideStacks ? count(b.outsideStacks, 'stack', 'stacks') : '',
    b.outsideBlocks ? count(b.outsideBlocks, 'bloque', 'bloques') : '',
  ]);
  return rest ? `${full} + ${rest} fuera` : `${full}, sin material fuera`;
}
