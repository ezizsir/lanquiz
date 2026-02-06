import {
  type InferInput,
  type InferMetadata,
  type InferOutput,
  type MetadataAction,
  type ObjectSchema
} from "valibot";

export type Db<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Schema extends Record<string, ObjectSchema<any, any>> = typeof schema,
  R extends Relations<Schema> = Relations<Schema>,
  F extends Flatten<R> = Flatten<R>
> = {
  [Table in keyof R]: Table extends keyof F & keyof Schema & string
    ? {
        delete(where: {
          [K in keyof Schema[Table]["entries"]]?:
            | InferOutput<Schema[Table]["entries"][K]>
            | InferOutput<Schema[Table]["entries"][K]>[];
        }): void;

        select<W extends Join<R, Table>>(
          props?: W
        ): Select<Schema, R, F, Table, W>[];

        update(query: {
          set: Partial<InferOutput<Schema[Table]>>;
          where: {
            [K in keyof Schema[Table]["entries"]]?:
              | InferOutput<Schema[Table]["entries"][K]>
              | InferOutput<Schema[Table]["entries"][K]>[];
          };
        }): void;

        upsert(
          ...values: InferInput<Schema[Table]>[]
        ): InferOutput<Schema[Table]>[];
      }
    : never;
};

export type DbFactory = <
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Schema extends Record<string, ObjectSchema<any, any>>
>(
  path: string,
  { schema }: { schema: Schema }
) => Db<Schema>;

export type Flatten<Relations> = {
  [Self in keyof Relations]: Self extends string
    ? UnionToIntersection<
        {
          [Own in keyof Relations[Self]]: Own extends string
            ? {
                [Other in keyof Relations[Self][Own]]: Other extends string
                  ? Relations[Self][Own][Other] extends Record<
                      string,
                      { name: string }
                    >
                    ? {
                        [Its in keyof Relations[Self][Own][Other] as Relations[Self][Own][Other][Its]["name"]]: Its extends string
                          ? Relations[Self][Own][Other][Its]
                          : never;
                      }
                    : never
                  : never;
              }[keyof Relations[Self][Own]]
            : never;
        }[keyof Relations[Self]]
      >
    : never;
};

export type FlattenFunction = <Schema, R extends Relations<Schema>>(
  relations: R
) => Flatten<R>;

export type Join<Relations, Self extends keyof Relations> = UnionToIntersection<
  {
    [Own in keyof Relations[Self]]: Own extends string
      ? {
          [Other in keyof Relations[Self][Own]]: Other extends keyof Relations
            ? {
                [Its in keyof Relations[Self][Own][Other]]: Its extends string
                  ? Relations[Self][Own][Other] extends Record<
                      string,
                      { name: string }
                    >
                    ? {
                        // Turning this into partial record would cause infinite depth.
                        // eslint-disable-next-line @typescript-eslint/consistent-indexed-object-style
                        with: {
                          [K in Relations[Self][Own][Other][Its]["name"]]?:
                            | Join<Relations, Other>
                            | true;
                        };
                      }
                    : never
                  : never;
              }[keyof Relations[Self][Own][Other]]
            : never;
        }[keyof Relations[Self][Own]]
      : never;
  }[keyof Relations[Self]]
>;

export type ReferencesFunction = <
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  R extends { entries: any },
  K extends keyof R["entries"]
