export function filterWords(words, minLevel, maxLevel) {
  if (!Number.isInteger(minLevel) || !Number.isInteger(maxLevel) || minLevel > maxLevel) {
    throw new RangeError('The HSK level range must be a valid ascending pair of integers.');
  }

  return words.filter((word) => word.level >= minLevel && word.level <= maxLevel);
}

export function shuffle(items, random = Math.random) {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled;
}

export function makeQuestion(words, direction, targetWord, choiceCount = 6) {
  if (direction !== 'english-to-chinese' && direction !== 'chinese-to-english') {
    throw new RangeError(`Unsupported question direction: ${direction}`);
  }

  if (!Number.isInteger(choiceCount) || choiceCount < 2) {
    throw new RangeError('The answer choice count must be an integer of at least two.');
  }

  const answerFor = direction === 'english-to-chinese'
    ? (word) => word.word
    : (word) => word.meaning;
  const promptFor = direction === 'english-to-chinese'
    ? (word) => word.meaning
    : (word) => word.word;
  const target = targetWord ?? shuffle(words)[0];

  if (!target || !words.some((word) => word.word === target.word)) {
    throw new RangeError('A question needs a target word from the vocabulary list.');
  }

  const correctAnswer = answerFor(target);
  const normalizedAnswer = correctAnswer.trim().toLowerCase();
  const distractors = [];
  const seenAnswers = new Set([normalizedAnswer]);

  for (const candidate of shuffle(words)) {
    if (candidate.word === target.word) {
      continue;
    }

    const text = answerFor(candidate);
    const normalized = text.trim().toLowerCase();

    if (!seenAnswers.has(normalized)) {
      seenAnswers.add(normalized);
      distractors.push({ text, isCorrect: false });
    }

    if (distractors.length === choiceCount - 1) {
      break;
    }
  }

  if (distractors.length < choiceCount - 1) {
    throw new RangeError(`At least ${choiceCount} distinct answers are needed to make a question.`);
  }

  return {
    direction,
    target,
    prompt: promptFor(target),
    answer: correctAnswer,
    choices: shuffle([{ text: correctAnswer, isCorrect: true }, ...distractors]),
  };
}
