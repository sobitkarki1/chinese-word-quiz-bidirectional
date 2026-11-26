import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { filterWords, makeQuestion } from './quiz.js';

const vocabulary = JSON.parse(readFileSync(new URL('./vocabulary.json', import.meta.url), 'utf8'));

const words = [
  { word: '爱', meaning: 'to love', level: 1 },
  { word: '八', meaning: 'eight', level: 1 },
  { word: '爸爸', meaning: 'father', level: 1 },
  { word: '杯子', meaning: 'cup', level: 2 },
  { word: '北京', meaning: 'Beijing', level: 3 },
  { word: '不客气', meaning: 'you are welcome', level: 3 },
];

test('filters words by an inclusive HSK level range', () => {
  assert.deepEqual(filterWords(words, 2, 3).map((word) => word.word), [
    '杯子',
    '北京',
    '不客气',
  ]);
});

test('rejects invalid level ranges', () => {
  assert.throws(() => filterWords(words, 3, 1), RangeError);
});

test('creates six distinct Chinese choices for an English prompt', () => {
  const question = makeQuestion(words, 'english-to-chinese', words[0]);

  assert.equal(question.prompt, 'to love');
  assert.equal(question.choices.length, 6);
  assert.equal(new Set(question.choices.map((choice) => choice.text)).size, 6);
  assert.equal(question.choices.filter((choice) => choice.isCorrect).length, 1);
  assert.ok(question.choices.some((choice) => choice.text === '爱' && choice.isCorrect));
});

test('creates six distinct English choices for a Chinese prompt', () => {
  const question = makeQuestion(words, 'chinese-to-english', words[0]);

  assert.equal(question.prompt, '爱');
  assert.equal(question.choices.length, 6);
  assert.equal(new Set(question.choices.map((choice) => choice.text)).size, 6);
  assert.ok(question.choices.some((choice) => choice.text === 'to love' && choice.isCorrect));
});

test('rejects a vocabulary pool without six distinct answers', () => {
  assert.throws(
    () => makeQuestion(words.slice(0, 5), 'english-to-chinese', words[0]),
    RangeError,
  );
});

test('bundled vocabulary has learner-friendly glosses for variant-only entries', () => {
  const expectedMeanings = new Map([
    ['个', 'general measure word'],
    ['怎么', 'how'],
    ['关系', 'relationship'],
    ['复习', 'to review'],
    ['为', 'for'],
  ]);

  for (const [word, meaning] of expectedMeanings) {
    assert.equal(vocabulary.find((entry) => entry.word === word)?.meaning, meaning);
  }

  assert.ok(vocabulary.every((word) => !/variant of/i.test(word.meaning)));
});

test('bundled old HSK vocabulary makes six-choice questions in both directions', () => {
  assert.ok(vocabulary.length >= 590);
  assert.equal(new Set(vocabulary.map((word) => word.word)).size, vocabulary.length);
  assert.ok(vocabulary.every((word) => word.pinyin && word.meaning && word.level >= 1 && word.level <= 3));

  for (const word of vocabulary) {
    for (const direction of ['english-to-chinese', 'chinese-to-english']) {
      const question = makeQuestion(vocabulary, direction, word, 6);
      assert.equal(question.choices.length, 6);
      assert.equal(question.choices.filter((choice) => choice.isCorrect).length, 1);
      assert.equal(new Set(question.choices.map((choice) => choice.text.toLowerCase())).size, 6);
    }
  }
});
