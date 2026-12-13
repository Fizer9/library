const bibleBooks = [
  ['GEN','Бытие','Быт'], ['EXO','Исход','Исх'], ['LEV','Левит','Лев'], ['NUM','Числа','Чис','Числ'], ['DEU','Второзаконие','Втор'],
  ['JOS','Иисус Навин','Нав','Иисуса Навина'], ['JDG','Судьи','Суд'], ['RUT','Руфь','Руф'],
  ['1SA','1 Царств','1 Цар'], ['2SA','2 Царств','2 Цар'], ['1KI','3 Царств','3 Цар'], ['2KI','4 Царств','4 Цар'],
  ['1CH','1 Паралипоменон','1 Пар'], ['2CH','2 Паралипоменон','2 Пар'], ['EZR','Ездра','Езд'], ['NEH','Неемия','Неем'],
  ['EST','Есфирь','Есф'], ['JOB','Иов'], ['PSA','Псалтирь','Пс','Псалтырь','Псалом'], ['PRO','Притчи','Притч'],
  ['ECC','Екклесиаст','Еккл'], ['SNG','Песнь песней','Песн'], ['ISA','Исаия','Ис','Исайя'], ['JER','Иеремия','Иер'],
  ['LAM','Плач Иеремии','Плач'], ['EZK','Иезекииль','Иез'], ['DAN','Даниил','Дан'], ['HOS','Осия','Ос'], ['JOL','Иоиль','Иоил'],
  ['AMO','Амос','Ам'], ['OBA','Авдий','Авд'], ['JON','Иона','Ион'], ['MIC','Михей','Мих'], ['NAM','Наум','Наум'],
  ['HAB','Аввакум','Авв'], ['ZEP','Софония','Соф'], ['HAG','Аггей','Агг'], ['ZEC','Захария','Зах'], ['MAL','Малахия','Мал'],
  ['MAT','От Матфея','Матфея','Мф','Матфей'], ['MRK','От Марка','Марка','Мк','Марк'], ['LUK','От Луки','Луки','Лк','Лука'],
  ['JHN','От Иоанна','Иоанна','Ин','Иоанн'], ['ACT','Деяния','Деян'], ['JAS','Иакова','Иак'],
  ['1PE','1 Петра','1 Пет'], ['2PE','2 Петра','2 Пет'], ['1JN','1 Иоанна','1 Ин'], ['2JN','2 Иоанна','2 Ин'], ['3JN','3 Иоанна','3 Ин'],
  ['JUD','Иуды','Иуд'], ['ROM','Римлянам','Рим'], ['1CO','1 Коринфянам','1 Кор'], ['2CO','2 Коринфянам','2 Кор'],
  ['GAL','Галатам','Гал'], ['EPH','Ефесянам','Еф'], ['PHP','Филиппийцам','Флп'], ['COL','Колоссянам','Кол'],
  ['1TH','1 Фессалоникийцам','1 Фес','1 Сол'], ['2TH','2 Фессалоникийцам','2 Фес','2 Сол'], ['1TI','1 Тимофею','1 Тим'], ['2TI','2 Тимофею','2 Тим'],
  ['TIT','Титу','Тит'], ['PHM','Филимону','Флм'], ['HEB','Евреям','Евр'], ['REV','Откровение','Откр','Апокалипсис'],
].map(([id, name, ...aliases], i) => ({id, name, aliases, group: i < 39 ? 'Ветхий Завет' : 'Новый Завет'}));

const church = 'https://www.churchofjesuschrist.org/study/scriptures/';
const editions = {
  bible: {name: 'Библия', subtitle: 'Синодальный перевод', books: bibleBooks},
  bofm: {
    name: 'Книга Мормона', path: 'bofm',
    books: [
      ['1-ne','1 Нефий',22,'1 Неф'], ['2-ne','2 Нефий',33,'2 Неф'], ['jacob','Иаков',7,'Иак'], ['enos','Енос',1], ['jarom','Иаром',1],
      ['omni','Омний',1], ['w-of-m','Слова Мормона',1,'Сл М'], ['mosiah','Мосия',29,'Мос'], ['alma','Алма',63],
      ['hel','Геламан',16,'Гел'], ['3-ne','3 Нефий',30,'3 Неф'], ['4-ne','4 Нефий',1,'4 Неф'], ['morm','Мормон',9,'Морм'],
      ['ether','Ефер',15], ['moro','Мороний',10,'Морон'],
    ],
  },
  dc: {
    name: 'Учение и Заветы', path: 'dc-testament',
    books: [['dc','Учение и Заветы',138,'У и З','УиЗ','УЗ'], ['od','Официальное заявление',2]],
  },
  pgp: {
    name: 'Драгоценная Жемчужина', path: 'pgp',
    books: [
      ['moses','Моисей',8,'Моис'], ['abr','Авраам',5,'Авр'], ['js-m','Джозеф Смит — от Матфея',1,'ДжС—М','ДжС–Мф'],
      ['js-h','Джозеф Смит — История',1,'ДжС—И','Ист'], ['a-of-f','Символы веры',1,'Симв веры','С. В.'], ['fac','Факсимиле Авраама',3],
    ],
  },
};

