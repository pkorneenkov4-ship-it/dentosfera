// Temporary QA harness appended to a copy of index.html by verify.ps1.
window.addEventListener('load', () => {
  const checks = {};
  const test = (name, action) => { try { checks[name] = Boolean(action()); } catch (error) { checks[name] = error.message; } };
  test('noHorizontalOverflow', () => document.documentElement.scrollWidth <= innerWidth);
  test('allImagesLoaded', () => [...document.images].every(i => i.complete && i.naturalWidth > 0));
  test('allAnchorTargetsExist', () => [...document.querySelectorAll('a[href^="#"]')].every(a => document.getElementById(a.hash.slice(1))));
  test('oneH1', () => document.querySelectorAll('h1').length === 1);
  test('menuOpens', () => { document.querySelector('.menu-toggle').click(); return !document.querySelector('#mobile-menu').hidden; });
  test('menuClosesOnNavigation', () => { document.querySelector('#mobile-menu a').click(); return document.querySelector('#mobile-menu').hidden; });
  test('sixServicePages', () => document.querySelectorAll('a.service-card[href^="services/"]').length === 6);
  test('locationFollowsHero', () => document.querySelector('.hero').nextElementSibling.id === 'contacts');
  test('realYandexMap', () => document.querySelector('#contacts iframe').src.includes('oid=182151556778'));
  test('bookingMount', () => !!document.querySelector('#prodoctorov-widget') && !document.querySelector('#appointment-form'));
  test('doctorDialog', () => { document.querySelector('[data-doctor="rumyantsev"]').click(); const result = document.querySelector('#dialog-title').textContent.includes('Румянцев'); document.querySelector('.dialog-close').click(); return result; });
  test('focusInsideModal', () => { document.querySelector('[data-doctor]').click(); const result=document.querySelector('dialog').contains(document.activeElement); document.querySelector('.dialog-close').click(); return result; });
  test('caseDialog', () => { document.querySelector('[data-case]').click(); const result = !!document.querySelector('dialog img'); document.querySelector('.dialog-close').click(); return result; });
  test('videoDialog', () => { document.querySelector('[data-video]').click(); const result = !!document.querySelector('dialog video source'); document.querySelector('.dialog-close').click(); return result; });
  test('readingToggle', () => { const b=document.querySelector('.reading-toggle');b.click();const result=document.documentElement.dataset.reading==='true';b.click();return result; });
  const output = document.createElement('pre');
  output.id = 'qa-results';
  output.style.whiteSpace = 'pre-wrap';
  output.style.overflowWrap = 'anywhere';
  output.textContent = JSON.stringify({ width: innerWidth, height: innerHeight, scrollWidth: document.documentElement.scrollWidth, checks });
  document.body.append(output);
});
