const $ = id => document.getElementById(id);
const library = $('library-view');
const settings = $('settings-view');
const contents = $('contents-view');
const reader = $('reader-view');
const passage = $('passage');
const tocSidebar = $('toc-sidebar');
const tocPanel = $('toc-panel');
const tocDialog = $('toc-dialog');
const tocToggle = $('toc-toggle');
const tocContent = $('toc-content');
const tocNarrow = matchMedia('(max-width: 800px)');
const studyNarrow = matchMedia('(max-width: 960px)');
const studySidebar = $('study-sidebar');
const studyDialog = $('study-dialog');
const studyNote = $('study-note');
const studyBody = $('study-note-body');
const studyClose = $('study-close');
const tocEditions = new Map();
const localEditions = new Map();
const readingSettings = $('reading-settings');
const readingSettingsToggle = $('reading-settings-toggle');
const readingSettingsSidebar = $('reading-settings-sidebar');
const readingSettingsDialog = $('reading-settings-dialog');
const readingSettingsClose = $('reading-settings-close');
const jumpForm = $('jump-form');
const bookFile = $('book-file');
const openBookFile = $('open-book-file');
const bookFileStatus = $('book-file-status');
const hosted = location.protocol === 'https:' || location.protocol === 'http:';
let currentPlace = null;
let rendering = 0;
let scrollTimer;
let restoredScrollY = null;
let desktopTocOpen;
let tocBooksScroll = 0;
let activeStudyButton;

function chapterCount(edition, book) {
  return edition === 'bible' ? Object.keys(bibleData[book.id] ?? {}).length : book.count;
}

