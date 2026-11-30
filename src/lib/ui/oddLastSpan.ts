/** Two-column day grids: the last card of an odd-length list spans the full row instead of leaving an empty column. */
export function oddLastSpan(index: number, total: number): string {
  return total > 1 && total % 2 === 1 && index === total - 1 ? "md:col-span-2" : "";
}
