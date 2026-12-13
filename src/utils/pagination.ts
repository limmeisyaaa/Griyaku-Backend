export function toSkipTake(page: number, limit: number) {
  const skip: number = (page - 1) * limit;
  const take: number = limit;
  return { skip, take };
}

export function buildMeta(page: number, limit: number, total: number) {
  const totalPages = Math.ceil(total / limit);
  return { page, limit, total, totalPages };
}
