const tg = window.Telegram ? window.Telegram.WebApp : null;

if (tg) {
  tg.ready();
  tg.expand();
  try {
    if (tg.setHeaderColor) tg.setHeaderColor('#2E6F95');
    if (tg.setBackgroundColor) tg.setBackgroundColor('#FBF6EC');
  } catch (e) {}
}

function getTelegramName() {
  if (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) {
    const u = tg.initDataUnsafe.user;
    return [u.first_name, u.last_name].filter(Boolean).join(' ').trim();
  }
  return '';
}

const screens = {
  menu: document.getElementById('screen-menu'),
  departments: document.getElementById('screen-departments'),
  name: document.getElementById('screen-name'),
  rules: document.getElementById('screen-rules'),
  about: document.getElementById('screen-about'),
  quiz: document.getElementById('screen-quiz'),
  result: document.getElementById('screen-result'),
};

function showScreen(name) {
  Object.values(screens).forEach(s => s.classList.add('hidden'));
  screens[name].classList.remove('hidden');
  window.scrollTo(0, 0);
}

document.getElementById('question-count').textContent =
  `Питань завантажено: ${QUESTIONS.length}`;
document.getElementById('dept-count-medchem').textContent = QUESTIONS.length;

document.getElementById('btn-rules').addEventListener('click', () => showScreen('rules'));
document.getElementById('back-from-rules').addEventListener('click', () => showScreen('menu'));

document.getElementById('btn-about').addEventListener('click', () => showScreen('about'));
document.getElementById('back-from-about').addEventListener('click', () => showScreen('menu'));

document.getElementById('btn-menu').addEventListener('click', () => showScreen('menu'));
document.getElementById('btn-restart').addEventListener('click', () => startQuiz());

document.getElementById('btn-play').addEventListener('click', () => showScreen('departments'));
document.getElementById('back-from-departments').addEventListener('click', () => showScreen('menu'));

document.querySelectorAll('.dept-card[data-dept]').forEach(card => {
  card.addEventListener('click', () => {
    if (card.dataset.dept === 'medchem') {
      const tgName = getTelegramName();
      if (tgName) document.getElementById('name-input').value = tgName;
      showScreen('name');
    }
  });
});

document.getElementById('back-from-name').addEventListener('click', () => showScreen('departments'));

let playerName = '';
const nameInput = document.getElementById('name-input');

document.getElementById('btn-name-continue').addEventListener('click', () => {
  playerName = nameInput.value.trim() || 'Анонім';
  startQuiz();
});
nameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.getElementById('btn-name-continue').click();
});

let order = [];
let current = 0;
let score = 0;

function shuffledIndices(n) {
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function startQuiz() {
  if (!QUESTIONS.length) return;
  order = shuffledIndices(QUESTIONS.length);
  current = 0;
  score = 0;
  showScreen('quiz');
  renderQuestion();
}

function renderQuestion() {
  const q = QUESTIONS[order[current]];
  document.getElementById('quiz-progress').textContent =
    `Питання ${current + 1} з ${order.length}`;
  document.getElementById('quiz-score').textContent = `Бали: ${score}`;
  document.getElementById('quiz-image').src = q.image;
  document.getElementById('quiz-question').textContent = q.question;
  document.getElementById('quiz-feedback').textContent = '';
  document.getElementById('quiz-next').classList.add('hidden');

  const optsWrap = document.getElementById('quiz-options');
  optsWrap.innerHTML = '';
  q.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.textContent = opt;
    btn.addEventListener('click', () => selectAnswer(i, q));
    optsWrap.appendChild(btn);
  });
}

function selectAnswer(i, q) {
  const buttons = document.querySelectorAll('#quiz-options button');
  buttons.forEach(b => b.disabled = true);

  if (i === q.correct) {
    score++;
    buttons[i].classList.add('correct');
    document.getElementById('quiz-feedback').textContent = 'Правильно! ' + (q.joke || '');
  } else {
    buttons[i].classList.add('wrong');
    buttons[q.correct].classList.add('correct');
    document.getElementById('quiz-feedback').textContent = 'Мимо. ' + (q.joke || '');
  }
  document.getElementById('quiz-score').textContent = `Бали: ${score}`;
  document.getElementById('quiz-next').classList.remove('hidden');
}

document.getElementById('quiz-next').addEventListener('click', () => {
  current++;
  if (current >= order.length) {
    finishQuiz();
  } else {
    renderQuestion();
  }
});

function finishQuiz() {
  showScreen('result');
  document.getElementById('result-name').textContent = playerName;
  document.getElementById('result-score').textContent = `${score} з ${order.length}`;
  const ratio = score / order.length;
  let comment, title;
  if (ratio === 1) {
    comment = 'Ідеально. Або ти геній анатомії, або пощастило з кожним кліком.';
    title = '🏆 Магістр рандому';
  } else if (ratio >= 0.7) {
    comment = 'Непогано — на пересдачу точно не підеш.';
    title = '🎓 Відмінник вгадайки';
  } else if (ratio >= 0.4) {
    comment = 'Середньо. Час трохи повторити конспекти.';
    title = '📘 Твердий хорошист';
  } else {
    comment = 'Ну... хоча б було весело.';
    title = '🙈 Ще не готовий до сесії';
  }
  document.getElementById('result-comment').textContent = comment;
  document.getElementById('result-title').textContent = title;
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
