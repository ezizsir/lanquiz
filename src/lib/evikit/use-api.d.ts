import { type InferOutput, type ObjectSchema } from "valibot";

export function queryApi<T, U extends ObjectSchema<T, undefined>>(props: {
  lang?: string;
  origin: string | undefined;
  path: string;
  schema?: U;
}): { queryFn: () => Promise<InferOutput<U>>; queryKey: string[] };

export function useApi<T, U extends ObjectSchema<T, undefined>>(routeType: {
  outputs: { 200: U };
}): { data?: InferOutput<U>; error?: unknown };
