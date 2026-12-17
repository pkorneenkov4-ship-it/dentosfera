'use strict';
const SITE_ROOT = new URL('.', document.querySelector('script[src$="script.js"]').src);

const menuButton = document.querySelector('.menu-toggle');
const menu = document.querySelector('#mobile-menu');
function closeMenu() {
  menu.hidden = true;
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Открыть меню');
}
menuButton.addEventListener('click', () => {
  const open = menu.hidden;
  menu.hidden = !open;
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
});
menu.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && !menu.hidden) { closeMenu(); menuButton.focus(); } });
matchMedia('(min-width: 961px)').addEventListener('change', event => { if (event.matches) closeMenu(); });

const dialog = document.querySelector('#detail-dialog');
const dialogContent = document.querySelector('#dialog-content');
let previousFocus;
function openDialog(markup) {
  previousFocus = document.activeElement;
  dialogContent.innerHTML = markup;
  dialog.showModal();
  document.body.classList.add('modal-open');
}
document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});
dialog.addEventListener('close', () => {
  dialog.querySelector('video')?.pause();
  dialogContent.replaceChildren();
  document.body.classList.remove('modal-open');
  previousFocus?.focus();
});

const doctors = {
  fomchenko: { name: 'Фомченко Алёна Игоревна', image: 'fomchenko.webp', description: 'Стоматолог, эндодонтист-микроскопист, гигиенист. Занимается лечением каналов под увеличением и профессиональной гигиеной.', service: 'Лечение зубов' },
  rumyantsev: { name: 'Румянцев Иван Дмитриевич', image: 'rumyantsev.webp', description: 'Стоматолог-хирург, имплантолог. Направления работы — имплантация и хирургическое лечение.', service: 'Имплантация' },
  vetoshko: { name: 'Ветошко Владимир Иванович', image: 'vetoshko.webp', description: 'Стоматолог-ортопед. Занимается восстановлением зубов с помощью коронок и протезирования.', service: 'Коронки и протезирование' }
};
function bookLink(service) {
  return `<a class="button primary" href="${new URL('index.html#appointment', SITE_ROOT).href}" data-book="${service}">Записаться на приём <span aria-hidden="true">↗</span></a>`;
}
document.addEventListener('click', event => {
  const doctor = event.target.closest('[data-doctor]');
  const caseButton = event.target.closest('[data-case]');
  const book = event.target.closest('[data-book]');
  if (doctor) {
    const item = doctors[doctor.dataset.doctor];
    openDialog(`<h2 id="dialog-title">${item.name}</h2><img src="${new URL('assets/portrait-' + item.image, SITE_ROOT).href}" alt="${item.name}" width="900" height="1125"><p>${item.description}</p>${bookLink(item.service)}`);
  }
  if (caseButton) {
    const inlay = caseButton.dataset.case === 'inlay';
    const title = inlay ? 'Восстановить разрушенную часть зуба' : 'Заменить несколько отсутствующих зубов';
    openDialog(`<h2 id="dialog-title">${title}</h2><img src="${new URL('assets/', SITE_ROOT).href}${inlay ? 'case-inlay.webp' : 'case-implants.webp'}" alt="${title}" width="1200" height="800"><p>Пример из практики клиники. Накладка восстанавливает часть зуба, а конструкция на имплантатах заменяет отсутствующие зубы. Возможность лечения и ожидаемый результат обсуждаются индивидуально.</p>${bookLink(inlay ? 'Коронки и протезирование' : 'Имплантация')}`);
  }
  if (event.target.closest('[data-video]')) openDialog(`<h2 id="dialog-title">Загляните в Дентосферу</h2><video controls playsinline preload="metadata" poster="${new URL('assets/clinic.webp', SITE_ROOT).href}"><source src="${new URL('assets/clinic.mp4', SITE_ROOT).href}" type="video/mp4">Ваш браузер не поддерживает видео.</video>`);
  if (book) dialog.close();
});

document.querySelector('#year').textContent = new Date().getFullYear();

// Optional provider URLs come from integrations.js, not from user input.
const booking = window.DENTOSFERA_INTEGRATIONS?.booking;
const bookingMount = booking && document.getElementById(booking.mountId);
function safeHttps(value) {
  try { const url = new URL(value); return url.protocol === 'https:' ? url.href : null; }
  catch { return null; }
}
if (bookingMount) {
  const embedUrl = safeHttps(booking.embedUrl);
  const bookingUrl = safeHttps(booking.bookingUrl);
  if (embedUrl) {
    const frame = document.createElement('iframe');
    frame.src = embedUrl;
    frame.title = 'Запись на приём — ПроДокторов / МедТочка';
    frame.className = 'booking-frame';
    frame.loading = 'lazy';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    bookingMount.replaceChildren(frame);
    const fallback = document.createElement('a');
    fallback.className = 'button light';
    fallback.href = bookingUrl || 'tel:+74812229650';
    fallback.textContent = bookingUrl ? 'Открыть запись в отдельном окне ↗' : 'Позвонить для записи ↗';
    if (bookingUrl) { fallback.target = '_blank'; fallback.rel = 'noopener noreferrer'; }
    bookingMount.append(fallback);
  } else if (bookingUrl) {
    const action = bookingMount.querySelector('a');
    action.href = bookingUrl;
    action.target = '_blank';
    action.rel = 'noopener noreferrer';
    action.textContent = 'Выбрать время приёма ↗';
    bookingMount.querySelector('p').textContent = 'Выберите врача и свободное время в сервисе онлайн-записи.';
  }
}