function parseRoute(hash) {
  const match = hash.match(/^#(bible|bofm|dc|pgp)\/([\w-]+)\/(\d+)\/(\d+)(?:-(\d+))?$/);
  if (!match) return null;
  const [, edition, bookId, chapter, verse, end] = match;
  const book = editions[edition].books.find(item => item.id === bookId);
  if (!book || +chapter < 1 || +chapter > chapterCount(edition, book) || +verse < 1 || (end && +end < +verse)) return null;
  return {edition, book: bookId, chapter: +chapter, verse: +verse, ...(end && {end: +end})};
}

function route(place) {
  return `#${place.edition}/${place.book}/${place.chapter}/${place.verse}${place.end ? `-${place.end}` : ''}`;
}

function parseContentsRoute(hash) {
  const match = hash.match(/^#contents\/(bible|bofm|dc|pgp)(?:\/([\w-]+))?$/);
  if (!match) return null;
  const [, edition, bookId] = match;
  const book = editions[edition].books.find(item => item.id === bookId);
  return bookId && !book ? null : {edition, book};
}

function titleFor(place) {
  const book = editions[place.edition].books.find(item => item.id === place.book);
  return `${bookLabel(book)} ${place.chapter}`;
}

function open(place) {
  const hash = route(place);
  if (location.hash === hash) void render();
  else location.hash = hash;
}

function link(text, href, className = '') {
  const element = document.createElement('a');
  element.href = href;
  element.textContent = text;
  element.className = className;
  if (href.startsWith('https://') && !href.startsWith(church)) {
    element.target = '_blank';
    element.rel = 'noopener noreferrer';
  }
  return element;
}

function renderLibrary() {
  const isAvailable = id => id === 'bible' || localEditions.has(id);
  $('book-file-panel').hidden = !hosted || Object.keys(editions).every(isAvailable);
  const last = parseRoute(readPreference('last') ?? '');
  const resume = $('continue-link');
  resume.hidden = !last;
  if (last) {
    resume.href = route(last);
    const verse = last.end ? `${last.verse}–${last.end}` : last.verse;
    $('continue-title').textContent = `${titleFor(last)}:${verse}`;
  }
  $('edition-grid').replaceChildren(...Object.entries(editions).map(([id, edition]) => {
    const card = document.createElement('article');
    card.className = 'edition-card';
    card.dataset.edition = id;
    const available = isAvailable(id);
    const cover = link('', `#contents/${id}`, 'edition-cover');
    const title = document.createElement('h3');
    title.textContent = translate(edition.name);
    cover.append(title);
    if (edition.subtitle) cover.append(displayText(`${translate(edition.subtitle)} · ${edition.books.length} ${translate('книг')}`, 'edition-meta'));
    else if (!available) cover.append(displayText(translate('Требуется EPUB'), 'edition-meta'));
    const action = document.createElement('span');
    action.className = 'edition-action';
    action.textContent = available ? translate('Читать') : translate('Оглавление');
    const arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '→';
    action.append(arrow);
    cover.append(action);
    card.append(cover);
    return card;
  }));
}

function tocList(items, className) {
  const list = document.createElement('ul');
  list.className = className;
  for (const item of items) {
    const row = document.createElement('li');
    row.append(item);
    list.append(row);
  }
  return list;
}

function contentsBookName(book) {
  return {dc: translate('Разделы'), od: translate('Официальные заявления'), fac: translate('Факсимиле')}[book.id] ?? bookLabel(book);
}

function chapterGrid(edition, book) {
  const chapters = Array.from({length: chapterCount(edition, book)}, (_, index) => {
    const chapter = index + 1;
    return link(String(chapter), route({edition, book: book.id, chapter, verse: 1}));
  });
  return tocList(chapters, 'chapter-grid');
}

function bookGrid(edition, books) {
  return tocList(books.map(book => {
    const destination = chapterCount(edition, book) === 1
      ? route({edition, book: book.id, chapter: 1, verse: 1})
      : `#contents/${edition}/${book.id}`;
    return link(contentsBookName(book), destination, 'book-card');
  }), 'book-grid');
}

function bookLists(edition, headingTag) {
  const {books} = editions[edition];
  if (edition !== 'bible') return [bookGrid(edition, books)];
  return ['Ветхий Завет', 'Новый Завет'].map(group => {
    const section = document.createElement('section');
    section.className = 'book-group';
    const title = document.createElement(headingTag);
    title.textContent = translate(group);
    section.append(title, bookGrid(edition, books.filter(book => book.group === group)));
    return section;
  });
}

function buildToc() {
  const collections = Object.entries(editions).map(([id, edition]) => {
    const collection = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = translate(edition.name);
    collection.append(summary, ...bookLists(id, 'h3'));
    tocEditions.set(id, collection);
    return collection;
  });
  return tocList(collections, 'toc-editions');
}

function booksBackLink(edition) {
  return link(translate('К списку книг'), `#contents/${edition}`, 'books-back');
}

function renderContents({edition, book}) {
  const heading = $('contents-title');
  heading.textContent = book ? contentsBookName(book) : translate(editions[edition].name);
  const navigation = $('edition-contents');
  navigation.replaceChildren(...(book ? [booksBackLink(edition), chapterGrid(edition, book)] : bookLists(edition, 'h2')));
  window.scrollTo(0, 0);
  heading.focus({preventScroll: true});
}

function showTocBooks(edition) {
  if (edition) tocEditions.get(edition).open = true;
  if (tocContent.firstElementChild === tocBooks) return;
  tocContent.replaceChildren(tocBooks);
  delete tocContent.dataset.book;
  tocContent.scrollTop = tocBooksScroll;
}

function showTocChapters(edition, book) {
  if (tocContent.firstElementChild === tocBooks) tocBooksScroll = tocContent.scrollTop;
  const title = document.createElement('h3');
  title.className = 'toc-book-title';
  title.tabIndex = -1;
  title.textContent = contentsBookName(book);
  tocContent.replaceChildren(title, booksBackLink(edition), chapterGrid(edition, book));
  tocContent.dataset.book = book.id;
  tocContent.scrollTop = 0;
  return title;
}

function markTocChapter() {
  tocContent.querySelector('[aria-current]')?.removeAttribute('aria-current');
  if (!currentPlace) return;
  const destination = route({...currentPlace, verse: 1, end: undefined});
  tocContent.querySelector(`a[href="${destination}"]`)?.setAttribute('aria-current', 'page');
}

function revealTocChapter() {
  const current = tocContent.querySelector('[aria-current=page]');
  if (!current?.getClientRects().length || !tocContent.clientHeight) return;
  const scrollArea = tocContent.getBoundingClientRect();
  const chapter = current.getBoundingClientRect();
  if (chapter.top < scrollArea.top || chapter.bottom > scrollArea.bottom) {
    tocContent.scrollTop += chapter.top - scrollArea.top - (scrollArea.height - chapter.height) / 2;
  }
}

function syncToc() {
  if (!settings.hidden && tocDialog.open) tocDialog.close();
  if (tocNarrow.matches) {
    tocSidebar.hidden = true;
    if (tocPanel.parentElement !== tocDialog) tocDialog.append(tocPanel);
    tocToggle.setAttribute('aria-haspopup', 'dialog');
    tocToggle.setAttribute('aria-expanded', String(tocDialog.open));
  } else {
    if (tocDialog.open) tocDialog.close();
    if (tocPanel.parentElement !== tocSidebar) tocSidebar.append(tocPanel);
    tocSidebar.hidden = !settings.hidden || !(desktopTocOpen ?? Boolean(currentPlace));
    tocToggle.removeAttribute('aria-haspopup');
    tocToggle.setAttribute('aria-expanded', String(!tocSidebar.hidden));
  }
  revealTocChapter();
}

function closeToc() {
  if (tocDialog.open) tocDialog.close();
  else desktopTocOpen = false;
  syncToc();
  tocToggle.focus({preventScroll: true});
}

function adjacent(place, step) {
  const books = editions[place.edition].books;
  const index = books.findIndex(book => book.id === place.book);
  const chapter = place.chapter + step;
  if (chapter >= 1 && chapter <= chapterCount(place.edition, books[index])) return {...place, chapter, verse: 1, end: undefined};
  const book = books[index + step];
  if (!book) return null;
  return {...place, book: book.id, chapter: step > 0 ? 1 : chapterCount(place.edition, book), verse: 1, end: undefined};
}

function renderNavigation(place) {
  for (const [id, step] of [['previous', -1], ['next', 1]]) {
    const target = adjacent(place, step);
    const button = $(id);
    button.hidden = !target;
    if (target) {
      button.href = route(target);
      button.setAttribute('aria-label', `${button.textContent} · ${titleFor(target)}`);
    }
  }
}

function enableChapterSwipe() {
  let swipe;

  addEventListener('touchstart', event => {
    swipe = null;
    if (event.touches.length !== 1 || !currentPlace || !reader.contains(event.target) ||
        !window.getSelection()?.isCollapsed) return;
    const {identifier, clientX, clientY} = event.touches[0];
    swipe = {identifier, x: clientX, y: clientY, version: rendering};
  }, {capture: true, passive: true});
  reader.addEventListener('touchmove', event => {
    const touch = event.touches[0];
    if (event.touches.length !== 1 || swipe?.identifier !== touch.identifier) return;
    if (!window.getSelection()?.isCollapsed) { swipe = null; return; }
    const dx = Math.abs(touch.clientX - swipe.x);
    const dy = Math.abs(touch.clientY - swipe.y);
    if (dy > 12 && dy > dx) swipe = null;
    else if (dx > 12 && dx > dy * 1.5 && event.cancelable) event.preventDefault();
  }, {passive: false});
  reader.addEventListener('touchend', event => {
    const touch = event.changedTouches[0];
    if (swipe?.identifier !== touch.identifier) return;
    const {x, y, version} = swipe;
    swipe = null;
    const dx = touch.clientX - x;
    const dy = touch.clientY - y;
    if (version !== rendering || Math.abs(dx) < Math.max(48, Math.abs(dy) * 1.5) ||
        !window.getSelection()?.isCollapsed) return;
    if (event.cancelable) event.preventDefault();
    const target = adjacent(currentPlace, dx < 0 ? 1 : -1);
    if (target) open(target);
  }, {passive: false});
  reader.addEventListener('touchcancel', () => { swipe = null; });
}

function displayText(text, className) {
  const paragraph = document.createElement('p');
  paragraph.className = className;
  if (['study-preview-verse', 'section-paragraph', ''].includes(className)) paragraph.lang = 'ru';
  paragraph.textContent = text;
  return paragraph;
}

function verseBounds(number) {
  const start = Number.parseInt(number, 10);
  return [start, Number.parseInt(number.split(/[-–]/)[1], 10) || start];
}

function isReadableReference(destination) {
  if (!parseRoute(route(destination))) return false;
  if (destination.edition !== 'bible') return true;
  const verses = bibleData[destination.book][destination.chapter];
  return [destination.verse, destination.end ?? destination.verse].every(target => verses.some(([number]) => {
    const [start, end] = verseBounds(number);
    return start <= target && target <= end;
  }));
}

function bibleChapter(place) {
  const references = typeof bibleReferences === 'undefined' ? null : bibleReferences[place.book]?.[place.chapter];
  const verses = bibleData[place.book][place.chapter].map(([number, text]) => {
    const [start, end] = verseBounds(number);
    const entries = new Set();
    for (let verse = start; verse <= end; verse++) {
      for (const reference of references?.[verse]?.split(' ') ?? []) entries.add(reference);
    }
    if (!entries.size) return [number, text];
    const parts = [...entries].flatMap((reference, index) => {
      const [book, chapter, range] = reference.split('.');
      const [verse, end] = range.split('-').map(Number);
      const target = {edition: 'bible', book, chapter: +chapter, verse, ...(end && {end})};
      const label = `${titleFor(target)}:${verse}${end ? `–${end}` : ''}`;
      return [...(index ? [' · '] : []), {text: label, place: target}];
    });
    const note = {text: translate('Ссылки'), title: `${translate('Параллельные места')} · ${titleFor(place)}:${number}`, paragraphs: [parts]};
    return [number, text, [text, ' ', note]];
  });
  return {verses};
}

function syncStudyPanel() {
  if (!activeStudyButton) return;
  if (studyNarrow.matches) {
    studySidebar.hidden = true;
    if (studyNote.parentElement !== studyDialog) studyDialog.append(studyNote);
    if (!studyDialog.open) studyDialog.showModal();
  } else {
    if (studyDialog.open) studyDialog.close();
    if (studyNote.parentElement !== studySidebar) studySidebar.append(studyNote);
    studySidebar.hidden = false;
  }
}

function closeStudyNote(restoreFocus = true) {
  const button = activeStudyButton;
  if (!button) return;
  const top = button.getBoundingClientRect().top;
  activeStudyButton = null;
  button.setAttribute('aria-expanded', 'false');
  if (studyDialog.open) studyDialog.close();
  studySidebar.hidden = true;
  studyBody.replaceChildren();
  if (restoreFocus) {
    if (!studyNarrow.matches) window.scrollBy(0, button.getBoundingClientRect().top - top);
    button.focus({preventScroll: true});
  }
}

function enableStudySwipe() {
  let swipe;

  function resetSwipe() {
    swipe = null;
    studyDialog.classList.remove('swiping');
    studyDialog.style.removeProperty('--study-swipe');
  }

  studyDialog.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || !event.isPrimary || !studyNote.contains(event.target)) return;
    swipe = {id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false};
  });
  studyDialog.addEventListener('pointermove', event => {
    if (swipe?.id !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    if (!swipe.dragging) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 12) return;
      if (dx <= Math.abs(dy) * 1.3) { resetSwipe(); return; }
      swipe.dragging = true;
      studyDialog.classList.add('swiping');
      studyDialog.setPointerCapture(event.pointerId);
    }
    studyDialog.style.setProperty('--study-swipe', `${Math.max(0, dx)}px`);
  });
  studyDialog.addEventListener('pointerup', event => {
    if (swipe?.id !== event.pointerId) return;
    const threshold = Math.min(110, studyDialog.offsetWidth / 3);
    const dismiss = swipe.dragging && event.clientX - swipe.x >= threshold;
    resetSwipe();
    if (dismiss) closeStudyNote();
  });
  studyDialog.addEventListener('pointercancel', event => {
    if (swipe?.id === event.pointerId) resetSwipe();
  });
  studyDialog.addEventListener('close', resetSwipe);
}