>(
  references: R,
  key: K
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
) => MetadataAction<any, { key: R["entries"][K]; references: R }>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Relations<Schema extends Record<string, ObjectSchema<any, any>>> = {
  [Self in keyof Schema]: Self extends string
    ? OmitExtendsRecordUndefined<{
        [Own in keyof Schema[Self]["entries"]]: Own extends string
          ? OmitExtendsRecordUndefined<{
              [Other in keyof Schema]: Other extends string
                ? OmitExtendsUndefined<{
                    [Its in keyof Schema[Other]["entries"]]: Its extends string
                      ? InferMetadata<Schema[Self]["entries"][Own]> extends {
                          key: Schema[Other]["entries"][Its];
                          references: Schema[Other];
                        }
                        ? Schema[Other] extends InferMetadata<
                            Schema[Self]["entries"][Own]
                          >["references"]
                          ? Schema[Other]["entries"][Its] extends InferMetadata<
                              Schema[Self]["entries"][Own]
                            >["key"]
                            ? {
                                Its: Its;
                                name: Rewrite<Self, Own, Other, Its>;
                                Other: Other;
                                Own: Own;
                                type: "references";
                              }
                            : undefined
                          : undefined
                        : InferMetadata<Schema[Other]["entries"][Its]> extends {
                              key: Schema[Self]["entries"][Own];
                              references: Schema[Self];
                            }
                          ? Schema[Self] extends InferMetadata<
                              Schema[Other]["entries"][Its]
                            >["references"]
                            ? Schema[Self]["entries"][Own] extends InferMetadata<
                                Schema[Other]["entries"][Its]
                              >["key"]
                              ? {
                                  Its: Its;
                                  name: Rewrite<Self, Own, Other, Its>;
                                  Other: Other;
                                  Own: Own;
                                  type: "referencedBy";
                                }
                              : undefined
                            : undefined
                          : undefined
                      : undefined;
                  }>
                : undefined;
            }>
          : undefined;
      }>
    : undefined;
};

export type RelationsFunction = <Schema>(schema: Schema) => Relations<Schema>;

type OmitExtends<T, U> = {
  [K in keyof T as T[K] extends U ? never : K]: T[K];
};

type OmitExtendsRecordUndefined<T> = OmitExtends<T, Record<string, undefined>>;

type OmitExtendsUndefined<T> = OmitExtends<T, undefined>;

type Rewrite<
  Self extends string,
  Own extends string,
  Other extends string,
  Its extends string
> =
  // Image.id, Question.imageId -> Image.Question.
  Its extends `${Uncapitalize<Self>}${Capitalize<Own>}`
    ? Other
    : // Question.quizId, Quiz.id -> Question.Quiz.
      Own extends `${Uncapitalize<Other>}${Capitalize<Its>}`
      ? Other
      : // Quiz.coverId, Image.id -> Quiz.cover.
        Own extends `${infer R}${Capitalize<Its>}`
        ? R
        : // Image.id, Quiz.coverId -> Image.CoverQuiz.
          Its extends `${infer R}${Capitalize<Own>}`
          ? `${Capitalize<R>}${Other}`
          : never;

type Select<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Schema extends Record<string, ObjectSchema<any, any>> = typeof schema,
  R extends Relations<Schema> = Relations<Schema>,
  F extends Flatten<R> = Flatten<R>,
  Table extends keyof F & keyof Schema = keyof F & keyof Schema,
  W extends Join<R, Table> = Join<R, Table>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
> = W extends { with: any }
  ? InferOutput<Schema[Table]> & {
      [K in keyof W["with"]]: K extends keyof F[Table]
        ? F[Table][K] extends {
            Other: keyof F & keyof Schema;
            type: "referencedBy";
          }
          ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (W["with"][K] extends { with: any }
              ? Select<Schema, R, F, F[Table][K]["Other"], W["with"][K]>
              : InferOutput<Schema[F[Table][K]["Other"]]>)[]
          : F[Table][K] extends {
                Other: keyof F & keyof Schema;
                type: "references";
              }
            ?
                | undefined
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                | (W["with"][K] extends { with: any }
                    ? Select<Schema, R, F, F[Table][K]["Other"], W["with"][K]>
                    : InferOutput<Schema[F[Table][K]["Other"]]>)
            : never
        : never;
    }
  : never;

// https://www.geeksforgeeks.org/typescript/union-type-to-intersection-type-in-typescript/
type UnionToIntersection<U> = (
  U extends object ? (k: U) => void : never
) extends (k: infer I) => void
  ? I
  : never;
