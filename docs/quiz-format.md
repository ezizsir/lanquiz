# Lanquiz quiz file format

Give this whole file to an AI assistant, ask for a quiz on your topic, then save
its reply as a `.json` file and import it on the **Import** page of Lanquiz
("Import from a quiz file"), or paste the JSON into the box there.

## Rules

The reply must be **one JSON object** with this shape:

- `title` — required string, 1–120 characters.
- `description` — optional short line of plain text (`""` is fine).
- `author` — optional string of Latin letters and digits starting with a letter
  (for example `"teacher"`). Defaults to `"ai"`.
- `questions` — required array with 1–50 question objects.

Each question object:

- `question` — required non-empty string. Keep it short; about 120 characters
  fits the screen best. HTML `<b>...</b>` and `<i>...</i>` are kept, all other
  markup is stripped.
- `choices` — optional array of 0–4 answers, each
  `{ "answer": "text", "correct": true | false }`.
  - Use two choices for true/false questions.
  - Mark at least one choice as correct when there are choices.
  - `correct` defaults to `false`. `<b>` and `<i>` are allowed in answers.
  - Omit `choices` (or use `[]`) together with `image` for an image-only slide:
    the photo is shown for `time` seconds and then the host moves on.
- `time` — seconds the question stays on screen: exactly one of `10`, `20`,
  `60`, `120`. Defaults to `20`.
- `image` — optional absolute `http://` or `https://` URL of one image file
  (JPEG, PNG, WebP or GIF, at most 5 MB). Lanquiz downloads it while importing.
- `imageAlt` — optional short description of the image for visually impaired
  players. Defaults to the question text; strongly recommended with `image`.

Notes on images:

- Only include `image` if you are confident the URL is a direct, public image
  file. A reliable pattern is a Wikimedia Commons `Special:FilePath` link:
  `https://commons.wikimedia.org/wiki/Special:FilePath/FILENAME.jpg?width=800`
- Do not invent image URLs. If unsure, omit `image` — the teacher can upload a
  local photo later in the Lanquiz editor (Edit -> Photo).
- If an image URL cannot be loaded, that question is imported without the image;
  the rest of the quiz is unaffected.

Output only the JSON object: no comments, no trailing commas, no extra keys.
Markdown code fences around the JSON are tolerated.

## Example

```json
{
  "title": "Solar System Warm-Up",
  "description": "Four quick questions about the planets",
  "author": "teacher",
  "questions": [
    {
      "question": "Which planet is known as the <b>Red Planet</b>?",
      "time": 20,
      "choices": [
        { "answer": "Mars", "correct": true },
        { "answer": "Venus", "correct": false },
        { "answer": "Jupiter", "correct": false },
        { "answer": "Mercury", "correct": false }
      ]
    },
    {
      "question": "Which planet is the largest in our Solar System?",
      "time": 20,
      "image": "https://commons.wikimedia.org/wiki/Special:FilePath/Jupiter_and_its_shrunken_Great_Red_Spot.jpg?width=800",
      "imageAlt": "Jupiter and its Great Red Spot seen from space",
      "choices": [
        { "answer": "Jupiter", "correct": true },
        { "answer": "Saturn", "correct": false },
        { "answer": "Neptune", "correct": false },
        { "answer": "Earth", "correct": false }
      ]
    },
    {
      "question": "The Sun is a star.",
      "time": 10,
      "choices": [
        { "answer": "True", "correct": true },
        { "answer": "False", "correct": false }
      ]
    },
    {
      "question": "Saturn is famous for its rings.",
      "time": 10,
      "image": "https://commons.wikimedia.org/wiki/Special:FilePath/Saturn_during_Equinox.jpg?width=800",
      "imageAlt": "Saturn during its equinox, its rings seen almost edge-on"
    }
  ]
}
```

The same quiz is available as an importable file in
[`sample-quiz.json`](sample-quiz.json).

## Prompt to give the AI assistant

> Using the Lanquiz quiz file format above, write a quiz about TOPIC for
> AUDIENCE. NUM_QUESTIONS questions, mostly multiple choice with 4 answers,
> one true/false question. Reply with the JSON only.