async function loadStudyPreview(container, place, edition) {
  try {
    const data = place.edition === 'bible' ? {verses: bibleData[place.book][place.chapter]} : await readEpubChapter(edition.archive, place);
    const verses = data.verses.filter(([number]) => {
      const [start, end] = verseBounds(number);
      return end >= place.verse && start <= (place.end ?? place.verse);
    });
    const lines = verses.map(([number, text]) => {
      const line = displayText(text, 'study-preview-verse');
      const marker = document.createElement('b');
      marker.textContent = `${number} `;
      line.prepend(marker);
      return line;
    });
    if (!lines.length && data.paragraphs?.length) lines.push(displayText(data.paragraphs[0], 'study-preview-verse'));
    container.replaceChildren(...(lines.length ? lines : [displayText(translate('Отрывок можно открыть в полной главе.'), 'study-preview-status')]));
  } catch {
    container.replaceChildren(displayText(translate('Не удалось загрузить отрывок.'), 'study-preview-status'));
  } finally {
    container.setAttribute('aria-busy', 'false');
  }
}

function createStudyPreview(place, origin) {
  const card = document.createElement('section');
  card.className = 'study-preview';
  card.tabIndex = -1;
  const title = document.createElement('h3');
  title.textContent = `${titleFor(place)}:${place.verse}${place.end ? `–${place.end}` : ''}`;
  const body = document.createElement('div');
  const edition = localEditions.get(place.edition);
  const available = place.edition === 'bible' || edition;
  const fullChapter = available ? link(translate('Открыть главу'), route(place), 'button') : link(translate('Открыть главу на сайте Церкви'), sourceFor(place), 'button');
  if (available) {
    fullChapter.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      history.replaceState(history.state, '', route(origin));
      if (fullChapter.hash === location.hash) {
        event.preventDefault();
        void render();
      }
    });
    body.setAttribute('aria-busy', 'true');
    body.append(displayText(translate('Открываю отрывок…'), 'study-preview-status'));
    void loadStudyPreview(body, place, edition);
  } else {
    body.append(displayText(translate('Для предпросмотра добавь эту книгу на устройство.'), 'study-preview-status'));
  }
  card.append(title, body, fullChapter);
  return card;
}

