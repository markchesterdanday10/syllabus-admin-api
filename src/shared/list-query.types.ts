export type Direction = 'asc' | 'desc';

/** What every list accepts. A list adds its own filters. */
export interface ListQuery {
  page: number;
  pageSize: number;
  sort: string;
  direction: Direction;
  search?: string | undefined;
}

export interface Page<T> {
  items: T[];
  /** Matching records across all pages. */
  total: number;
  page: number;
  pageSize: number;
}

export interface ListOptions<Sorts, Filters> {
  /** What the list can be sorted by. The first one is the default. */
  sorts: Sorts;
  /** Applies whatever `sort` is, not only to the default one. */
  direction: Direction;
  /** By the name of the query parameter. */
  filters: Filters;
}