for (const edition of Object.values(editions)) {
  if (edition.path) {
    edition.books = edition.books.map(([id, name, count, ...aliases]) => ({id, name, count, aliases}));
  }
}

const englishBookNames = {
  'GEN': ['Genesis', 'Gen'],
  'EXO': ['Exodus', 'Ex'],
  'LEV': ['Leviticus', 'Lev'],
  'NUM': ['Numbers', 'Num'],
  'DEU': ['Deuteronomy', 'Deut'],
  'JOS': ['Joshua', 'Josh'],
  'JDG': ['Judges', 'Judg'],
  'RUT': ['Ruth', 'Ru'],
  '1SA': ['1 Samuel', '1Sam'],
  '2SA': ['2 Samuel', '2Sam'],
  '1KI': ['1 Kings', '1Kgs'],
  '2KI': ['2 Kings', '2Kgs'],
  '1CH': ['1 Chronicles', '1Chr'],
  '2CH': ['2 Chronicles', '2Chr'],
  'EZR': ['Ezra', 'Ezr'],
  'NEH': ['Nehemiah', 'Neh'],
  'EST': ['Esther', 'Esth'],
  'JOB': ['Job'],
  'PSA': ['Psalms', 'Ps', 'Psalm'],
  'PRO': ['Proverbs', 'Prov'],
  'ECC': ['Ecclesiastes', 'Eccl'],
  'SNG': ['Song of Solomon', 'Song'],
  'ISA': ['Isaiah', 'Isa'],
  'JER': ['Jeremiah', 'Jer'],
  'LAM': ['Lamentations', 'Lam'],
  'EZK': ['Ezekiel', 'Ezek'],
  'DAN': ['Daniel', 'Dan'],
  'HOS': ['Hosea', 'Hos'],
  'JOL': ['Joel'],
  'AMO': ['Amos'],
  'OBA': ['Obadiah', 'Obad'],
  'JON': ['Jonah', 'Jon'],
  'MIC': ['Micah', 'Mic'],
  'NAM': ['Nahum', 'Nah'],
  'HAB': ['Habakkuk', 'Hab'],
  'ZEP': ['Zephaniah', 'Zeph'],
  'HAG': ['Haggai', 'Hag'],
  'ZEC': ['Zechariah', 'Zech'],
  'MAL': ['Malachi', 'Mal'],
  'MAT': ['Matthew', 'Matt', 'Mt'],
  'MRK': ['Mark', 'Mk'],
  'LUK': ['Luke', 'Lk'],
  'JHN': ['John', 'Jn'],
  'ACT': ['Acts'],
  'JAS': ['James', 'Jas'],
  '1PE': ['1 Peter', '1Pet'],
  '2PE': ['2 Peter', '2Pet'],
  '1JN': ['1 John', '1Jn'],
  '2JN': ['2 John', '2Jn'],
  '3JN': ['3 John', '3Jn'],
  'JUD': ['Jude'],
  'ROM': ['Romans', 'Rom'],
  '1CO': ['1 Corinthians', '1Cor'],
  '2CO': ['2 Corinthians', '2Cor'],
  'GAL': ['Galatians', 'Gal'],
  'EPH': ['Ephesians', 'Eph'],
  'PHP': ['Philippians', 'Phil'],
  'COL': ['Colossians', 'Col'],
  '1TH': ['1 Thessalonians', '1Thess'],
  '2TH': ['2 Thessalonians', '2Thess'],
  '1TI': ['1 Timothy', '1Tim'],
  '2TI': ['2 Timothy', '2Tim'],
  'TIT': ['Titus', 'Tit'],
  'PHM': ['Philemon', 'Phlm'],
  'HEB': ['Hebrews', 'Heb'],
  'REV': ['Revelation', 'Rev'],
  '1-ne': ['1 Nephi', '1Ne'],
  '2-ne': ['2 Nephi', '2Ne'],
  'jacob': ['Jacob'],
  'enos': ['Enos'],
  'jarom': ['Jarom'],
  'omni': ['Omni'],
  'w-of-m': ['Words of Mormon', 'WoM'],
  'mosiah': ['Mosiah', 'Mos'],
  'alma': ['Alma'],
  'hel': ['Helaman', 'Hel'],
  '3-ne': ['3 Nephi', '3Ne'],
  '4-ne': ['4 Nephi', '4Ne'],
  'morm': ['Mormon', 'Morm'],
  'ether': ['Ether'],
  'moro': ['Moroni', 'Moro'],
  'dc': ['Doctrine and Covenants', 'D&C', 'DC'],
  'od': ['Official Declaration', 'OD'],
  'moses': ['Moses'],
  'abr': ['Abraham', 'Abr'],
  'js-m': ['Joseph Smith—Matthew', 'JS-M'],
  'js-h': ['Joseph Smith—History', 'JS-H'],
  'a-of-f': ['Articles of Faith', 'AoF'],
  'fac': ['Facsimile', 'Fac'],
};