function openStudyNote(button, note, place, verse) {
  if (button === activeStudyButton) { closeStudyNote(); return; }
  const top = button.getBoundingClientRect().top;
  showReadingSettings(false);
  activeStudyButton?.setAttribute('aria-expanded', 'false');
  activeStudyButton = button;
  button.setAttribute('aria-expanded', 'true');
  $('study-note-title').textContent = note.title ?? `${translate('Сноска')} ${verse}${note.marker} · ${note.text}`;
  const origin = {...place, verse, end: undefined};
  const previews = new Map();
  const paragraphs = note.paragraphs.map(parts => {
    const paragraph = document.createElement('p');
    for (const part of parts) {
      if (typeof part === 'string') { paragraph.append(part); continue; }
      if (part.href) { paragraph.append(link(part.text, part.href, 'study-reference')); continue; }
      if (!isReadableReference(part.place)) { paragraph.append(part.text); continue; }
      const key = route(part.place);
      if (!previews.has(key)) previews.set(key, createStudyPreview(part.place, origin));
      const card = previews.get(key);
      const reference = document.createElement('button');
      reference.type = 'button';
      reference.className = 'study-reference';
      reference.textContent = part.text;
      reference.addEventListener('click', () => {
        studyBody.scrollTop += card.getBoundingClientRect().top - studyBody.getBoundingClientRect().top - 5;
        card.focus({preventScroll: true});
      });
      paragraph.append(reference);
    }
    return paragraph;
  });
  studyBody.replaceChildren(...paragraphs, ...previews.values());
  syncStudyPanel();
  studyBody.scrollTop = 0;
  if (!studyNarrow.matches) window.scrollBy(0, button.getBoundingClientRect().top - top);
  studyClose.focus({preventScroll: true});
}

