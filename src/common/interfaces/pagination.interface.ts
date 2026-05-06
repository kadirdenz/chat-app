export interface PaginationMeta {
  hasNextPage: boolean;
  nextCursor: string | null;
  truncated?: boolean;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: PaginationMeta;
}
