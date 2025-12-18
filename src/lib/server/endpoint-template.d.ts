import { type Request, type Response } from "express";
import { type InferOutput, type ObjectSchema } from "valibot";

export interface EndpointBuildTemplate {
  <
    TInput,
    TOutput,
    TInputSchema extends ObjectSchema<TInput, undefined>,
    TOutputSchema extends ObjectSchema<TOutput, undefined>
  >({
    handler,
    input,
    output
  }: {
    handler({
      input
    }: {
      input: InferOutput<TInputSchema>;
    }): Promise<InferOutput<TOutputSchema>>;
  } & {
    input: TInputSchema;
    output: TOutputSchema;
  }): {
    handler: (request: Request, response: Response) => Promise<void>;
    input: TInputSchema;
    output: TOutputSchema;
  };
}