function appendStudyNotes(body, parts, place, verse) {
  for (const part of parts) {
    if (typeof part === 'string') { body.append(part); continue; }
    const button = document.createElement('button');
    button.type = 'button';
    button.className = part.title ? 'study-note-word study-note-verse' : 'study-note-word';
    button.setAttribute('aria-controls', studyNote.id);
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', part.title ?? `${translate('Сноска')} ${verse}${part.marker}: ${part.text}`);
    button.append(part.text);
    if (part.marker) {
      const marker = document.createElement('sup');
      marker.textContent = part.marker;
      button.append(marker);
    }
    button.addEventListener('click', () => openStudyNote(button, part, place, verse));
    body.append(button);
  }
}

function showChapter(place, data, version) {
  const fragment = document.createDocumentFragment();
  if (data.intro?.length) {
    const preface = document.createElement('div');
    preface.className = 'chapter-preface';
    preface.append(...data.intro.map(text => displayText(text, '')));
    fragment.append(preface);
  }
  let firstMarked;
  for (const [number, text, parts] of data.verses) {
    const [start, end] = verseBounds(number);
    const row = document.createElement('p');
    row.className = 'verse';
    row.id = `verse-${number}`;
    row.dataset.verse = String(start);
    const body = document.createElement('span');
    body.className = 'verse-text';
    body.lang = 'ru';
    body.dataset.annotation = route({...place, verse: start, end: end > start ? end : undefined});
    if (parts) appendStudyNotes(body, parts, place, start);
    else body.textContent = text;
    const numberLink = link(number, route({...place, verse: start, end: undefined}), 'verse-number');
    numberLink.setAttribute('aria-label', `${translate('Стих')} ${number}`);
    row.append(numberLink, body);
    if (end >= place.verse && start <= (place.end ?? place.verse) && (place.verse !== 1 || place.end)) {
      row.setAttribute('aria-current', 'true');
      firstMarked ??= row;
    }
    fragment.append(row);
  }
  for (const paragraph of data.paragraphs ?? []) fragment.append(displayText(paragraph, 'section-paragraph'));
  passage.replaceChildren(fragment);
  passage.dispatchEvent(new Event('chapter-shown'));
  renderSource(place, data.rights);
  if (!firstMarked && place.verse > 1) {
    const error = $('jump-error');
    error.textContent = translate('В {chapter} не найден стих {verse}. Открыта глава.', {chapter: titleFor(place), verse: place.verse});
    error.hidden = false;
  }
  savePreference('last', route(firstMarked ? place : {...place, verse: 1, end: undefined}));
  requestAnimationFrame(() => {
    if (version !== rendering) return;
    if (firstMarked) firstMarked.scrollIntoView({block: 'center'});
    else window.scrollTo(0, 0);
    restoredScrollY = window.scrollY;
  });
}

function renderSource(place, rights) {
  const source = $('source-info');
  source.replaceChildren();
  if (rights) source.append(displayText(rights, ''));
  source.append(link(place.edition === 'bible' ? translate('Синодальный перевод · eBible.org') : translate('Открыть на сайте Церкви'), sourceFor(place)));
  if (place.edition === 'bible') {
    const credit = document.createElement('p');
    credit.append(translate('Параллельные места: '), link('OpenBible.info', 'https://www.openbible.info/labs/cross-references/'), ' · ',
      link('CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'),
      translate(' · Выборка до 10 ссылок на стих с пересчётом нумерации по '),
      link('CrossWire JSword', 'https://github.com/crosswire/jsword/blob/master/src/main/resources/org/crosswire/jsword/versification/SynodalProt.properties'), '.');
    source.append(credit);
  }
  source.hidden = false;
}

function showUnavailable(place, message, allowFile = false) {
  passage.replaceChildren(displayText(message, 'reading-message'), link(translate('Открыть официальный текст'), sourceFor(place), 'button primary'));
  if (allowFile) {
    const actions = document.createElement('div');
    actions.className = 'card-actions';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button';
    button.textContent = openBookFile.textContent;
    button.addEventListener('click', () => bookFile.click());
    actions.append(button);
    passage.append(actions);
  }
}

