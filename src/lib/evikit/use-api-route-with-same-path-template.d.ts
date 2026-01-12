import { type InferOutput, type ObjectSchema } from "valibot";

export type UseApiRouteWithSamePathTemplate = <
  T,
  U extends ObjectSchema<T, undefined>
>({
  schema
}: {
  schema: U;
}) => {
  data?: InferOutput<U>;
  error?: unknown;
  params: Record<string, string>;
  path: string;
  refresh: () => void;
};