const readingButtons = document.querySelectorAll('.reading-toggle');
function setReadingMode(enabled) {
  document.documentElement.dataset.reading = String(enabled);
  document.querySelectorAll('.reading-settings').forEach(panel => { panel.hidden = !enabled; });
  readingButtons.forEach(button => {
    button.setAttribute('aria-pressed', String(enabled));
    button.textContent = enabled ? 'Обычная версия' : 'Удобное чтение';
  });
  try { localStorage.setItem('dentosfera-reading', String(enabled)); } catch {}
}
try { setReadingMode(localStorage.getItem('dentosfera-reading') === 'true'); } catch {}
readingButtons.forEach(button => button.addEventListener('click', () => setReadingMode(button.getAttribute('aria-pressed') !== 'true')));
function saveReadingSettings() {
  const settings = {
    size: document.querySelector('select[data-reading-size]')?.value || '20',
    palette: document.querySelector('select[data-reading-palette]')?.value || 'default',
    images: document.querySelector('input[data-reading-images]')?.checked ? 'hidden' : 'visible'
  };
  document.documentElement.dataset.readingSize = settings.size;
  document.documentElement.dataset.readingPalette = settings.palette;
  document.documentElement.dataset.readingImages = settings.images;
  try { localStorage.setItem('dentosfera-reading-settings', JSON.stringify(settings)); } catch {}
}
try {
  const settings = JSON.parse(localStorage.getItem('dentosfera-reading-settings') || 'null');
  if (settings) {
    document.querySelector('select[data-reading-size]').value = settings.size === '24' ? '24' : '20';
    document.querySelector('select[data-reading-palette]').value = ['default','dark','light'].includes(settings.palette) ? settings.palette : 'default';
    document.querySelector('input[data-reading-images]').checked = settings.images === 'hidden';
  }
} catch {}
document.addEventListener('change', event => {
  if (event.target.matches('[data-reading-size],[data-reading-palette],[data-reading-images]')) saveReadingSettings();
});
saveReadingSettings();

const searchForm = document.querySelector('[data-site-search]');
const searchIndex = [
  ['Лечение зубов', 'Боль, кариес, пломба, каналы, терапевт, Фомченко, стоимость', 'services/lechenie-zubov.html'],
  ['Имплантация', 'Нет зуба, имплантат, хирург, Румянцев, стоимость', 'services/implantaciya.html'],
  ['Коронки и протезирование', 'Разрушенный зуб, накладка, протез, жевание, Ветошко, стоимость', 'services/koronki-i-protezy.html'],
  ['Профессиональная гигиена', 'Чистка, налёт, камень, кровоточивость, Фомченко, стоимость', 'services/gigiena.html'],
  ['Удаление зубов', 'Хирург, Румянцев, зуб мудрости, стоимость', 'services/udalenie-zubov.html'],
  ['3D-диагностика', 'Рентген, снимок, томография, КЛКТ, цена', 'services/diagnostika.html'],
  ['Как добраться', 'Карта, адрес, Смоленск, Шевченко 71, телефон, контакты, время', 'index.html#contacts'],
  ['Цены', 'Прейскурант, стоимость лечения, консультация', 'patients.html#prices'],
  ['Документы пациентам', 'Лицензия, договор, права, политика, персональные данные, образование', 'patients.html#documents'],
  ['Запись на приём', 'Консультация, первый визит, ПроДокторов, МедТочка', 'index.html#appointment'],
  ['Команда клиники', 'Врачи, Фомченко, Румянцев, Ветошко', 'index.html#doctors']
];
if (searchForm) {
  const input = searchForm.querySelector('input');
  const results = document.querySelector('#search-results');
  const count = document.querySelector('#search-count');
  const normalise = text => text.toLocaleLowerCase('ru').replaceAll('ё', 'е');
  function searchSite() {
    const query = normalise(input.value.trim());
    const terms = query.split(/\s+/).filter(Boolean);
    const matches = searchIndex.filter(item => terms.every(term => normalise(item.slice(0, 2).join(' ')).includes(term)));
    results.replaceChildren();
    matches.forEach(([title, description, path]) => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = new URL(path, SITE_ROOT).href;
      link.textContent = title;
      const summary = document.createElement('p');
      summary.textContent = description;
      item.append(link, summary);
      results.append(item);
    });
    count.textContent = matches.length ? `Найдено разделов: ${matches.length}` : 'Ничего не найдено. Попробуйте «зуб», «цена» или «документы».';
  }
  searchForm.addEventListener('submit', event => { event.preventDefault(); searchSite(); });
  input.addEventListener('input', searchSite);
  searchSite();
}
// One quiet accent entrance per section; all content stays visible without JS.
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('is-in-view'); observer.unobserve(entry.target); } }), { threshold: .12 });
  document.querySelectorAll('.section').forEach(section => observer.observe(section));
}
