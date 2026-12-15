/* Small local simulation for the UI preview. */
(() => {
  const { questions, categories, critical } = window.thibData;
  const byId = new Map(questions.map(question => [question.id, question]));
  const key = 'thib.prototype.v1';
  const bank = '2025';
  const defaults = () => ({ theme: 'system', questionCount: 50, minutes: 35, criticalCount: 1, reveal: 'immediate' });
  const initial = () => ({ version: 1, bank, settings: defaults(), progress: {}, bookmarks: {}, practice: null, exam: null, results: [] });
  const settingsValid = settings => ['system', 'light', 'dark'].includes(settings?.theme) &&
    ['immediate', 'on_request'].includes(settings.reveal) && validConfig(settings);
  const criticalRange = count => [Math.max(0, count - (questions.length - critical.count)), Math.min(count, critical.count)];
  function validConfig({ questionCount: n, minutes, criticalCount: c } = {}) {
    const [min, max] = criticalRange(n);
    return [n, minutes, c].every(Number.isInteger) && n >= 1 && n <= questions.length &&
      minutes >= 1 && minutes <= 180 && c >= min && c <= max;
  }

  const official = {
    id: 'b-theory-2025', mode: 'official', questionCount: 30, minutes: 20, criticalCount: 1, minimum: 27,
    quotas: [8, 1, 1, 1, 9, 9], source: critical.source.url,
  };

  function officialActive(now = new Date()) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(now);
    const date = ['year', 'month', 'day'].map(type => parts.find(p => p.type === type).value).join('-');
    return date >= '2025-06-01' && date < '2027-03-01';
  }

  function shuffled(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function examDeck(config) {
    const regular = questions.filter(q => !q.isCritical);
    const criticalIds = shuffled(critical.questionIds).slice(0, config.criticalCount);
    const otherIds = config.mode === 'official'
      ? categories.flatMap((c, i) => shuffled(regular.filter(q => q.categoryId === c.id)).slice(0, config.quotas[i]).map(q => q.id))
      : shuffled(regular).slice(0, config.questionCount - config.criticalCount).map(q => q.id);
    return shuffled([...criticalIds, ...otherIds]);
  }

  function validOptions(qid, option) {
    return byId.get(Number(qid))?.options.some(o => o.id === option);
  }

  function recordResult(progress, qid, answer, time) {
    const correct = byId.get(qid).correctAnswerIds.includes(answer);
    const old = progress[qid] ?? { correct: 0, wrong: 0, streak: 0, lastWrong: null };
    progress[qid] = {
      correct: old.correct + Number(correct), wrong: old.wrong + Number(!correct),
      streak: correct ? old.streak + 1 : 0, last: correct ? 'correct' : 'wrong',
      time, lastWrong: correct ? old.lastWrong : time,
    };
    return correct;
  }

  function score(exam, now) {
    const items = exam.ids.map(id => {
      const selected = exam.answers[id] ?? null;
      const question = byId.get(id);
      const outcome = selected === null ? 'unanswered' : question.correctAnswerIds.includes(selected) ? 'correct' : 'wrong';
      return { id, selected, outcome };
    });
    const count = type => items.filter(item => item.outcome === type).length;
    const correct = count('correct');
    const wrong = count('wrong');
    const unanswered = count('unanswered');
    const criticalWrong = items.filter(item => item.outcome === 'wrong' && byId.get(item.id).isCritical);
    const criticalBlank = items.some(item => item.outcome === 'unanswered' && byId.get(item.id).isCritical);
    let verdict = 'practice';
    if (exam.config.mode === 'official') {
      verdict = criticalWrong.length || correct < exam.config.minimum ? 'failed' : criticalBlank ? 'needs_verification' : 'passed';
    }
    const submitted = Math.min(now, exam.expires);
    return { id: exam.id, config: exam.config, items, correct, wrong, unanswered, verdict,
      criticalWrong: criticalWrong.map(item => item.id), submitted, elapsed: Math.max(0, submitted - exam.started),
      timedOut: now >= exam.expires, replay: exam.replay };
  }

  const object = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
  const recordId = id => typeof id === 'string' && /^[a-z0-9-]{1,80}$/.test(id);
  const scopeValid = scope => typeof scope === 'string' && (
    /^(all|critical|wrong|bookmarks|chapter-[1-6])$/.test(scope) || (scope.startsWith('review-') && recordId(scope.slice(7))));
  const deckValid = ids => Array.isArray(ids) && ids.length > 0 && new Set(ids).size === ids.length && ids.every(id => byId.has(id));
  const isCounter = n => Number.isSafeInteger(n) && n >= 0;
  const answerMapValid = (entries, ids) => object(entries) && Object.entries(entries).every(
    ([id, answer]) => ids.includes(Number(id)) && validOptions(id, answer));
  const positionValid = session => isCounter(session.index) && session.index < session.ids.length;
  const configValid = config => object(config) && validConfig(config) && (config.mode === 'random' ||
    (config.mode === 'official' && ['id', 'questionCount', 'minutes', 'criticalCount', 'minimum'].every(k => config[k] === official[k])));
  const examValid = exam => object(exam) && recordId(exam.id) && deckValid(exam.ids) &&
    configValid(exam.config) && exam.config.questionCount === exam.ids.length && positionValid(exam) &&
    answerMapValid(exam.answers, exam.ids) && Array.isArray(exam.review) && exam.review.every(id => exam.ids.includes(id)) &&
    isCounter(exam.started) && exam.expires === exam.started + exam.config.minutes * 60000;
  const resultValid = result => object(result) && recordId(result.id) && configValid(result.config) &&
    Array.isArray(result.items) && deckValid(result.items.map(item => item?.id)) &&
    result.items.length === result.config.questionCount && result.items.every(item =>
      (item.selected === null || validOptions(item.id, item.selected)) &&
      item.outcome === (item.selected === null ? 'unanswered' : byId.get(item.id).correctAnswerIds.includes(item.selected) ? 'correct' : 'wrong')) &&
    ['correct', 'wrong', 'unanswered'].every(outcome => result[outcome] === result.items.filter(i => i.outcome === outcome).length) &&
    ['practice', 'passed', 'failed', 'needs_verification'].includes(result.verdict) &&
    Array.isArray(result.criticalWrong) && result.criticalWrong.every(id => byId.get(id)?.isCritical) &&
    isCounter(result.submitted) && isCounter(result.elapsed);

  function validState(state) {
    return object(state) && state.version === 1 && state.bank === bank && settingsValid(state.settings) &&
      object(state.progress) && Object.entries(state.progress).every(([id, p]) => byId.has(Number(id)) && object(p) &&
        [p.correct, p.wrong, p.streak, p.time].every(isCounter) && p.streak <= p.correct &&
        ['correct', 'wrong'].includes(p.last) && (p.lastWrong === null || isCounter(p.lastWrong))) &&
      object(state.bookmarks) && Object.entries(state.bookmarks).every(([id, date]) => byId.has(Number(id)) && isCounter(date)) &&
      (state.practice === null || (object(state.practice) && scopeValid(state.practice.scope) &&
        deckValid(state.practice.ids) && positionValid(state.practice) && answerMapValid(state.practice.answers, state.practice.ids) &&
        Array.isArray(state.practice.revealed) && state.practice.revealed.every(id => state.practice.ids.includes(id)))) &&
      (state.exam === null || examValid(state.exam)) && Array.isArray(state.results) && state.results.every(resultValid);
  }

  function load() {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return { state: initial() };
      const state = JSON.parse(raw);
      if (validState(state)) return { state };
      return { state: initial(), error: 'Bản lưu cũ không tương thích. Có thể đặt lại hoặc nhập bản sao hợp lệ.', blocked: true };
    } catch {
      return { state: initial(), error: 'Không đọc được bản lưu. Trình duyệt có thể đang chặn lưu trữ.', blocked: true };
    }
  }

  window.thibLearning = { byId, key, initial, official, officialActive, criticalRange, validConfig, shuffled, examDeck, recordResult, score, validState, load };
})();

