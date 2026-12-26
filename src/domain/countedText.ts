/** Zahl mit passender Ein- oder Mehrzahl, wie „1 Pflanze“ oder „3 Pflanzen“. */
export function countedText(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}
