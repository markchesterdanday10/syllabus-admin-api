export interface Tag {
  name: string;
  description: string;
}

export interface Operation {
  tags: string[];
}

export interface ApiDocument {
  info: { description: string };
  tags: Tag[];
  /** Operations by method, next to fields such as `parameters`. */
  paths: Record<string, Record<string, unknown> & { get?: Operation }>;
  components: { schemas: Record<string, { examples?: unknown[] }> };
}
