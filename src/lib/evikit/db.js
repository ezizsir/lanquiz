import { getMetadata, metadata } from "valibot";

/** @type {import('./db-generic.js').FlattenFunction} */
export function flatten(relations) {
  return /** @type {any} */ (
    Object.fromEntries(
      Object.entries(relations).map(([Self, self]) => [
        Self,
        Object.fromEntries(
          Object.values(self)
            .map((own) =>
              Object.values(own).map((other) =>
                Object.values(other).map((its) => [its.name, its])
              )
            )
            .flat()
            .flat()
        )
      ])
    )
  );
}

export function primary() {
  return metadata({ primary: true });
}

/** @type {import('./db-generic.js').ReferencesFunction} */
export function references(references, key) {
  return metadata({ key: references.entries[key], references });
}

/** @type {import('./db-generic.js').RelationsFunction} */
export function relations(schema) {
  return /** @type {any} */ (
    Object.fromEntries(
      Object.entries(/** @type {any} */ (schema)).map(([Self, self]) => [
        Self,
        Object.fromEntries(
          Object.entries(self.entries)
            .map(([Own, own]) => [
              Own,
              Object.fromEntries(
                Object.entries(/** @type {any} */ (schema))
                  .map(([Other, other]) => [
                    Other,
                    Object.fromEntries(
                      Object.entries(other.entries)
                        .map(([Its, its]) => {
                          const ownMetadata =
                            /** @type {{ key?: string, references: any }} */ (
                              getMetadata(own)
                            );

                          const itsMetadata =
                            /** @type {{ key?: string, references: any }} */ (
                              getMetadata(its)
                            );
                          return [
                            Its,
                            ownMetadata.key == its &&
                            other == ownMetadata.references
                              ? {
                                  Its: Its,
                                  name: rewrite(Self, Own, Other, Its),
                                  Other: Other,
                                  Own: Own,
                                  type: "references"
                                }
                              : itsMetadata.key == own &&
                                  self == itsMetadata.references
                                ? {
                                    Its: Its,
                                    name: rewrite(Self, Own, Other, Its),
                                    Other: Other,
                                    Own: Own,
                                    type: "referencedBy"
                                  }
                                : undefined
                          ];
                        })
                        .filter(([, maybeUndefined]) => maybeUndefined)
                    )
                  ])
                  .filter(([, maybeRecordUndefined]) =>
                    Object.values(maybeRecordUndefined).some((value) => value)
                  )
              )
            ])
            .filter(([, maybeRecordUndefined]) =>
              Object.values(maybeRecordUndefined).some((value) => value)
            )
        )
      ])
    )
  );
}

/** @param {string} input */
function capitalize(input) {
  return `${input[0]?.toUpperCase()}${input.slice(1)}`;
}

/**
 * @param {string} Self
 * @param {string} Own
 * @param {string} Other
 * @param {string} Its
 */
function rewrite(Self, Own, Other, Its) {
  return Its == `${uncapitalize(Self)}${capitalize(Own)}`
    ? Other
    : // Question.quizId, Quiz.id -> Question.Quiz.
      Own == `${uncapitalize(Other)}${capitalize(Its)}`
      ? Other
      : // Quiz.coverId, Image.id -> Quiz.cover.
        Own.endsWith(capitalize(Its))
        ? Own.slice(0, -Its.length)
        : // Image.id, Quiz.coverId -> Image.CoverQuiz.
          Its.endsWith(capitalize(Own))
          ? `${capitalize(Its.slice(0, -Own.length))}${Other}`
          : undefined;
}

/** @param {string} input */
function uncapitalize(input) {
  return `${input[0]?.toLowerCase()}${input.slice(1)}`;
}