async function render() {
  const version = ++rendering;
  closeStudyNote(false);
  showReadingSettings(false);
  clearTimeout(scrollTimer);
  restoredScrollY = null;
  $('jump-error').hidden = true;
  const hash = location.hash;
  const place = parseRoute(hash);
  const contentsRoute = parseContentsRoute(hash);
  const showSettings = hash === '#settings';
  currentPlace = place;
  reader.hidden = !place;
  library.hidden = Boolean(place || contentsRoute || showSettings);
  settings.hidden = !showSettings;
  jumpForm.hidden = tocToggle.hidden = showSettings;
  tocToggle.textContent = place ? titleFor(place) : translate('Оглавление');
  tocToggle.setAttribute('aria-label', place ? `${translate('Выбрать главу')}, ${titleFor(place)}` : translate('Оглавление'));
  readingSettingsToggle.hidden = showSettings;
  const lastPlace = parseRoute(readPreference('last') ?? '');
  $('read-link').href = place ? hash : lastPlace ? route(lastPlace) : '#bible/GEN/1/1';
  $('read-link').setAttribute('aria-current', place ? 'page' : 'false');
  contents.hidden = !contentsRoute;
  $('home-link').setAttribute('aria-current', library.hidden ? 'false' : 'page');
  $('settings-link').setAttribute('aria-current', showSettings ? 'page' : 'false');
  const book = place && editions[place.edition].books.find(item => item.id === place.book);
  if (book && chapterCount(place.edition, book) > 1) showTocChapters(place.edition, book);
  else showTocBooks(place?.edition);
  markTocChapter();
  syncToc();
  if (showSettings) {
    window.scrollTo(0, 0);
    $('settings-title').focus({preventScroll: true});
    return;
  }
  if (contentsRoute) {
    renderContents(contentsRoute);
    return;
  }
  if (!place) {
    renderLibrary();
    if (hash === '#library') {
      window.scrollTo(0, 0);
      $('library-title').focus({preventScroll: true});
    }
    return;
  }

  $('reader-title').textContent = titleFor(place);
  const collection = place.edition === 'bible' ? translate('Библия · Синодальный перевод') : translate(editions[place.edition].name);
  $('collection-label').replaceChildren(link(collection, `#contents/${place.edition}`));
  $('reader-title').focus({preventScroll: true});
  renderNavigation(place);
  $('source-info').hidden = true;
  passage.setAttribute('aria-busy', 'false');

  if (place.edition === 'bible') {
    showChapter(place, bibleChapter(place), version);
    return;
  }

  const imported = localEditions.get(place.edition);
  if (!imported) {
    showUnavailable(place, translate('Эта книга ещё не добавлена на этом устройстве.'), hosted);
    window.scrollTo(0, 0);
    return;
  }
  passage.replaceChildren(displayText(translate('Открываю главу…'), 'reading-message'));
  passage.setAttribute('aria-busy', 'true');
  try {
    const data = await readEpubChapter(imported.archive, place);
    if (version === rendering) showChapter(place, {...data, rights: imported.rights}, version);
  } catch {
    if (version === rendering) showUnavailable(place, translate('Не удалось открыть локальный текст этой главы.'));
  } finally {
    if (version === rendering) passage.setAttribute('aria-busy', 'false');
  }
}

function showReadingSettings(open) {
  const narrow = studyNarrow.matches;
  const showDialog = open && narrow;
  const container = narrow ? readingSettingsDialog : readingSettingsSidebar;
  if (readingSettingsDialog.open && !showDialog) readingSettingsDialog.close();
  if (readingSettings.parentElement !== container) container.append(readingSettings);
  readingSettingsSidebar.hidden = !open || narrow;
  if (showDialog && !readingSettingsDialog.open) readingSettingsDialog.showModal();
  readingSettingsToggle.setAttribute('aria-expanded', String(open));
  if (narrow) readingSettingsToggle.setAttribute('aria-haspopup', 'dialog');
  else readingSettingsToggle.removeAttribute('aria-haspopup');
}

function closeReadingSettings() {
  showReadingSettings(false);
  readingSettingsToggle.focus({preventScroll: true});
}

function setupReadingSize() {
  const root = document.documentElement;
  const template = $('reading-size-template');
  const controls = [...document.querySelectorAll('[data-reading-size-control]')].map(container => {
    container.append(template.content.cloneNode(true));
    return {
      range: container.querySelector('input[type=range]'),
      exact: container.querySelector('input[type=number]'),
      steps: container.querySelectorAll('[data-size-step]'),
    };
  });
  const min = Number(controls[0].range.min);
  const max = Number(controls[0].range.max);
  let currentSize;

  function applySize(size, editingField) {
    currentSize = size;
    root.style.setProperty('--text-size', size + 'px');
    for (const {range, exact, steps} of controls) {
      range.valueAsNumber = size;
      range.setAttribute('aria-valuetext', size + translate(' пикс.'));
      if (exact !== editingField) exact.valueAsNumber = size;
      for (const button of steps) {
        const next = size + Number(button.dataset.sizeStep);
        button.setAttribute('aria-disabled', String(next < min || next > max));
      }
    }
  }

  function setSize(size, editingField) {
    applySize(Math.max(min, Math.min(max, Math.round(size))), editingField);
    savePreference('text-size', String(currentSize));
  }

  const saved = readPreference('text-size');
  let initialSize = Number(saved);
  if (!Number.isInteger(initialSize) || initialSize < min || initialSize > max) {
    // Match the previous responsive size at this viewport before switching to pixels.
    root.dataset.textSize = saved ?? (readPreference('large-text') === 'true' ? 'large' : 'normal');
    const probe = document.createElement('span');
    probe.hidden = true;
    probe.style.fontSize = 'var(--text-size)';
    document.body.append(probe);
    initialSize = Math.round(parseFloat(getComputedStyle(probe).fontSize));
    probe.remove();
    delete root.dataset.textSize;
  }
  applySize(initialSize);
  addEventListener('reader-language-change', () => applySize(currentSize));

  for (const {range, exact, steps} of controls) {
    function commitExactSize() {
      const size = exact.valueAsNumber;
      if (Number.isFinite(size)) setSize(size);
      else exact.valueAsNumber = currentSize;
    }

    range.addEventListener('input', () => setSize(range.valueAsNumber));
    exact.addEventListener('input', () => {
      if (exact.validity.valid && Number.isFinite(exact.valueAsNumber)) setSize(exact.valueAsNumber, exact);
    });
    exact.addEventListener('change', commitExactSize);
    exact.addEventListener('keydown', event => {
      if (event.key === 'Enter') commitExactSize();
    });
    for (const button of steps) {
      button.addEventListener('click', () => {
        if (button.getAttribute('aria-disabled') !== 'true') setSize(currentSize + Number(button.dataset.sizeStep));
      });
    }
  }
}

