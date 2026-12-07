export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function paginateList<T>(
  items: T[],
  url: string,
  defaultLimit = 100
): { items: T[]; pagination: PaginationMeta } {
  const { searchParams } = new URL(url);
  const rawPage = Number(searchParams.get('page') || 1);
  const rawLimit = Number(searchParams.get('limit') || defaultLimit);

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.trunc(rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1 && rawLimit <= 100
      ? Math.trunc(rawLimit)
      : defaultLimit;

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;

  return {
    items: items.slice(start, start + limit),
    pagination: {
      page: safePage,
      limit,
      total,
      totalPages,
    },
  };
}
