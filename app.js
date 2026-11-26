import { CONFIG } from './config.js';
import { filterWords, makeQuestion, shuffle } from './quiz.js';

const elements = {
  choices: document.querySelector('#choices'),
  error: document.querySelector('#error-message'),
  feedback: document.querySelector('#feedback'),
  finalScore: document.querySelector('#final-score'),
  finished: document.querySelector('#finished'),
  next: document.querySelector('#next-button'),
  levelLabel: document.querySelector('#level-label'),
  progressRow: document.querySelector('#progress-row'),
  progressCopy: document.querySelector('#progress-copy'),
  progressFill: document.querySelector('#progress-fill'),
  progressTrack: document.querySelector('#progress-track'),
  promptLabel: document.querySelector('#prompt-label'),
  question: document.querySelector('#question'),
  questionArea: document.querySelector('#question-area'),
  questionHint: document.querySelector('#question-hint'),
  restart: document.querySelector('#restart-button'),
  score: document.querySelector('#score'),
  vocabularyCount: document.querySelector('#vocabulary-count'),
};

let vocabulary = [];
let questionDeck = [];
let questionNumber = 0;
let score = 0;
let currentQuestion;
let answered = false;
let sessionLength = 0;

function showPinyin(word) {
  if (!CONFIG.SHOW_PINYIN_AFTER_ANSWER || !word.pinyin) {
    return;
  }

  const pinyin = document.createElement('span');
  pinyin.className = 'answer-pinyin';
  pinyin.textContent = word.pinyin;
  pinyin.lang = 'zh-Latn';
  elements.feedback.append(pinyin);
}

function showFeedback(isCorrect) {
  const status = document.createElement('p');
  status.className = isCorrect ? 'feedback-status is-correct' : 'feedback-status is-incorrect';
  status.textContent = isCorrect ? 'That’s right!' : 'Not quite — the answer is:';
  elements.feedback.replaceChildren(status);

  const answer = document.createElement('p');
  answer.className = 'feedback-answer';
  answer.textContent = currentQuestion.target.word;
  answer.lang = 'zh';
  elements.feedback.append(answer);
  showPinyin(currentQuestion.target);

  const meaning = document.createElement('p');
  meaning.className = 'feedback-meaning';
  meaning.textContent = currentQuestion.target.meaning;
  elements.feedback.append(meaning);
  elements.feedback.hidden = false;
}

function answerQuestion(choice, button) {
  if (answered) {
    return;
  }

  answered = true;
  const isCorrect = choice.isCorrect;

  if (isCorrect) {
    score += 1;
    elements.score.textContent = String(score);
  }

  for (const answerButton of elements.choices.querySelectorAll('button')) {
    answerButton.disabled = true;
  }

  button.classList.add(isCorrect ? 'is-correct' : 'is-incorrect');

  if (!isCorrect) {
    const correctChoice = [...elements.choices.querySelectorAll('button')]
      .find((answerButton) => answerButton.dataset.correct === 'true');
    correctChoice?.classList.add('is-correct');
  }

  showFeedback(isCorrect);
  elements.next.hidden = false;
  elements.next.focus();
}

