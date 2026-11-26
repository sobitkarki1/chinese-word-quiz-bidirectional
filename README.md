# Little Chinese

A tiny, offline-friendly multiple-choice vocabulary quiz for the **old HSK (2.0) levels 1–3**. Each round asks ten questions, with six choices per question and a mix of English-to-Chinese and Chinese-to-English prompts.

## Run it

Open the project folder in VS Code and start a local static server, for example:

```powershell
python -m http.server 8000
```

Then visit `http://localhost:8000`. The app uses no build step or runtime dependencies.

## Tweak the quiz

Edit the constants at the top of [`config.js`](./config.js):

- `MIN_HSK_LEVEL` and `MAX_HSK_LEVEL` select an inclusive old-HSK level range.
- `QUESTION_DIRECTION` can be `english-to-chinese`, `chinese-to-english`, or `both`.
- `ANSWER_CHOICE_COUNT` sets the number of answer choices per question.
- `QUESTIONS_PER_SESSION` sets the number of questions in a round.
- `SHOW_PINYIN_IN_CHOICES` and `SHOW_PINYIN_AFTER_ANSWER` control when pinyin appears.

The bundled vocabulary comes from [clem109/hsk-vocabulary](https://github.com/clem109/hsk-vocabulary), which credits [gigacool/hanyu-shuiping-kaoshi](https://github.com/gigacool/hanyu-shuiping-kaoshi) as its source. Its three old-HSK source files contain 599 entries; repeated Hanzi entries are combined, leaving 595 distinct vocabulary entries. The source project's MIT license is included in [`data/LICENSE`](./data/LICENSE).

Variant-only source glosses are normalized into concise, learner-friendly English meanings in the bundled list.
