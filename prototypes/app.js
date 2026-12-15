(() => {
  'use strict';
  const { questions, categories, critical, imageLabels } = window.thibData;
  const learning = window.thibLearning;
  const { byId, official } = learning;
  const app = document.querySelector('#app');
  const dialog = document.querySelector('#dialog');
  const notice = document.querySelector('#notice');
  const system = matchMedia('(prefers-color-scheme: dark)');
  const loaded = learning.load();
  let state = loaded.state;
  let storageBlocked = Boolean(loaded.blocked);
  let compact = false;
  let noticeTimer;
  let practiceDraft = null;
  let listState;
  let openedAnswers = new Set();
  let lastTimerBand = null;
  let dialogAction;
  let returnFocus;
  let actionTrigger;
  let route = readRoute();

  // Local outline icons. Production components use Lucide.
  const shapes = {
    home: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 21v-7h6v7"/>',
    road: '<path d="m4 21 4-18m12 18L16 3M12 4v3m0 4v3m0 4v3"/>',
    book: '<path d="M4 19V5a2 2 0 0 1 2-2h14v18H6a2 2 0 1 1 0-4h14M8 7h8m-8 4h6"/>',
    practice: '<path d="m13 5 6 6M4 20l4-.8L20 7l-4-4L4.8 15z"/>',
    shuffle: '<path d="M3 6h3l12 12h3m-4-4 4 4-4 4M3 18h3l4-4m4-4 4-4h3m-4-4 4 4-4 4"/>',
    shield: '<path d="m12 22 6-4a5 5 0 0 0 2-4V5l-8-3-8 3v9a5 5 0 0 0 2 4z"/><path d="m9 12 2 2 4-4"/>',
    alert: '<path d="M10.3 4.8a2 2 0 0 1 3.4 0l7.9 13.1A2 2 0 0 1 20 21H4a2 2 0 0 1-1.6-3.1zM12 9v4m0 4h.01"/>',
    wrong: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>',
    bookmark: '<path d="M6 4h12v17l-6-4-6 4z"/>',
    history: '<path d="M3 11a9 9 0 1 1 2.7 7M3 5v6h6m3-4v5l3 2"/>',
    chart: '<path d="M4 4v16h16M8 15l4-4 4 2 4-6"/>',
    settings: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="currentColor"/><circle cx="16" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/>',
    next: '<path d="m9 18 6-6-6-6"/>', previous: '<path d="m15 18-6-6 6-6"/>',
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>', check: '<path d="m4 12 5 5L20 6"/>',
    flag: '<path d="M5 22V4m0 1c6-5 10 4 15 0v10c-5 4-9-5-15 0"/>',
    moon: '<path d="M20 15A8.5 8.5 0 0 1 9 4a8.5 8.5 0 1 0 11 11z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M19 5l-1 1M6 18l-1 1"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6m3 3 2 2"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    zoom: '<circle cx="10" cy="10" r="5"/><path d="m14 14 6 6m-10-8V8m-2 2h4"/>',
    search: '<circle cx="10" cy="10" r="5"/><path d="m14 14 6 6"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  };
  const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name] ?? shapes.book}</svg>`;
  const safe = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const number = value => new Intl.NumberFormat('vi-VN').format(value);
  const formatDate = time => new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(time);
  const percent = (value, total) => total ? Math.round(value * 100 / total) : 0;
  const labelByMode = config => config.mode === 'official' ? 'Thi thử hạng B' : 'Đề luyện tập';
  const base = path => `#${path}`;
  const chapter = id => categories.find(item => item.id === id);
  const timestamp = () => Date.now();
  const normalize = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd').trim().replace(/\s+/g, ' ');
  const chaptersShort = ['Quy tắc giao thông', 'Văn hóa giao thông', 'Kỹ thuật lái xe', 'Cấu tạo và sửa chữa', 'Báo hiệu đường bộ', 'Sa hình và tình huống'];
  const groupNames = { all: 'Toàn bộ câu hỏi', critical: 'Câu điểm liệt', wrong: 'Câu trả lời sai', bookmarks: 'Câu đã đánh dấu', review: 'Câu sai trong bài thi' };

  const nav = [
    ['Tổng quan', [['/', 'home', 'Trang chủ']]],
    ['Học tập', [['/questions', 'book', 'Ngân hàng câu hỏi'], ['/practice', 'practice', 'Ôn tập'],
      ['/critical-questions', 'alert', 'Câu điểm liệt'], ['/wrong-questions', 'wrong', 'Câu trả lời sai'], ['/bookmarks', 'bookmark', 'Đánh dấu']]],
    ['Thi thử', [['/exam/random', 'shuffle', 'Đề ngẫu nhiên'], ['/exam/official', 'shield', 'Thi thử hạng B'], ['/history', 'history', 'Lịch sử thi']]],
    ['Cá nhân', [['/statistics', 'chart', 'Thống kê'], ['/settings', 'settings', 'Cài đặt']]],
  ];
  const routes = nav.flatMap(([, links]) => links);

  function readRoute() {
    const [path = '/', query = ''] = location.hash.slice(1).split('?');
    return { path: path.startsWith('/') ? path : '/', params: new URLSearchParams(query) };
  }

  function figures(question) {
    if (!question.images.length) return '';
    return `<div class="figures">${question.images.map((path, i) => {
      const label = imageLabels[path];
      const description = `Ảnh ${label ?? (i + 1)} của câu ${question.id}`;
      return `<figure><button type="button" data-action="image" data-id="${question.id}" data-index="${i}" aria-label="Phóng to ${description.toLowerCase()}" aria-haspopup="dialog"><img src="../${safe(path)}" alt="${description}" loading="lazy"></button>${label ? `<figcaption>Biển ${safe(label)}</figcaption>` : ''}</figure>`;
    }).join('')}</div>`;
  }

  function optionRows(question, { selectable = false, selected = null, reveal = false, disabled = false } = {}) {
    return `<div class="options">${question.options.map(option => {
      const chosen = option.id === selected;
      const correct = reveal && question.correctAnswerIds.includes(option.id);
      const wrong = reveal && chosen && !correct;
      const style = correct ? 'good' : wrong ? 'bad' : chosen ? 'selected' : '';
      const status = correct ? badge('Đáp án đúng', 'good', 'check') : wrong ? badge('Bạn chọn · Sai', 'bad', 'wrong') :
        chosen && !selectable ? badge('Bạn chọn', 'info', 'check') : '';
      const text = `<span><strong>${option.id}.</strong> ${safe(option.text)} ${status}</span>`;
      return selectable
        ? `<label class="option ${style}"><input type="radio" name="answer" value="${option.id}" data-answer ${chosen ? 'checked' : ''} ${disabled ? 'disabled' : ''}>${text}</label>`
        : `<div class="option ${style}">${text}</div>`;
    }).join('')}</div>`;
  }

  function bookmarkButton(id) {
    const saved = Boolean(state.bookmarks[id]);
    return iconButton('bookmark', saved ? `Bỏ đánh dấu câu ${id}` : `Đánh dấu câu ${id}`, 'bookmark', `data-id="${id}" aria-pressed="${saved}"`);
  }

  function listCard(q, mode) {
    const p = state.progress[q.id];
    const opened = openedAnswers.has(q.id);
    const proficiency = !p ? badge('Chưa học') : p.streak >= 2 ? badge('Đã nắm vững', 'good', 'check') : badge('Đang học', 'info', 'practice');
    return `<article class="card question-card" id="question-${q.id}"><div class="row spread">
      <div class="row">${badge('Câu ' + q.id, 'info')}${badge('Chương ' + q.categoryId)}${q.isCritical ? badge('Điểm liệt', 'warn', 'alert') : ''}
      ${mode === 'critical' ? proficiency : ''}</div>${bookmarkButton(q.id)}</div>
      <h2>${safe(q.question)}</h2>${figures(q)}
      ${mode === 'wrong' && p ? `<p class="muted small">Sai ${p.wrong} lần · Lần gần nhất ${p.last === 'correct' ? 'đúng' : 'sai'} · ${formatDate(p.time)}</p>` : ''}
      ${optionRows(q, { reveal: opened })}<div class="row">${action('reveal-list', opened ? 'Ẩn đáp án' : 'Xem đáp án', opened ? 'close' : 'check', 'secondary', `data-id="${q.id}" aria-pressed="${opened}"`)}</div></article>`;
  }

  function selectField(name, label, options, current) {
    return `<label class="field">${label}<select name="${name}">${options.map(([value, title]) =>
      `<option value="${safe(value)}"${String(value) === String(current) ? ' selected' : ''}>${safe(title)}</option>`).join('')}</select></label>`;
  }
  function wrongPool() {
    return questions.filter(q => state.progress[q.id]?.wrong > 0).sort((a, b) => {
      const p = state.progress[a.id], q = state.progress[b.id];
      return Number(q.last === 'wrong') - Number(p.last === 'wrong') || q.wrong - p.wrong || q.lastWrong - p.lastWrong || a.id - b.id;
    });
  }
  function scopePool(scope) {
    if (scope === 'critical') return questions.filter(q => q.isCritical);
    if (scope === 'wrong') return wrongPool();
    if (scope === 'bookmarks') return questions.filter(q => state.bookmarks[q.id]);
    if (scope.startsWith('chapter-')) return questions.filter(q => q.categoryId === Number(scope.slice(8)));
    if (scope.startsWith('review-')) return (state.results.find(r => `review-${r.id}` === scope)?.items ?? []).filter(i => i.outcome === 'wrong').map(i => byId.get(i.id));
    return questions;
  }
  function filterQuestions() {
    const { mode, q, category, criticalOnly, studied } = listState;
    const query = normalize(q);
    const numeric = query.match(/^(?:cau\s*)?(\d+)$/);
    const currentId = route.params.get('questionId');
    return (mode === 'bank' ? questions : scopePool(mode)).filter(item =>
      (!currentId || item.id === Number(currentId)) &&
      (!query || (numeric ? item.id === Number(numeric[1]) : normalize(item.question).includes(query))) &&
      (!category || item.categoryId === Number(category)) &&
      (!criticalOnly || item.isCritical === (criticalOnly === 'yes')) &&
      (!studied || Boolean(state.progress[item.id]) === (studied === 'yes')));
  }
  function renderList() {
    const results = filterQuestions();
    const pages = Math.max(1, Math.ceil(results.length / 6));
    listState.page = Math.min(listState.page, pages);
    const page = listState.page;
    const body = document.getElementById('list-body');
    if (!body) return;
    const summary = document.getElementById('list-summary');
    summary.textContent = `${results.length} câu hỏi${results.length ? ` · Trang ${page}/${pages}` : ''}`;
    body.innerHTML = results.length
      ? `${results.slice((page - 1) * 6, page * 6).map(q => listCard(q, listState.mode)).join('')}
         ${pages > 1 ? `<nav class="row pager" aria-label="Phân trang">${action('list-prev', 'Trang trước', 'previous', 'secondary', page === 1 ? 'disabled' : '')}<span>${page} / ${pages}</span>${action('list-next', 'Trang sau', 'next', 'secondary', page === pages ? 'disabled' : '')}</nav>` : ''}`
      : empty('Không tìm thấy câu hỏi', 'Hãy đổi bộ lọc hoặc bắt đầu luyện tập để có dữ liệu.', action('clear-filters', 'Xóa bộ lọc', 'close'));
  }
  function questionList(mode) {
    if (!listState || listState.mode !== mode) {
      const params = route.params;
      listState = { mode, page: 1, q: params.get('q') ?? '', category: params.get('category') ?? '',
        criticalOnly: params.get('critical') ?? '', studied: params.get('studied') ?? '' };
      if (!chapter(Number(listState.category))) listState.category = '';
      for (const key of ['criticalOnly', 'studied']) if (!['yes', 'no'].includes(listState[key])) listState[key] = '';
    }
    const title = mode === 'bank' ? 'Ngân hàng câu hỏi' : groupNames[mode];
    const ready = scopePool(mode).length > 0;
    const subtitle = { bank: 'Tìm và tra cứu câu hỏi trong bộ 600 câu năm 2025.', critical: '60 câu về tình huống mất an toàn giao thông nghiêm trọng.',
      wrong: 'Ưu tiên các câu còn sai ở lần làm gần nhất.', bookmarks: 'Tra cứu và ôn riêng các câu đã lưu.' }[mode];
    const buttons = mode !== 'bank' && ready
      ? `<div class="row">${action('start-practice', 'Ôn lần lượt', 'practice', 'primary', `data-scope="${mode}"`)}
      ${mode === 'critical' ? action('start-practice', 'Ôn ngẫu nhiên', 'shuffle', 'secondary', 'data-scope="critical" data-shuffle="true"') : ''}</div>` : '';
    const categoryOptions = [['', 'Tất cả chương'], ...categories.map(c => [c.id, `${c.id}. ${chaptersShort[c.id - 1]}`])];
    return `${pageHead(title, subtitle)}<div class="stack">${buttons}
      ${mode === 'critical' ? `<section class="card stack"><h2>Đã nắm vững ${stats().mastered}/60 câu</h2>${progress(stats().mastered, 60, 'Câu điểm liệt đã nắm vững')}<small>Trả lời đúng hai lần liên tiếp để đánh dấu đã nắm vững.</small></section>` : ''}
      <form class="card fields ${mode === 'bank' ? 'four' : ''}" id="list-filters" role="search" aria-label="Lọc câu hỏi">
      <label class="field">Tìm câu hỏi<input name="q" type="search" placeholder="Số câu hoặc từ khóa" value="${safe(listState.q)}"></label>
      ${selectField('category', 'Chương', categoryOptions, listState.category)}
      ${mode === 'bank' ? selectField('criticalOnly', 'Điểm liệt', [['','Tất cả'],['yes','Câu điểm liệt'],['no','Câu thường']], listState.criticalOnly) + 
        selectField('studied', 'Trạng thái học', [['','Tất cả'],['yes','Đã ôn'],['no','Chưa ôn']], listState.studied) : ''}
      </form><p class="small muted" id="list-summary" role="status" tabindex="-1"></p><div id="list-body" class="stack"></div></div>`;
  }

  function practiceScope() {
    const id = Number(route.path.split('/')[2]);
    if (route.path !== '/practice') return chapter(id) ? `chapter-${id}` : '';
    const scoped = route.params.get('scope');
    if (['critical','wrong','bookmarks'].includes(scoped)) return scoped;
    const review = route.params.get('exam');
    return review ? 'review-' + review : 'all';
  }
  const scopeTitle = scope => scope.startsWith('chapter-') ? chapter(Number(scope.slice(8)))?.name : scope.startsWith('review-') ? groupNames.review : groupNames[scope];

  function practicePage() {
    const scope = practiceScope();
    if (!scope) return pageHead('Không tìm thấy chương') + empty('Chọn một chương trong bộ 2025', '', link('/practice','Về trang ôn tập','previous'));
    const current = state.practice;
    if (current?.scope === scope && route.params.get('setup') !== '1') {
      if (current.finished) {
        return pageHead('Kết thúc lượt ôn', safe(scopeTitle(scope))) + empty('Đã xác nhận ' + Object.keys(current.answers).length + '/' + current.ids.length + ' câu',
          'Bạn có thể bắt đầu lượt mới hoặc chọn nhóm câu khác.', action('restart-practice','Ôn lại','practice','primary',`data-scope="${safe(scope)}"`) + link('/practice?setup=1','Chọn phạm vi','previous'), 'check');
      }
      const q = byId.get(current.ids[current.index]);
      const answer = current.answers[q.id] ?? practiceDraft;
      const graded = Object.hasOwn(current.answers, q.id);
      const shown = graded && (state.settings.reveal === 'immediate' || current.revealed.includes(q.id));
      const correct = graded && q.correctAnswerIds.includes(answer);
      return `${pageHead('Ôn tập', safe(scopeTitle(scope)))}<div class="stack">
        <section class="card stack"><div class="row spread"><h2>${current.index + 1} / ${current.ids.length}</h2><small>Đã xác nhận ${Object.keys(current.answers).length} câu</small></div>
        ${progress(Object.keys(current.answers).length, current.ids.length, 'Tiến độ lượt ôn')}</section>
        <article class="card question-card"><div class="row spread"><div class="row">${badge('Câu ' + q.id, 'info')}${q.isCritical ? badge('Điểm liệt', 'warn', 'alert') : ''}</div>${bookmarkButton(q.id)}</div>
        <fieldset aria-describedby="practice-feedback"><legend id="item-title" tabindex="-1">${safe(q.question)}</legend>${figures(q)}${optionRows(q,{selectable:!graded,selected:answer,reveal:shown})}</fieldset>
        <div id="practice-feedback" role="status">${shown ? `<p class="feedback ${correct ? 'good' : 'bad'}"><strong>${correct ? 'Bạn trả lời đúng.' : 'Bạn trả lời sai.'}</strong></p>` : ''}</div>
        <div class="row">${!graded ? action('grade-practice','Xác nhận đáp án','check','primary',answer == null ? 'disabled' : '') :
          !shown ? action('reveal-practice','Xem đáp án','check') : ''}</div></article>
        <div class="practice-tools">${action('practice-prev','Câu trước','previous','secondary',current.index === 0 ? 'disabled' : '')}
        ${link('/practice?setup=1','Chọn phạm vi',null)}${action('practice-next',current.index === current.ids.length - 1 ? 'Kết thúc lượt' : 'Câu tiếp theo','next','primary')}</div></div>`;
    }
    const pool = scopePool(scope);
    const context = safe(scopeTitle(scope));
    return `${pageHead('Ôn tập','Chọn phạm vi và thứ tự câu hỏi.')}<div class="stack"><section class="card stack">
      <div class="row spread"><div><h2>${context}</h2><p class="muted">${pool.length} câu hỏi</p></div>
      <div class="row">${pool.length ? action('start-practice',current?.scope === scope && !current.finished ? 'Tiếp tục' : 'Ôn lần lượt','practice','primary',`data-scope="${safe(scope)}"`) +
        action('start-practice','Ôn ngẫu nhiên','shuffle','secondary',`data-scope="${safe(scope)}" data-shuffle="true"`) : link('/questions','Mở ngân hàng','book')}</div></div>
      ${current && !current.finished && current.scope !== scope ? `<p><a href="${practiceLink(current.scope)}">Tiếp tục lượt ôn đang lưu</a></p>` : ''}</section>
      <section class="card"><div class="section-title"><h2>Chọn chương</h2><a href="#/practice?setup=1">Toàn bộ</a></div><div class="chapters">
      ${categories.map(c => `<a class="chapter" href="#/practice/${c.id}?setup=1"><strong>${safe(c.name)}</strong><small>${c.count} câu</small></a>`).join('')}</div></section></div>`;
  }

  function practiceLink(scope) {
    if (scope.startsWith('chapter-')) return '#/practice/' + scope.slice(8);
    if (scope.startsWith('review-')) return '#/practice?exam=' + encodeURIComponent(scope.slice(7));
    return scope === 'all' ? '#/practice' : '#/practice?scope=' + encodeURIComponent(scope);
  }

  function startPractice(scope, shuffle = false, restart = false) {
    const current = state.practice;
    const same = current?.scope === scope && !current.finished;
    if (same && !shuffle && !restart) {
      go(practiceLink(scope).slice(1));
      return;
    }
    const ids = scopePool(scope).map(q => q.id);
    if (!ids.length) { notify('Phạm vi này chưa có câu hỏi.'); return; }
    const begin = () => {
      if (update(next => { next.practice = { scope, ids: shuffle ? learning.shuffled(ids) : ids, index: 0, answers: {}, revealed: [], finished: false }; })) {
        practiceDraft = null;
        go(practiceLink(scope).slice(1));
      }
    };
    if (current && !current.finished) confirmDialog('Thay lượt ôn đang lưu?', 'Bạn sẽ bắt đầu một lượt mới. Tiến độ đã ghi từ các câu đã chấm vẫn được giữ.', 'Bắt đầu lượt mới', begin);
    else begin();
  }

  function go(path, replace = false) {
    if (location.hash === base(path)) {
      handleRoute();
    } else if (replace) {
      history.replaceState(null, '', base(path));
      handleRoute();
    } else {
      location.hash = path;
    }
  }
  const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  function notify(text) {
    notice.textContent = text;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.textContent = ''; }, 4800);
  }
  function update(mutator, replace = false) {
    const next = structuredClone(state);
    mutator(next);
    try {
      if (storageBlocked && !replace) throw new Error('Storage blocked');
      localStorage.setItem(learning.key, JSON.stringify(next));
      storageBlocked = false;
    } catch {
      if (!storageBlocked || replace) {
        notify('Không lưu được. Trạng thái trước lần ghi vẫn được giữ. Hãy thử lại.');
        return false;
      }
      // A fresh preview remains usable when a browser blocks local persistence.
      if (loaded.error?.includes('không tương thích')) {
        notify('Bản lưu cũ cần được thay thế bằng thao tác nhập hoặc đặt lại.');
        return false;
      }
      notify('Đang dùng dữ liệu tạm trong phiên xem này.');
    }
    state = next;
    return true;
  }
  function applyTheme() {
    document.documentElement.dataset.theme = state.settings.theme === 'system' ? (system.matches ? 'dark' : 'light') : state.settings.theme;
  }
  const isCurrent = path => route.path === path ||
    (path === '/practice' && route.path.startsWith('/practice/')) ||
    ((path === '/exam/random' || path === '/exam/official') && route.path.startsWith('/exam/session/') &&
      state.exam?.config.mode === (path.endsWith('official') ? 'official' : 'random'));
  const link = (path, label, glyph, kind = 'secondary') => `<a class="button ${kind}" href="${base(path)}">${glyph ? icon(glyph) : ''}${label}</a>`;
  const action = (name, label, glyph, kind = 'secondary', extra = '') =>
    `<button class="button ${kind}" type="button" data-action="${name}" ${extra}>${glyph ? icon(glyph) : ''}${label}</button>`;
  const iconButton = (name, label, glyph, extra = '') =>
    `<button class="icon-button" type="button" data-action="${name}" aria-label="${label}" title="${label}" ${extra}>${icon(glyph)}</button>`;
  const badge = (text, kind = '', glyph = '') => `<span class="badge ${kind}">${glyph ? icon(glyph) : ''}${text}</span>`;
  const progress = (value, total, label) => `<progress value="${value}" max="${total || 1}" aria-label="${safe(label)}"></progress>`;
  const pageHead = (title, subtitle = '') => `<header class="page-head"><h1>${title}</h1>${subtitle ? `<p class="muted">${subtitle}</p>` : ''}</header>`;
  const empty = (title, detail, footer = '', glyph = 'book') =>
    `<section class="card empty">${icon(glyph)}<h2>${title}</h2><p class="muted">${detail}</p>${footer}</section>`;

  function brand() {
    return `<a class="brand" href="#/" aria-label="ThiB, trang chủ"><span class="brand-mark">${icon('road')}</span><span class="nav-label"><strong>ThiB</strong><small>Ôn lý thuyết hạng B</small></span></a>`;
  }
  function navLink([path, glyph, label]) {
    return `<a class="nav-link" href="${base(path)}" title="${label}" ${isCurrent(path) ? 'aria-current="page"' : ''}>${icon(glyph)}<span class="nav-label">${label}</span></a>`;
  }
  function shell(content, title, exam = false) {
    const dark = document.documentElement.dataset.theme === 'dark';
    const toggle = iconButton('theme', dark ? 'Đổi sang giao diện sáng' : 'Đổi sang giao diện tối', dark ? 'sun' : 'moon');
    const desktop = `<aside class="sidebar">${brand()}<nav aria-label="Điều hướng chính">${nav.map(([group, rows]) =>
      `<div class="nav-group"><span class="nav-caption">${group}</span>${rows.map(navLink).join('')}</div>`).join('')}</nav></aside>`;
    const mobile = [['/', 'home', 'Trang chủ'], ['/questions', 'book', 'Câu hỏi'], ['/practice', 'practice', 'Ôn tập'], ['/exam/random', 'shuffle', 'Thi thử']];
    const bottom = `<nav class="bottom-nav" aria-label="Điều hướng điện thoại">${mobile.map(([path, glyph, label]) =>
      `<a href="${base(path)}" ${isCurrent(path) ? 'aria-current="page"' : ''}>${icon(glyph)}${label}</a>`).join('')}<button data-action="drawer" type="button" aria-haspopup="dialog">${icon('more')}Thêm</button></nav>`;
    const main = `<main id="main" tabindex="-1" aria-label="${safe(title)}">${content}</main>`;
    if (exam) {
      return `<div class="exam-shell"><header class="topbar">
        ${link('/', 'Về trang chủ', 'previous')}<div class="top-right"><span class="timer" id="timer" aria-label="Thời gian còn lại">${icon('timer')}<span id="timer-value">—</span></span></div>
        </header>${main}</div>`;
    }
    return `<div class="shell app-shell ${compact ? 'compact' : ''}">${desktop}<div class="work"><header class="topbar">
      <div class="top-left">${brand()}<span class="collapse">${iconButton('collapse', compact ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng', 'menu', `aria-expanded="${!compact}"`)}</span><span class="page-name">${safe(title)}</span></div>
      <div class="top-right">${iconButton('open-search', 'Tìm câu hỏi', 'search')}${toggle}</div>
      </header>${main}</div>${bottom}</div>`;
  }

  function stats() {
    const rows = Object.values(state.progress);
    return {
      studied: rows.length, everCorrect: rows.filter(item => item.correct > 0).length,
      oftenWrong: rows.filter(item => item.wrong >= 2 && item.last === 'wrong').length,
      mastered: critical.questionIds.filter(id => (state.progress[id]?.streak ?? 0) >= 2).length,
    };
  }
  function chapterProgress(id) {
    const category = chapter(id);
    const learned = Object.keys(state.progress).filter(qid => byId.get(Number(qid)).categoryId === id).length;
    return { learned, total: category.count };
  }
  function metric(label, value, glyph) {
    return `<div class="card metric">${glyph ? `<span class="metric-icon">${icon(glyph)}</span>` : ''}<b>${value}</b><span class="muted small">${label}</span></div>`;
  }
  function dashboard() {
    const s = stats();
    const mostRecent = state.results[0];
    const regularButton = state.exam ? link(`/exam/session/${state.exam.id}`, 'Tiếp tục bài đang làm', 'arrow', 'primary')
      : link('/exam/random?default=1', 'Thi ngẫu nhiên 50 câu', 'shuffle', 'primary');
    return `<div class="stack">
      <section class="hero"><div class="hero-text">
        <h1>Ôn lý thuyết lái xe hạng B</h1>
        <p>Ôn theo 6 chương, luyện câu điểm liệt và thi thử với bộ 600 câu hỏi năm 2025.</p>
        <div class="row">${regularButton}${state.exam ? link('/exam/random', 'Đề luyện 50 câu', 'shuffle') : link('/practice', 'Ôn theo chương', 'arrow')}</div>
      </div><div class="dial" style="--pct:${percent(s.studied, questions.length)}%"><strong>${percent(s.studied, questions.length)}%</strong><small>Đã ôn</small></div></section>
      <div class="tiles" aria-label="Tiến độ học tập">
        ${metric('Tổng số câu hỏi', number(questions.length), 'book')}
        ${metric('Câu đã ôn', number(s.studied), 'practice')}
        ${metric('Câu chưa ôn', number(questions.length - s.studied), 'list')}
        ${metric('Câu từng trả lời đúng', number(s.everCorrect), 'check')}
        ${metric('Bài thi đã nộp', number(state.results.length), 'shield')}
      </div>
      <div class="dashboard-grid"><section class="card">
        <div class="section-title"><h2>Tiến độ theo chương</h2><a href="#/statistics">Xem thống kê</a></div>
        <div class="chapters">${categories.map(category => {
          const { learned, total } = chapterProgress(category.id);
          return `<a class="chapter" href="#/practice/${category.id}" aria-label="Ôn ${safe(category.name)}, đã ôn ${learned} trên ${total}">
            <div class="row"><span class="chapter-icon">${icon(['road','shield','practice','settings','alert','grid'][category.id - 1])}</span><span class="chapter-text">${chaptersShort[category.id - 1]}</span></div>
            ${progress(learned, total, category.name)}<small>${learned} / ${total} câu</small></a>`;
        }).join('')}</div></section>
        <div class="stack"><section class="card"><div class="section-title"><h2>Ôn theo mục tiêu</h2></div>
        ${[['/critical-questions','alert','Câu điểm liệt',`${s.mastered}/60`],['/wrong-questions','wrong','Câu thường sai',s.oftenWrong],['/bookmarks','bookmark','Câu đã đánh dấu',Object.keys(state.bookmarks).length]].map(([path,glyph,label,value]) =>
          `<a class="jump" href="${base(path)}">${icon(glyph)}<span>${label}</span><span class="end">${value}</span>${icon('next')}</a>`).join('')}</section>
        <section class="card stack"><div class="row spread"><h2>Kết quả gần nhất</h2><a href="#/history">Lịch sử</a></div>
        ${mostRecent ? `<p><strong>${mostRecent.correct}/${mostRecent.items.length}</strong> · ${labelByMode(mostRecent.config)}</p>${link('/exam/result/' + encodeURIComponent(mostRecent.id), 'Xem kết quả', 'arrow')}`
          : '<p class="muted">Kết quả sẽ xuất hiện sau khi bạn nộp bài thi đầu tiên.</p>'}</section></div></div>
      </div>`;

  }

  function formConfig(config) {
    return `<div class="fields">
      <label class="field">Số câu hỏi<input required type="number" min="1" max="600" name="questionCount" value="${config.questionCount}"></label>
      <label class="field">Thời gian (phút)<input required type="number" min="1" max="180" name="minutes" value="${config.minutes}"></label>
      <label class="field">Số câu điểm liệt<input required type="number" min="0" max="60" name="criticalCount" value="${config.criticalCount}" aria-describedby="config-range"></label>
    </div><p id="config-range" class="small muted"></p><p id="config-error" class="feedback bad" role="alert" hidden></p>`;
  }
  function randomPage() {
    const config = route.params.get('default') === '1'
      ? { questionCount: 50, minutes: 35, criticalCount: 1 } : state.settings;
    return `${pageHead('Thi ngẫu nhiên','Tạo đề luyện tập với số câu và thời lượng theo mục tiêu của bạn.')}
      <div class="stack"><form class="card stack" id="random-form"><div class="row spread"><h2>Cấu hình đề</h2>${badge('Đề luyện tập','info','shuffle')}</div>
      ${formConfig(config)}<p id="exam-summary"></p><div class="row"><button type="submit" class="button primary">${icon('arrow')}Bắt đầu thi</button></div></form>
      <section class="card row spread"><div><h2>Thi thử theo cấu trúc hạng B</h2><p class="muted small">Xem số câu, thời gian và điều kiện đạt đã được xác minh.</p></div>
      ${link('/exam/official','Xem cấu hình hạng B','shield')}</section></div>`;
  }
  function officialPage() {
    const available = learning.officialActive();
    return `${pageHead('Thi thử hạng B','Cấu hình thi thử phần lý thuyết theo quy định áp dụng tại Việt Nam.')}
      <div class="stack"><section class="card stack"><div class="row spread"><h2>Cấu trúc hạng B · 2025</h2>
      ${badge(available ? 'Đang áp dụng' : 'Ngoài thời gian áp dụng',available ? 'good' : 'warn',available ? 'check' : 'alert')}</div>
      <p class="muted">01/06/2025 – 28/02/2027 · b-theory-2025</p>
      <div class="fields">${metric('Số câu','30','book')}${metric('Thời gian','20 phút','timer')}${metric('Điểm tối thiểu','27/30','check')}</div>
      <p>01 câu điểm liệt. Chọn sai câu này thì bài thi thử không đạt.</p>
      <details><summary>Phân bổ và nguồn quy định</summary><p>Chương 1–6 lần lượt có 8, 1, 1, 1, 9, 9 câu thường, cộng 1 câu điểm liệt.</p>
      <p><a href="${safe(official.source)}">Công văn 2262/CSGT-P5</a> · <a href="https://congbao.chinhphu.vn/van-ban/thong-tu-so-108-2026-tt-bca-470055.htm">Thông tư 108/2026/TT-BCA</a></p></details>
      <div class="row">${action('official-exam','Bắt đầu thi thử','arrow','primary',available ? '' : 'disabled')}</div></section>
      <section class="card stack"><div class="row spread"><h2>Cấu trúc từ 01/03/2027</h2>${badge('Chờ xác minh','warn','alert')}</div>
      <p>50 câu · 33 phút · từ 45/50 điểm · bỏ quy tắc điểm liệt.</p><p class="muted">ThiB cần xác minh ngân hàng và phân bổ câu theo chủ đề trước khi mở cấu hình này.</p>
      <div>${action('future-exam','Chưa thể bắt đầu',null,'secondary','disabled')}</div></section></div>`;
  }
  function readConfig(form) {
    const data = new FormData(form);
    return Object.fromEntries(['questionCount','minutes','criticalCount'].map(key => [key, data.get(key) ? Number(data.get(key)) : NaN]));
  }
  function showConfigRange(form) {
    const config = readConfig(form);
    const [min, max] = learning.criticalRange(config.questionCount);
    const range = form.querySelector('#config-range');
    range.textContent = Number.isInteger(config.questionCount) && config.questionCount >= 1 && config.questionCount <= 600
      ? `Với ${config.questionCount} câu, chọn từ ${min} đến ${max} câu điểm liệt.` : 'Chọn tổng số câu từ 1 đến 600.';
    const summary = form.querySelector('#exam-summary');
    if (summary) summary.textContent = learning.validConfig(config)
      ? `${config.questionCount} câu · ${config.minutes} phút · ${config.criticalCount} câu điểm liệt` : '';
  }
  function configError(form, value) {
    const error = form.querySelector('#config-error');
    error.hidden = !value;
    error.textContent = value;
  }

  function startExam(config, replay = null) {
    const begin = () => {
      if (!replay && config.mode === 'official' && !learning.officialActive()) { notify('Cấu hình này chưa thể bắt đầu.'); return; }
      const id = newId();
      const now = timestamp();
      const ids = replay ? replay.items.map(item => item.id) : learning.examDeck(config);
      if (update(next => {
        next.exam = { id, config, ids, index: 0, answers: {}, review: [], started: now,
          expires: now + config.minutes * 60000, replay: replay?.id ?? null };
      })) {
        lastTimerBand = null;
        go('/exam/session/' + id);
      }
    };
    if (state.exam) {
      confirmDialog('Thay bài thi đang làm?', `Bài đang mở có ${Object.keys(state.exam.answers).length} câu đã trả lời. Bỏ bài này sẽ không lưu điểm.`, 'Bỏ bài và tạo đề mới', begin, true);
    } else begin();
  }

  function navigator(exam) {
    return `<div class="navigator" aria-label="Danh sách câu hỏi">${exam.ids.map((id, i) => {
      const answered = Object.hasOwn(exam.answers,id);
      const marked = exam.review.includes(id);
      const current = i === exam.index;
      return `<button type="button" data-action="exam-jump" data-index="${i}" aria-label="Câu ${i+1}, ${answered ? 'đã trả lời' : 'chưa trả lời'}${marked ? ', xem lại' : ''}"
        ${answered ? 'data-answered' : ''} ${current ? 'aria-current="step"' : ''}>${i+1}${answered || marked ? `<span class="marker">${answered ? icon('check') : ''}${marked ? icon('flag') : ''}</span>` : ''}</button>`;
    }).join('')}</div>`;
  }
  function examSession(exam) {
    const q = byId.get(exam.ids[exam.index]);
    const count = Object.keys(exam.answers).length;
    const marked = exam.review.includes(q.id);
    return `${pageHead('Làm bài', labelByMode(exam.config) + (exam.replay ? ' · Ôn lại đề cũ' : ''))}
      <div class="exam-grid"><div class="stack">
        <section class="card stack"><div class="row spread"><h2>Câu ${exam.index+1} / ${exam.ids.length}</h2><small>Đã trả lời ${count} câu</small></div>
        ${progress(count, exam.ids.length, 'Tiến độ bài thi')}</section>
        <article class="card question-card"><div class="row spread">${badge('ID câu ' + q.id)}
        ${action('review',marked ? 'Đã đánh dấu xem lại' : 'Đánh dấu xem lại','flag','secondary',`aria-pressed="${marked}"`)}</div>
        <fieldset><legend id="item-title" tabindex="-1">${safe(q.question)}</legend>${figures(q)}${optionRows(q,{selectable:true,selected:exam.answers[q.id],disabled:timestamp() >= exam.expires})}</fieldset>
        </article><div class="exam-tools">
        ${action('exam-prev','Câu trước','previous','secondary',exam.index === 0 ? 'disabled' : '')}
        ${action('exam-next','Câu tiếp','next','secondary',exam.index === exam.ids.length - 1 ? 'disabled' : '')}
        <span class="mobile-exam">${action('navigator','Danh sách câu','grid')}</span>${action('submit-exam','Nộp bài','check','primary')}
        </div></div>
        <aside class="card stack exam-aside"><h2>Danh sách câu</h2><p class="muted small">Nét đứt: chưa trả lời. Ô có viền xanh: đã trả lời. Lá cờ: xem lại.</p>
        <div class="exam-aside-panel">${navigator(exam)}</div><p class="muted small">Alt + ← / → chuyển câu. Dùng Tab và phím mũi tên để chọn phương án.</p></aside>
      </div>`;
  }
  const clock = ms => {
    const seconds = Math.max(0, Math.ceil(ms / 1000));
    return `${String(Math.floor(seconds / 60)).padStart(2,'0')}:${String(seconds % 60).padStart(2,'0')}`;
  };
  function refreshTimer() {
    if (!state.exam) return;
    const remaining = state.exam.expires - timestamp();
    const value = document.getElementById('timer-value');
    if (value) {
      value.textContent = clock(remaining);
      const band = remaining <= 0 ? 'expired' : remaining <= 60000 ? 'minute' : remaining <= 300000 ? 'five' : null;
      value.parentElement.toggleAttribute('data-urgent', Boolean(band));
      if (band && band !== lastTimerBand) notify(band === 'expired' ? 'Đã hết thời gian làm bài.' : band === 'minute' ? 'Còn dưới một phút.' : 'Còn dưới năm phút.');
      lastTimerBand = band;
    }
    if (remaining <= 0 && !timeoutRetried) {
      timeoutRetried = true;
      submitExam();
    }
  }
  let timeoutRetried = false;

  function submitExam() {
    const exam = state.exam;
    if (!exam) return;
    const result = learning.score(exam,timestamp());
    if (!update(next => {
      if (next.results.some(item => item.id === result.id)) return;
      for (const item of result.items) if (item.selected !== null) learning.recordResult(next.progress, item.id, item.selected, result.submitted);
      next.results.unshift(result);
      next.exam = null;
    })) return;
    timeoutRetried = false;
    closeDialog();
    notify(result.timedOut ? 'Hết giờ. Bài thi đã được nộp.' : 'Đã nộp bài.');
    go('/exam/result/' + encodeURIComponent(result.id), true);
  }

  function resultPage(result) {
    const status = {
      practice: badge('Điểm luyện tập','info'), passed: badge('Đạt','good','check'),
      failed: badge('Không đạt','bad','wrong'), needs_verification: badge('Cần xác minh','warn','alert'),
    }[result.verdict];
    const verdictHint = result.verdict === 'needs_verification' ? '<p>Câu điểm liệt đã bỏ trống. Chưa xác minh được cách kết luận trong trường hợp này.</p>' : '';
    const type = route.params.get('show') === 'wrong' ? 'wrong' : 'all';
    const items = result.items.filter(i => type === 'all' || i.outcome === 'wrong');
    const statusLabel = { correct: 'Đúng', wrong: 'Sai', unanswered: 'Chưa trả lời' };
    const resultPath = '/exam/result/' + encodeURIComponent(result.id);
    return `${pageHead('Kết quả bài thi', labelByMode(result.config) + (result.replay ? ' · Ôn lại đề cũ' : ''))}
     <div class="stack"><section class="card stack"><div class="row spread"><h2>${result.correct} / ${result.items.length} điểm</h2>${status}</div>
      ${verdictHint}${result.config.mode === 'official' ? `<small>Quy tắc ${safe(result.config.id)}</small>` : ''}
      <div class="tiles">${metric('Đúng', result.correct,'check')}${metric('Sai',result.wrong,'wrong')}${metric('Chưa trả lời',result.unanswered,'list')}
      ${metric('Tỷ lệ chính xác',percent(result.correct,result.items.length)+'%','chart')}${metric('Thời gian làm bài',clock(result.elapsed),'timer')}</div>
      <p class="muted small">${result.criticalWrong.length ? 'Câu thuộc nhóm điểm liệt trả lời sai: ' + result.criticalWrong.join(', ') : 'Không có câu điểm liệt trả lời sai.'}</p>
      <div class="row">${action('replay','Làm lại đề','history','primary',`data-id="${safe(result.id)}"`)}
      ${result.wrong ? action('start-practice','Ôn lại câu sai','practice','secondary',`data-scope="review-${safe(result.id)}"`) : ''}
      ${link('/history','Lịch sử','list')}</div></section>
      <section class="card stack"><div class="row spread"><h2>Xem lại đáp án</h2><nav class="row" aria-label="Lọc kết quả">
      <a class="button ${type === 'all' ? 'primary' : 'secondary'}" href="#${resultPath}" ${type === 'all' ? 'aria-current="page"' : ''}>Tất cả</a>
      <a class="button ${type === 'wrong' ? 'primary' : 'secondary'}" href="#${resultPath}?show=wrong" ${type === 'wrong' ? 'aria-current="page"' : ''}>Câu sai</a></nav></div>
      ${items.length ? items.map(item => {
        const q = byId.get(item.id);
        return `<details class="review-row" data-result-id="${item.id}"><summary><span>Câu ${item.id}</span> ${badge(statusLabel[item.outcome],item.outcome === 'correct' ? 'good' : item.outcome === 'wrong' ? 'bad' : '')} ${safe(q.question)}</summary></details>`;
      }).join('') : '<p class="muted">Không có câu sai trong bài này.</p>'}</section>
     </div>`;
  }

  function historyPage() {
    const mode = route.params.get('mode') ?? '';
    const results = state.results.filter(result => !mode || result.config.mode === mode);
    return `${pageHead('Lịch sử thi','Mở kết quả hoặc làm lại đề đã lưu trên thiết bị này.')}<div class="stack">
      <form class="card row spread" id="history-filters">${selectField('mode','Loại đề',[['','Tất cả'],['random','Đề luyện tập'],['official','Thi thử hạng B']],mode)}
      ${action('clear-history','Xóa toàn bộ lịch sử',null,'danger',state.results.length ? '' : 'disabled')}</form>
      ${results.length ? results.map(result => `<article class="card history-item"><div><h2>${labelByMode(result.config)} · ${result.correct}/${result.items.length}</h2>
      <p class="small muted">${formatDate(result.submitted)} · ${clock(result.elapsed)}</p></div><div class="row">
      ${link('/exam/result/' + encodeURIComponent(result.id),'Xem chi tiết','arrow')}${action('replay','Làm lại','history','secondary',`data-id="${safe(result.id)}"`)}
      ${iconButton('delete-result','Xóa bài thi này','close',`data-id="${safe(result.id)}"`)}</div></article>`).join('')
      : empty('Chưa có bài thi phù hợp','Kết quả sẽ được lưu tại đây sau khi nộp bài.',link('/exam/random','Tạo đề luyện','shuffle'),'history')}</div>`;
  }

  function statPage() {
    const s = stats();
    const accuracy = values => {
      const feeds = values.filter(Boolean);
      const correct = feeds.reduce((sum,p) => sum + p.correct,0);
      const wrong = feeds.reduce((sum,p) => sum + p.wrong,0);
      return correct + wrong ? percent(correct,correct + wrong) + '%' : 'Chưa có dữ liệu';
    };
    const selectedMode = route.params.get('mode') ?? '';
    const previous = state.results.filter(result => !selectedMode || result.config.mode === selectedMode).slice(0,8).reverse();
    return `${pageHead('Thống kê','Theo dõi mức độ bao phủ và kết quả làm bài.')}<div class="stack">
    <div class="tiles">${metric('Tiến độ toàn bộ',percent(s.studied,600)+'%','chart')}
    ${metric('Câu đã ôn',s.studied,'book')}${metric('Độ chính xác',accuracy(Object.values(state.progress)),'check')}
    ${metric('Điểm liệt đã nắm vững',s.mastered + '/60','shield')}${metric('Câu thường sai',s.oftenWrong,'wrong')}</div>
    <section class="card stack"><h2>Theo chương</h2>${categories.map(c => {
      const { learned, total } = chapterProgress(c.id);
      return `<div class="stack stat-row"><div class="row spread"><strong>${safe(c.name)}</strong><small>${learned}/${total} câu · Độ chính xác: ${accuracy(scopePool('chapter-' + c.id).map(q => state.progress[q.id]))}</small></div>
      ${progress(learned,total,c.name)}</div>`;
    }).join('')}</section>
    <section class="card stack"><div class="row spread"><h2>Kết quả theo thời gian</h2><form id="stats-filters">${selectField('mode','Loại đề',[['','Tất cả'],['random','Đề luyện tập'],['official','Thi thử hạng B']],selectedMode)}</form></div>
    ${previous.length ? `<div class="chart" aria-hidden="true">${previous.map((item,i) =>
      `<div><b>${percent(item.correct,item.items.length)}%</b><i style="height:${Math.max(2,percent(item.correct,item.items.length))}px"></i><span>${i+1}</span></div>`).join('')}</div>
      <ol>${previous.map(item => `<li>${formatDate(item.submitted)} · ${labelByMode(item.config)} · ${item.correct}/${item.items.length}</li>`).join('')}</ol>`
      : '<p class="muted">Chưa có kết quả cho loại đề này.</p>'}</section>
    <section class="card stack"><div class="row spread"><h2>Câu thường xuyên sai</h2><a href="#/wrong-questions">Xem câu trả lời sai</a></div>
    ${s.oftenWrong ? wrongPool().filter(q => state.progress[q.id].wrong >= 2 && state.progress[q.id].last === 'wrong').slice(0,5)
      .map(q => `<a href="#/questions?questionId=${q.id}">Câu ${q.id} · Sai ${state.progress[q.id].wrong} lần · ${safe(q.question)}</a>`).join('')
      : '<p class="muted">Chưa có câu nào sai từ hai lần và còn sai ở lần gần nhất.</p>'}</section></div>`;
  }

  function settingsPage() {
    return `${pageHead('Cài đặt','Tùy chỉnh cách học và quản lý dữ liệu trên thiết bị này.')}<div class="stack">
      <section class="card stack"><h2>Giao diện và đáp án</h2><form id="appearance" class="fields">
      ${selectField('theme','Giao diện',[['system','Theo hệ thống'],['light','Sáng'],['dark','Tối']],state.settings.theme)}
      ${selectField('reveal','Hiển thị đáp án khi ôn',[['immediate','Sau khi xác nhận'],['on_request','Khi yêu cầu']],state.settings.reveal)}</form></section>
      <form class="card stack" id="settings-config"><h2>Mặc định đề luyện tập</h2>${formConfig(state.settings)}
      <div><button type="submit" class="button primary">Lưu mặc định</button></div></form>
      <section class="card stack"><h2>Dữ liệu học tập</h2><p class="muted">Bản sao JSON dành cho dữ liệu của prototype trên trình duyệt này.</p>
      <div class="row">${action('export','Xuất bản sao',null)}${action('import','Nhập bản sao',null)}${action('reset','Đặt lại tiến độ',null,'danger')}</div>
      <input id="import-file" type="file" accept="application/json,.json" hidden aria-label="Chọn bản sao JSON"></section></div>`;
  }

  function showDialog(title, body, classes = '') {
    returnFocus = actionTrigger ?? document.activeElement;
    dialog.className = classes;
    dialog.innerHTML = `<div class="stack"><div class="row spread flex-start"><h2 id="dialog-title" tabindex="-1">${title}</h2>
      ${iconButton('close-dialog','Đóng hộp thoại','close')}</div>${body}</div>`;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('[data-initial-focus], #dialog-title').focus();
  }

  function confirmDialog(title,text,confirmLabel,callback,danger = false) {
    dialogAction = callback;
    showDialog(title,`<p>${text}</p><div class="row">${action('close-dialog','Hủy',null,'secondary','data-initial-focus')}
      ${action('confirm-dialog',confirmLabel,'check',danger ? 'danger' : 'primary')}</div>`);
    dialog.querySelector('[data-initial-focus]').focus();
  }
  function closeDialog() {
    dialogAction = undefined;
    if (dialog.open) dialog.close();
  }
  dialog.addEventListener('close', () => {
    dialogAction = undefined;
    if (!dialog.open && returnFocus?.isConnected) returnFocus.focus();
  });

  function showImage(id, index) {
    const q = byId.get(id);
    const path = q?.images[index];
    if (!path) return;
    const label = imageLabels[path];
    showDialog(`Câu ${id} · ${label ? 'Biển ' + safe(label) : 'Ảnh ' + (index + 1)}`,
      `<div class="viewer" role="region" tabindex="0" aria-label="Vùng xem ảnh"><img src="../${safe(path)}" alt="Ảnh minh họa của câu ${id}"></div>
      <div class="row">${action('zoom-image','Phóng to','zoom','secondary','aria-pressed="false"')}${action('close-dialog','Đóng',null)}</div>`,'wide');
  }

  function currentResult() {
    return state.results.find(item => '/exam/result/' + encodeURIComponent(item.id) === route.path);
  }
  function missing(title, fallback, label) {
    return pageHead(title) + empty('Không tìm thấy dữ liệu', 'Kiểm tra đường dẫn hoặc trở về danh sách.',link(fallback,label,'previous'));
  }
  function render() {
    applyTheme();
    const { path } = route;
    let content, title, exam = false;
    const modes = { '/questions': 'bank', '/critical-questions': 'critical', '/wrong-questions': 'wrong', '/bookmarks': 'bookmarks' };
    if (Object.hasOwn(modes,path)) {
      title = modes[path] === 'bank' ? 'Ngân hàng câu hỏi' : groupNames[modes[path]];
      content = questionList(modes[path]);
    } else if (path === '/') { title = 'Trang chủ'; content = dashboard(); }
    else if (path === '/practice' || path.startsWith('/practice/')) { title = 'Ôn tập'; content = practicePage(); }
    else if (path === '/exam/random') { title = 'Thi ngẫu nhiên'; content = randomPage(); }
    else if (path === '/exam/official') { title = 'Thi thử hạng B'; content = officialPage(); }
    else if (path.startsWith('/exam/session/')) {
      title = 'Làm bài';
      exam = Boolean(state.exam && path === '/exam/session/' + state.exam.id);
      content = exam ? examSession(state.exam) : missing('Bài thi','/exam/random','Tạo đề luyện');
    } else if (path.startsWith('/exam/result/')) {
      title = 'Kết quả bài thi';
      const result = currentResult();
      content = result ? resultPage(result) : missing(title,'/history','Xem lịch sử');
    } else if (path === '/history') { title = 'Lịch sử thi'; content = historyPage(); }
    else if (path === '/statistics') { title = 'Thống kê'; content = statPage(); }
    else if (path === '/settings') { title = 'Cài đặt'; content = settingsPage(); }
    else { title = 'Không tìm thấy trang'; content = missing(title,'/','Về trang chủ'); }
    app.innerHTML = shell(content,title,exam);
    document.title = title + ' · ThiB';
    if (Object.hasOwn(modes,path)) renderList();
    const config = document.querySelector('#random-form, #settings-config');
    if (config) showConfigRange(config);
    if (exam) refreshTimer();
  }

  function handleRoute(focusMain = true) {
    const previous = route.path;
    route = readRoute();
    if (route.path.startsWith('/exam/session/') && (!state.exam || route.path !== '/exam/session/' + state.exam.id)) {
      const result = state.results.find(item => '/exam/session/' + encodeURIComponent(item.id) === route.path);
      if (result) { go('/exam/result/' + encodeURIComponent(result.id),true); return; }
    }
    listState = null;
    openedAnswers = new Set();
    if (previous !== route.path) practiceDraft = null;
    closeDialog();
    render();
    window.scrollTo(0,0);
    if (focusMain) document.getElementById('main')?.focus({preventScroll:true});
  }

  function patchFilters() {
    const params = new URLSearchParams();
    for (const [key,value] of Object.entries({
      q: listState.q, category: listState.category, critical: listState.criticalOnly, studied: listState.studied,
    })) if (value) params.set(key,value);
    route.params = params;
    history.replaceState(null,'','#' + route.path + (params.size ? '?' + params : ''));
    listState.page = 1;
    renderList();
  }

  function examMove(value) {
    refreshTimer();
    const exam = state.exam;
    if (!exam || timestamp() >= exam.expires || value < 0 || value >= exam.ids.length) return;
    if (update(next => { next.exam.index = value; })) {
      closeDialog();
      render();
      document.getElementById('item-title')?.focus();
    }
  }

  function practiceMove(offset) {
    const session = state.practice;
    if (!session || session.index + offset < 0) return;
    if (update(next => {
      if (session.index + offset >= session.ids.length) next.practice.finished = true;
      else next.practice.index += offset;
    })) {
      practiceDraft = null;
      render();
      (document.getElementById('item-title') ?? document.getElementById('main')).focus();
    }
  }

  function redrawControl(name) {
    render();
    document.querySelector('[data-action="' + name + '"]')?.focus({preventScroll:true});
  }
  function toggleBookmark(id) {
    if (!byId.has(id)) return;
    const wasSaved = Boolean(state.bookmarks[id]);
    if (update(next => {
      if (wasSaved) delete next.bookmarks[id];
      else next.bookmarks[id] = timestamp();
    })) {
      if (listState) renderList(); else render();
      (document.querySelector('[data-action="bookmark"][data-id="' + id + '"]') ?? document.getElementById('list-summary'))?.focus();
      notify(wasSaved ? 'Đã bỏ đánh dấu.' : 'Đã đánh dấu câu ' + id + '.');
    }
  }

  function exportPreview() {
    const blob = new Blob([JSON.stringify({ format: 'thib-preview', state },null,2)],{ type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: 'thib-preview.json' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  }

  const actions = {
    theme: () => { if (update(next => { next.settings.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; })) redrawControl('theme'); },
    collapse: () => { compact = !compact; redrawControl('collapse'); },
    'open-search': () => { go('/questions'); requestAnimationFrame(() => document.querySelector('#list-filters input')?.focus()); },
    drawer: () => showDialog('Điều hướng', `<nav class="drawer-links" aria-label="Các chức năng ThiB">${routes.map(navLink).join('')}</nav>`),
    'close-dialog': closeDialog,
    'confirm-dialog': () => { const next = dialogAction; closeDialog(); next?.(); },
    image: button => showImage(Number(button.dataset.id),Number(button.dataset.index)),
    'zoom-image': button => { const active = dialog.querySelector('.viewer').classList.toggle('zoom'); button.setAttribute('aria-pressed',active); button.innerHTML = icon('zoom') + (active ? 'Về kích thước vừa khung' : 'Phóng to'); },
    bookmark: button => toggleBookmark(Number(button.dataset.id)),
    'reveal-list': button => {
      const id = Number(button.dataset.id);
      if (openedAnswers.has(id)) openedAnswers.delete(id); else openedAnswers.add(id);
      renderList();
      document.querySelector('[data-action="reveal-list"][data-id="' + id + '"]')?.focus({preventScroll:true});
    },
    'list-prev': () => { listState.page--; renderList(); document.getElementById('list-summary').focus(); },
    'list-next': () => { listState.page++; renderList(); document.getElementById('list-summary').focus(); },
    'clear-filters': () => { go(route.path,true); },
    'start-practice': button => startPractice(button.dataset.scope,button.dataset.shuffle === 'true'),
    'restart-practice': button => startPractice(button.dataset.scope,false,true),
    'grade-practice': () => {
      const p = state.practice;
      const qid = p?.ids[p.index];
      if (!p || Object.hasOwn(p.answers,qid) || !byId.get(qid)?.options.some(o => o.id === practiceDraft)) return;
      if (update(next => {
        next.practice.answers[qid] = practiceDraft;
        learning.recordResult(next.progress,qid,practiceDraft,timestamp());
      })) {
        practiceDraft = null;
        render();
        document.getElementById('practice-feedback').setAttribute('tabindex','-1');
        document.getElementById('practice-feedback').focus();
        notify(state.settings.reveal === 'immediate' ? state.progress[qid].last === 'correct' ? 'Bạn trả lời đúng.' : 'Bạn trả lời sai.' : 'Đã xác nhận đáp án.');
      }
    },
    'reveal-practice': () => {
      const qid = state.practice.ids[state.practice.index];
      if (update(next => next.practice.revealed.push(qid))) {
        render();
        document.getElementById('practice-feedback').setAttribute('tabindex','-1');
        document.getElementById('practice-feedback').focus();
      }
    },
    'practice-prev': () => practiceMove(-1),
    'practice-next': () => practiceMove(1),
    'official-exam': () => startExam(official),
    'exam-prev': () => examMove((state.exam?.index ?? 0) - 1),
    'exam-next': () => examMove((state.exam?.index ?? 0) + 1),
    'exam-jump': button => examMove(Number(button.dataset.index)),
    navigator: () => showDialog('Danh sách câu',`<p class="muted">Chọn số câu để chuyển nhanh.</p>${navigator(state.exam)}`),
    review: () => {
      refreshTimer();
      const exam = state.exam;
      if (!exam || timestamp() >= exam.expires) return;
      const id = exam.ids[exam.index];
      if (update(next => {
        next.exam.review = exam.review.includes(id) ? exam.review.filter(value => value !== id) : [...exam.review,id];
      })) redrawControl('review');
    },
    'submit-exam': () => {
      const exam = state.exam;
      if (!exam) return;
      if (timestamp() >= exam.expires) { submitExam(); return; }
      confirmDialog('Nộp bài thi?',`Bạn còn ${exam.ids.length - Object.keys(exam.answers).length} câu chưa trả lời. Sau khi nộp, câu trả lời được khóa.`,'Nộp bài',submitExam);
    },
    replay: button => {
      const result = state.results.find(item => item.id === button.dataset.id);
      if (result) startExam(result.config,result);
    },
    'clear-history': () => confirmDialog('Xóa toàn bộ lịch sử?','Kết quả và biểu đồ lịch sử sẽ bị xóa. Tiến độ đã ghi và dấu trang được giữ.','Xóa lịch sử',
      () => { if (update(next => { next.results = []; })) { render(); notify('Đã xóa lịch sử.'); } },true),
    'delete-result': button => confirmDialog('Xóa bài thi này?','Bài thi sẽ biến mất khỏi lịch sử. Tiến độ đã ghi được giữ.','Xóa bài',
      () => { if (update(next => { next.results = next.results.filter(item => item.id !== button.dataset.id); })) { render(); notify('Đã xóa bài thi.'); } },true),
    export: exportPreview,
    import: () => document.getElementById('import-file').click(),
    reset: () => confirmDialog('Đặt lại tiến độ?','Thao tác này xóa tiến độ, phiên ôn, bài đang làm và lịch sử. Dấu trang và cài đặt được giữ.','Đặt lại',
      () => {
        if (update(next => { next.progress = {}; next.practice = null; next.exam = null; next.results = []; },true)) {
          render(); notify('Đã đặt lại tiến độ.');
        }
      },true),
  };

  document.addEventListener('click', event => {
    if (event.target.closest('a.skip')) { event.preventDefault(); document.getElementById('main')?.focus(); return; }
    if (event.target.closest('#dialog a[href^="#/"]')) closeDialog();
    const button = event.target.closest('button[data-action]');
    if (!button || button.disabled || !Object.hasOwn(actions,button.dataset.action)) return;
    actionTrigger = button;
    try {
      actions[button.dataset.action](button);
    } finally {
      actionTrigger = undefined;
    }
  });

  document.addEventListener('input', event => {
    const input = event.target;
    if (input.form?.id === 'list-filters' && input.name === 'q') {
      listState.q = input.value;
      patchFilters();
    }
    if (['random-form','settings-config'].includes(input.form?.id)) {
      showConfigRange(input.form);
      configError(input.form,'');
    }
  });

  async function importPreview(file) {
    if (!file) return;
    try {
      if (file.size > 4000000) throw new Error('File size');
      const data = JSON.parse(await file.text());
      if (data.format !== 'thib-preview' || !learning.validState(data.state)) throw new Error('Format');
      confirmDialog('Thay dữ liệu học tập?',`Bản sao chứa ${Object.keys(data.state.progress).length} câu đã ôn và ${data.state.results.length} kết quả. Dữ liệu hiện tại sẽ được thay thế.`,'Nhập bản sao',
        () => {
          if (update(next => Object.assign(next,data.state),true)) {
            timeoutRetried = false;
            render(); notify('Đã nhập dữ liệu.');
            refreshTimer();
          }
        });
    } catch {
      notify('Tệp không hợp lệ, không tương thích hoặc vượt quá 4 MB.');
    }
  }

  document.addEventListener('change', event => {
    const input = event.target;
    const form = input.form?.id;
    if (input.matches('[data-answer]')) {
      if (route.path.startsWith('/exam/session/')) {
        refreshTimer();
        const exam = state.exam;
        if (!exam || timestamp() >= exam.expires) return;
        const id = exam.ids[exam.index];
        if (!update(next => { next.exam.answers[id] = Number(input.value); })) {
          render();
          return;
        }
        // Update the touched surface and navigator without moving keyboard focus.
        const counter = document.querySelector('.exam-grid section small');
        const count = Object.keys(state.exam.answers).length;
        counter.textContent = 'Đã trả lời ' + count + ' câu';
        document.querySelector('.exam-grid progress').value = count;
        document.querySelector('.exam-aside-panel').innerHTML = navigator(state.exam);
      } else {
        practiceDraft = Number(input.value);
        const grade = document.querySelector('[data-action="grade-practice"]');
        if (grade) grade.disabled = false;
      }
      document.querySelectorAll('label.option').forEach(label => label.classList.toggle('selected',label.contains(input)));
    }
    if (form === 'list-filters' && input.tagName === 'SELECT') {
      listState[input.name] = input.value; patchFilters();
    }
    if (form === 'history-filters' || form === 'stats-filters') go(route.path + (input.value ? '?mode=' + encodeURIComponent(input.value) : ''));
    if (form === 'appearance') {
      if (update(next => { next.settings[input.name] = input.value; })) {
        applyTheme();
        render();
        document.querySelector('#appearance select[name="' + input.name + '"]')?.focus();
      }
    }
    if (input.id === 'import-file') {
      const file = input.files[0];
      input.value = '';
      importPreview(file);
    }
  });

  document.addEventListener('submit', event => {
    event.preventDefault();
    const form = event.target;
    if (!['random-form','settings-config'].includes(form.id)) return;
    const config = readConfig(form);
    if (!learning.validConfig(config)) {
      configError(form,'Hãy chọn số nguyên trong các khoảng cho phép và kiểm tra số câu điểm liệt.');
      form.querySelector('[name=criticalCount]').focus();
      return;
    }
    if (form.id === 'random-form') startExam({ mode: 'random', ...config });
    else if (update(next => Object.assign(next.settings,config))) notify('Đã lưu cấu hình mặc định.');
  });

  document.addEventListener('toggle', event => {
    const details = event.target;
    if (!details.matches?.('details.review-row') || !details.open || details.children.length > 1) return;
    const item = currentResult()?.items.find(item => item.id === Number(details.dataset.resultId));
    if (item) {
      const q = byId.get(item.id);
      details.insertAdjacentHTML('beforeend', `<div class="stack review-detail">${figures(q)}${optionRows(q,{selected:item.selected,reveal:true})}</div>`);
    }
  },true);

  document.addEventListener('error', event => {
    if (event.target.tagName !== 'IMG') return;
    const img = event.target;
    const error = document.createElement('span');
    error.className = 'feedback bad';
    error.textContent = 'Không tải được ảnh.';
    img.replaceWith(error);
  },true);

  document.addEventListener('keydown', event => {
    if (dialog.open || !state.exam || !route.path.startsWith('/exam/session/') || !event.altKey ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.target.matches('input,select,textarea')) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    examMove(state.exam.index + (event.key === 'ArrowRight' ? 1 : -1));
  });

  addEventListener('hashchange',handleRoute);
  document.addEventListener('visibilitychange',refreshTimer);
  system.addEventListener('change',applyTheme);
  handleRoute(false);
  if (loaded.error) notify(loaded.error);
  refreshTimer();
  setInterval(refreshTimer,1000);
})();