function renderQuestion() {
  answered = false;
  const target = questionDeck[questionNumber];
  const direction = CONFIG.QUESTION_DIRECTION === 'both'
    ? (Math.random() < 0.5 ? 'english-to-chinese' : 'chinese-to-english')
    : CONFIG.QUESTION_DIRECTION;
  currentQuestion = makeQuestion(vocabulary, direction, target, CONFIG.ANSWER_CHOICE_COUNT);

  elements.promptLabel.textContent = direction === 'chinese-to-english'
    ? 'WHAT DOES THIS MEAN?'
    : 'WHICH CHINESE WORD MEANS THIS?';
  elements.question.textContent = currentQuestion.prompt;
  elements.question.lang = direction === 'chinese-to-english' ? 'zh' : 'en';
  elements.questionHint.textContent = direction === 'chinese-to-english'
    ? 'Choose the best English meaning'
    : 'Choose the matching Chinese word';
  elements.feedback.hidden = true;
  elements.next.hidden = true;
  elements.progressCopy.textContent = `${questionNumber + 1} / ${sessionLength}`;
  elements.progressTrack.setAttribute('aria-valuemax', String(sessionLength));
  elements.progressTrack.setAttribute('aria-valuenow', String(questionNumber));
  elements.progressFill.style.width = `${(questionNumber / sessionLength) * 100}%`;
  elements.choices.replaceChildren();

  for (const choice of currentQuestion.choices) {
    const button = document.createElement('button');
    button.className = 'choice-button';
    button.type = 'button';
    button.dataset.correct = String(choice.isCorrect);
    button.lang = direction === 'english-to-chinese' ? 'zh' : 'en';

    if (direction === 'english-to-chinese' && CONFIG.SHOW_PINYIN_IN_CHOICES) {
      const chinese = document.createElement('span');
      chinese.textContent = choice.text;
      chinese.lang = 'zh';
      button.append(chinese);

      const matchingWord = vocabulary.find((word) => word.word === choice.text);
      if (matchingWord?.pinyin) {
        const pinyin = document.createElement('span');
        pinyin.className = 'choice-pinyin';
        pinyin.textContent = matchingWord.pinyin;
        pinyin.lang = 'zh-Latn';
        button.append(pinyin);
      }
    } else {
      button.textContent = choice.text;
    }

    button.addEventListener('click', () => answerQuestion(choice, button));
    elements.choices.append(button);
  }
}

function startSession() {
  if (!Number.isInteger(CONFIG.QUESTIONS_PER_SESSION) || CONFIG.QUESTIONS_PER_SESSION < 1) {
    throw new RangeError('QUESTIONS_PER_SESSION must be a positive integer.');
  }

  questionDeck = shuffle(vocabulary).slice(0, CONFIG.QUESTIONS_PER_SESSION);
  sessionLength = questionDeck.length;
  questionNumber = 0;
  score = 0;
  elements.score.textContent = '0';
  elements.finished.hidden = true;
  elements.choices.hidden = false;
  elements.questionArea.hidden = false;
  elements.progressRow.hidden = false;
  elements.progressTrack.hidden = false;
  elements.progressCopy.hidden = false;
  renderQuestion();
}

function advanceQuestion() {
  questionNumber += 1;

  if (questionNumber >= sessionLength) {
    elements.choices.hidden = true;
    elements.feedback.hidden = true;
    elements.next.hidden = true;
    elements.questionArea.hidden = true;
    elements.progressRow.hidden = true;
    elements.progressFill.style.width = '100%';
    elements.progressTrack.setAttribute('aria-valuenow', String(sessionLength));
    elements.progressCopy.textContent = `${sessionLength} / ${sessionLength}`;
    elements.finalScore.textContent = `You got ${score} out of ${sessionLength} right.`;
    elements.finished.hidden = false;
    elements.restart.focus();
    return;
  }

  renderQuestion();
}

elements.next.addEventListener('click', advanceQuestion);
elements.restart.addEventListener('click', startSession);

async function loadVocabulary() {
  const response = await fetch('./vocabulary.json');
  if (!response.ok) {
    throw new Error(`Could not load vocabulary (HTTP ${response.status}).`);
  }

  const allWords = await response.json();
  vocabulary = filterWords(allWords, CONFIG.MIN_HSK_LEVEL, CONFIG.MAX_HSK_LEVEL);
  if (vocabulary.length < CONFIG.ANSWER_CHOICE_COUNT) {
    throw new Error(`The selected HSK range needs at least ${CONFIG.ANSWER_CHOICE_COUNT} vocabulary entries.`);
  }

  const levelLabel = CONFIG.MIN_HSK_LEVEL === CONFIG.MAX_HSK_LEVEL
    ? `LEVEL ${CONFIG.MIN_HSK_LEVEL}`
    : `LEVELS ${CONFIG.MIN_HSK_LEVEL}–${CONFIG.MAX_HSK_LEVEL}`;
  elements.levelLabel.textContent = `OLD HSK · ${levelLabel}`;
  elements.vocabularyCount.textContent = `${vocabulary.length} words ready to practise`;
  startSession();
}

loadVocabulary().catch((error) => {
  elements.error.textContent = `The quiz could not start: ${error.message}`;
  elements.error.hidden = false;
  elements.choices.hidden = true;
  elements.progressTrack.hidden = true;
  elements.progressCopy.hidden = true;
});