function bookLabel(book) {
  return interfaceLanguage === 'en' ? englishBookNames[book.id][0] : book.name;
}

function normalizeName(name) {
  return name.toLowerCase().replaceAll('ё', 'е').replace(/[\u0300-\u036f]/g, '').replace(/[^а-яa-z0-9]/g, '');
}

function parseReference(input, preferredEdition) {
  const match = input.trim().match(/^(.+?)\s+(\d+)(?:[:.]\s*(\d+)(?:\s*[-–—]\s*(\d+))?)?$/u);
  if (!match) return null;
  const [, rawName, chapter, verse, end] = match;
  const name = normalizeName(rawName);
  const order = [preferredEdition, ...Object.keys(editions).filter(id => id !== preferredEdition)];
  for (const edition of order) {
    const book = editions[edition]?.books.find(item => [item.name, ...item.aliases, ...englishBookNames[item.id]].some(alias => normalizeName(alias) === name));
    if (book) return {edition, book: book.id, chapter: Number(chapter), verse: Number(verse ?? 1), ...(end && {end: Number(end)})};
  }
  return null;
}

const studyBookNames = [...new Set(Object.values(editions).flatMap(edition => edition.books.flatMap(book => [book.name, ...book.aliases])))]
  .sort((a, b) => b.length - a.length)
  .map(name => name.match(/[\p{L}\d]+/gu).join(String.raw`[\s.\-–—]*`))
  .join('|');
const studyVerse = String.raw`(\d{1,3})(?:\s*[-–—]\s*(\d{1,3})(?![\d:]))?(?![\d:])`;

function splitStudyReferences(text, previous = null) {
  const named = new RegExp(String.raw`(?<![\p{L}\d])(?:(ПДжС)\s*[-–—]\s*)?(${studyBookNames})\.?\s+(\d{1,3})\s*:\s*${studyVerse}`, 'giu');
  const continuation = new RegExp(String.raw`([;,]\s*)(?:(\d{1,3})\s*:\s*)?${studyVerse}`, 'y');
  const parts = [];
  let cursor = 0;

  function addReference(start, end, place) {
    if (start > cursor) parts.push(text.slice(cursor, start));
    parts.push({text: text.slice(start, end), place});
    cursor = end;
  }

  function addContinuations(place) {
    continuation.lastIndex = cursor;
    for (let match; (match = continuation.exec(text));) {
      const [, separator, chapter, verse, end] = match;
      if (!chapter && separator.startsWith(';')) break;
      place = {edition: place.edition, book: place.book, chapter: chapter ? +chapter : place.chapter, verse: +verse, ...(end && {end: +end})};
      addReference(match.index + separator.length, continuation.lastIndex, place);
    }
  }

  if (previous) addContinuations(previous);
  named.lastIndex = cursor;
  for (let match; (match = named.exec(text));) {
    const [, otherTranslation, name, chapter, verse, end] = match;
    if (otherTranslation) continue;
    const place = parseReference(`${name} ${chapter}:${verse}${end ? `–${end}` : ''}`, 'bible');
    if (!place) continue;
    addReference(match.index, named.lastIndex, place);
    addContinuations(place);
    named.lastIndex = cursor;
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return parts;
}

function sourceFor(place) {
  const edition = editions[place.edition];
  if (!edition.path) {
    const chapter = String(place.chapter).padStart(place.book === 'PSA' ? 3 : 2, '0');
    return `https://ebible.org/russyn/${place.book}${chapter}.htm#V${place.verse}`;
  }
  const part = place.book === 'fac' ? `abr/fac-${place.chapter}` : `${place.book}/${place.chapter}`;
  const url = new URL(`${church}${edition.path}/${part}`);
  url.searchParams.set('lang', 'rus');
  if (place.book !== 'fac') {
    url.searchParams.set('id', place.end ? `p${place.verse}-p${place.end}` : `p${place.verse}`);
    url.hash = `p${place.verse}`;
  }
  return url.href;
}