function setupReadingFont() {
  const root = document.documentElement;
  const fontSetting = $('reading-font-setting');
  const builtInFonts = [...fontSetting.options].filter(option => !option.disabled).map(option => option.value);
  const fontButtons = readingSettings.querySelectorAll('[data-reading-font-style]');
  const localFontName = $('reading-local-font-name');
  const fontsByStyle = {serif: 'georgia', sans: 'system'};
  const template = $('reading-font-template');
  const forms = [...document.querySelectorAll('[data-reading-font-custom]')].map(container => {
    container.append(template.content.cloneNode(true));
    return container.querySelector('form');
  });

  function applyFont(value) {
    let style;
    if (value.startsWith('local:')) {
      const name = value.slice('local:'.length);
      root.style.setProperty('--text-font', '"' + CSS.escape(name) + '", var(--serif)');
      root.dataset.textFont = fontSetting.value = 'local';
      localFontName.textContent = ' · ' + name;
      for (const form of forms) form.querySelector('input').value = name;
    } else {
      style = value === 'georgia' || value === 'times' ? 'serif' : 'sans';
      fontsByStyle[style] = value;
      root.style.removeProperty('--text-font');
      root.dataset.textFont = fontSetting.value = value;
      localFontName.textContent = '';
    }
    for (const button of fontButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.readingFontStyle === style));
    }
  }

  function setFont(value) {
    applyFont(value);
    savePreference('text-font', value);
  }

  const savedFont = readPreference('text-font');
  const savedLocalFont = savedFont?.startsWith('local:') && savedFont.slice('local:'.length).trim();
  applyFont(builtInFonts.includes(savedFont) || savedLocalFont ? savedFont : fontSetting.value);
  fontSetting.addEventListener('change', () => setFont(fontSetting.value));
  for (const button of fontButtons) {
    button.addEventListener('click', () => setFont(fontsByStyle[button.dataset.readingFontStyle]));
  }
  for (const form of forms) {
    const field = form.querySelector('input');
    form.addEventListener('submit', event => {
      event.preventDefault();
      const name = field.value.trim();
      if (!name) {
        field.value = '';
        field.reportValidity();
        return;
      }
      setFont('local:' + name);
      const disclosure = form.closest('details');
      if (disclosure) {
        disclosure.open = false;
        disclosure.querySelector('summary').focus({preventScroll: true});
      }
    });
  }
}

function reportBookFile(message, error = false) {
  bookFileStatus.textContent = message;
  bookFileStatus.classList.toggle('error', error);
  bookFileStatus.hidden = false;
}

async function loadBookFile(file) {
  bookFile.disabled = openBookFile.disabled = true;
  reportBookFile(translate('Открываю книгу…'));
  try {
    const edition = await inspectEpub(file);
    for (const key of edition.keys) localEditions.set(key, edition);
    const names = edition.keys.map(key => translate(editions[key].name)).join(', ');
    try {
      await saveEpub(file, edition);
      reportBookFile(`${translate('Добавлено')}: ${names}.`);
    } catch {
      reportBookFile(translate('Открыто в этой вкладке: {books}. Браузер не сохранил файл.', {books: names}), true);
    }
    await render();
  } catch (error) {
    reportBookFile(error.message, true);
  } finally {
    bookFile.value = '';
    bookFile.disabled = openBookFile.disabled = false;
  }
}

async function start() {
  setupReadingSize();
  setupReadingFont();
  setupLanguage();
  setupOfflineReading();
  for (const {archive, keys, rights} of await openLocalEditions()) {
    for (const key of keys) localEditions.set(key, {archive, rights});
  }
  await render();
}

function setupOfflineReading() {
  if (!hosted) return;
  $('offline-settings').hidden = false;
  const status = $('offline-status');
  let message = 'Подготовка к работе офлайн…';
  function showStatus(source) {
    message = source;
    status.textContent = translate(source);
  }
  addEventListener('reader-language-change', () => showStatus(message));
  if (!window.isSecureContext || !('serviceWorker' in navigator)) {
    showStatus('Недоступен в этом браузере.');
    return;
  }

  const workers = navigator.serviceWorker;
  const failed = 'Откройте читалку с интернетом, чтобы подготовить её.';
  let registration;
  let cancelCheck;

  function showUnavailable() {
    if (registration.waiting) showStatus('Обновление готово. Закройте все вкладки читалки и откройте её снова.');
    else if (!registration.installing) showStatus(failed);
  }

  function checkOfflineStatus() {
    cancelCheck?.();
    const controller = workers.controller;
    if (!registration || !controller) return;

    const {port1, port2} = new MessageChannel();
    const timeout = setTimeout(showUnavailable, 3000);
    cancelCheck = () => {
      clearTimeout(timeout);
      port1.close();
    };
    port1.onmessage = event => {
      cancelCheck();
      if (event.data === true) showStatus('Готово к работе офлайн.');
      else showUnavailable();
    };
    controller.postMessage('offline-status', [port2]);
  }

  function watchInstallation() {
    const installing = registration.installing;
    installing?.addEventListener('statechange', () => {
      if (installing.state === 'installed' || installing.state === 'redundant') checkOfflineStatus();
      if (installing.state === 'redundant' && !workers.controller) showStatus(failed);
    });
  }

  async function registerWorker() {
    try {
      const next = await workers.register('./service-worker.js', {updateViaCache: 'none'});
      if (registration !== next) {
        registration = next;
        registration.addEventListener('updatefound', watchInstallation);
        watchInstallation();
      }
      checkOfflineStatus();
    } catch {
      if (registration && workers.controller) checkOfflineStatus();
      else showStatus(failed);
    }
  }

  workers.addEventListener('controllerchange', checkOfflineStatus);
  addEventListener('online', () => {
    if (!registration?.active) {
      showStatus('Подготовка к работе офлайн…');
      void registerWorker();
      return;
    }
    checkOfflineStatus();
    void registration.update().catch(() => {});
  });
  void registerWorker();
}

