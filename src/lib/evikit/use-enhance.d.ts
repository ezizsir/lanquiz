import {
  type InferOutput,
  type ObjectSchema,
  type StringSchema
} from "valibot";

export function useEnhance<
  T,
  U extends ObjectSchema<T, undefined> | StringSchema<undefined>
>(
  schema: { outputs: Record<number, U> },
  onSuccess?: (output: InferOutput<U>) => void
): {
  busy: boolean;
  onSubmit: (event: {
    preventDefault: () => void;
    target: EventTarget | null;
  }) => void;
};
