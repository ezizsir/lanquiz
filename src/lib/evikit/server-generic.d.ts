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

export type ServerEndpoint = <
  Accept extends KnownContentType,
  Input extends ObjectEntries,
  Status extends number,
  ContentType extends KnownContentType,
  Output extends ObjectEntries,
  Outputs extends {
    contentType?: ContentType;
    headers?: ServerHeaders<ContentType>;
    schema: ObjectSchema<Output, undefined> | StringSchema<undefined>;
    status: Status;
  }[]
>({
  input,
  outputs
}: {
  input: {
    accept?: Accept;
    schema: ObjectSchema<Input, undefined>;
  };
  outputs: Outputs;
}) => {
  handler(
    handler: (req: {
      input: InferOutput<ObjectSchema<Input, undefined>>;
    }) => Promise<
      ServerOutput<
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

export type ServerJson = <Output>(
  output: Output
) => ServerOutput<Output, 200, "application/json">;

export type ServerRedirect = <Status extends number>(
  location: string,
  status: Status,
  init?: { cookies: ServerCookies }
) => ServerOutput<string, Status, "text/plain">;

export type ServerText = <Status extends number>(
  text: string,
  status: Status
) => ServerOutput<string, Status, "text/plain">;

type Assign<T, U> = Omit<T, keyof U> & U;

type KnownContentType =
  | "application/json"
  | "application/x-www-form-urlencoded"
  | "text/plain";

type ServerCookies = Record<string, { value: string }>;

type ServerHeaders<ContentType extends KnownContentType> = Assign<
  Record<string, string>,
  Partial<Record<"Content-Type" | "content-type", ContentType>>
>;

interface ServerOutput<
  Output,
  Status extends number,
  ContentType extends KnownContentType | null
> {
  contentType: ContentType;
  cookies?: ServerCookies;
  headers?: ServerHeaders<ContentType>;
  output: Output;
  status: Status;
}

interface ServerResponseInit<
  Status extends number,
  ContentType extends KnownContentType
> {
  headers?: ServerHeaders<ContentType>;
  status: Status;
}

type ServerRouter = Record<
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