let tocBooks = buildToc();
addEventListener('reader-language-change', () => {
  tocBooks = buildToc();
  showTocBooks();
  bookFileStatus.hidden = true;
});
tocContent.append(tocBooks);
syncToc();
tocToggle.addEventListener('click', () => {
  if (tocNarrow.matches) {
    tocDialog.showModal();
  } else {
    desktopTocOpen = tocSidebar.hidden;
  }
  syncToc();
});
$('toc-close').addEventListener('click', closeToc);
tocDialog.addEventListener('close', syncToc);
tocNarrow.addEventListener('change', syncToc);
studyClose.addEventListener('click', () => closeStudyNote());
enableStudySwipe();
enableChapterSwipe();
studyDialog.addEventListener('cancel', event => {
  event.preventDefault();
  closeStudyNote();
});
studyNarrow.addEventListener('change', syncStudyPanel);
addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (!readingSettingsSidebar.hidden) closeReadingSettings();
  else if (activeStudyButton && !studyDialog.open) closeStudyNote();
});
tocContent.addEventListener('click', event => {
  const anchor = event.target.closest('a');
  if (!anchor || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const destination = parseContentsRoute(anchor.getAttribute('href'));
  if (!destination) {
    if (tocDialog.open) tocDialog.close();
    return;
  }
  event.preventDefault();
  const {edition, book} = destination;
  if (book) {
    showTocChapters(edition, book).focus({preventScroll: true});
    markTocChapter();
    revealTocChapter();
  } else {
    const lastBook = tocContent.dataset.book;
    showTocBooks(edition);
    markTocChapter();
    tocContent.querySelector(`a[href="#contents/${edition}/${lastBook}"]`)?.focus();
  }
});
readingSettingsToggle.addEventListener('click', () => {
  if (readingSettingsToggle.getAttribute('aria-expanded') === 'true') {
    closeReadingSettings();
    return;
  }
  closeStudyNote(false);
  showReadingSettings(true);
  readingSettingsClose.focus({preventScroll: true});
});
readingSettingsClose.addEventListener('click', closeReadingSettings);
readingSettingsDialog.addEventListener('cancel', event => {
  event.preventDefault();
  closeReadingSettings();
});
readingSettingsDialog.addEventListener('click', event => {
  if (event.target === readingSettingsDialog) closeReadingSettings();
});
studyNarrow.addEventListener('change', () => {
  const focused = document.activeElement;
  showReadingSettings(readingSettingsToggle.getAttribute('aria-expanded') === 'true');
  if (readingSettings.contains(focused)) focused.focus({preventScroll: true});
});
openBookFile.addEventListener('click', () => bookFile.click());
bookFile.addEventListener('change', () => {
  const file = bookFile.files[0];
  if (hosted && file && !bookFile.disabled) void loadBookFile(file);
});
addEventListener('hashchange', () => {
  bookFileStatus.hidden = true;
  void render();
});
jumpForm.addEventListener('submit', event => {
  event.preventDefault();
  const destination = parseReference($('jump-input').value, currentPlace?.edition ?? 'bible');
  if (destination && parseRoute(route(destination))) {
    if (tocDialog.open) closeToc();
    open(destination);
  }
  else {
    $('jump-error').textContent = translate('Не удалось найти это место. Попробуй «Ин. 3:16» или «2 Нефий 31:5».');
    $('jump-error').hidden = false;
    $('jump-input').focus();
  }
});
addEventListener('scroll', () => {
  if (!currentPlace || passage.getAttribute('aria-busy') === 'true') return;
  if (window.scrollY === restoredScrollY) return;
  restoredScrollY = null;
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => {
    const verses = [...passage.querySelectorAll('[data-verse]')];
    const headerBottom = document.querySelector('.topbar').getBoundingClientRect().bottom;
    const first = verses.find(row => row.getBoundingClientRect().bottom > headerBottom);
    if (first) savePreference('last', route({...currentPlace, verse: +first.dataset.verse, end: undefined}));
  }, 120);
}, {passive: true});
void start();
