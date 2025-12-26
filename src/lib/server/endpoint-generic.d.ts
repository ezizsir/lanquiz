/*
Inspired by:

- https://github.com/RobinTail/express-zod-api (API simplicity)
- https://github.com/blomqma/next-rest-framework (response type checking)
*/
import { type Request, type Response } from "express";
import {
  type InferOutput,
  type ObjectEntries,
  type ObjectSchema,
  StringSchema
} from "valibot";

export interface EndpointBuild {
  <
    Accept extends KnownContentType,
    Input extends ObjectEntries,
    Status extends number,
    ContentType extends KnownContentType,
    Output extends ObjectEntries,
    Outputs extends Array<{
      contentType?: ContentType;
      headers?: EndpointHeaders<ContentType>;
      schema: ObjectSchema<Output, undefined> | StringSchema<undefined>;
      status: Status;
    }>
  >({
    input,
    outputs
  }: {
    input: {
      accept?: Accept;
      schema: ObjectSchema<Input, undefined>;
    };
    outputs: Outputs;
  }): {
    handler(
      handler: (req: {
        input: InferOutput<ObjectSchema<Input, undefined>>;
      }) => Promise<
        EndpointOutput<
          InferOutput<Outputs[number]["schema"]>,
          Outputs[number]["status"],
          Outputs[number]["contentType"]
        >
      >
    ): {
      handler: (request: Request, response: Response) => Promise<void>;
      input: typeof input;
      outputs: Outputs;
    };
  };
}

export interface EndpointJson {
  <Output>(output: Output): EndpointOutput<Output, 200, "application/json">;
}

export interface EndpointRedirect {
  <Status extends number>(
    location: string,
    status: Status,
    init?: { cookies: EndpointCookies }
  ): EndpointOutput<string, Status, "text/plain">;
}

export interface EndpointText {
  <Status extends number>(
    text: string,
    status: Status
  ): EndpointOutput<string, Status, "text/plain">;
}

type Assign<T, U> = Omit<T, keyof U> & U;

type EndpointCookies = Record<string, { value: string }>;

type EndpointHeaders<ContentType extends KnownContentType> = Assign<
  Record<string, string>,
  { [K in "Content-Type" | "content-type"]?: ContentType }
>;

interface EndpointOutput<
  Output,
  Status extends number,
  ContentType extends KnownContentType | null
> {
  contentType: ContentType;
  cookies?: EndpointCookies;
  headers?: EndpointHeaders<ContentType>;
  output: Output;
  status: Status;
}

interface EndpointResponseInit<
  Status extends number,
  ContentType extends KnownContentType
> {
  headers?: EndpointHeaders<ContentType>;
  status: Status;
}

type EndpointRouting = Record<
  string,
  Record<
    string,
    {
      handler: (request: Request, response: Response) => Promise<void>;
      input: { schema: ObjectSchema<ObjectEntries, undefined> };
      outputs: {
        schema:
          | ObjectSchema<ObjectEntries, undefined>
          | StringSchema<undefined>;
        status: number;
      }[];
    }
  >
>;

type KnownContentType =
  | "application/json"
  | "application/x-www-form-urlencoded"
  | "text/plain";
