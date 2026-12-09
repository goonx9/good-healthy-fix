const controls = document.querySelector('.catalog-controls');
const search = document.querySelector('#recipe-search');
const written = document.querySelector('#written-only');
const status = document.querySelector('#search-status');
const more = document.querySelector('#show-more');
const filters = [...document.querySelectorAll('.catalog-nav a')];
const cards = [...document.querySelectorAll('.catalog-card')];
const pageSize = 18;
let limit = pageSize;

function normalize(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function categoryFromHash() {
  const hash = location.hash.slice(1);
  return cards.some(card => card.dataset.category === hash) ? hash : 'all';
}

function render() {
  const category = categoryFromHash();
  const words = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
  let matches = 0;
  let shown = 0;
  for (const card of cards) {
    const contents = normalize(card.textContent + ' ' + card.dataset.keywords);
    const match = (category === 'all' || card.dataset.category === category) &&
      (!written.checked || card.dataset.written === 'yes') &&
      words.every(word => contents.includes(word));
    if (match) matches++;
    card.hidden = !match || matches > limit;
    if (!card.hidden) shown++;
  }
  for (const filter of filters) {
    const active = (filter.dataset.filter || filter.hash.slice(1)) === category;
    if (active) filter.setAttribute('aria-current', 'true');
    else filter.removeAttribute('aria-current');
  }
  status.hidden = false;
  status.textContent = matches ? 'Showing ' + shown + ' of ' + matches + (matches === 1 ? ' result' : ' results') : 'No recipes found. Try a different search or category.';
  more.hidden = shown >= matches;
}
function reset() {
  limit = pageSize;
  render();
}
controls.hidden = false;
search.addEventListener('input', reset);
written.addEventListener('change', reset);
window.addEventListener('hashchange', reset);
more.addEventListener('click', () => { limit += pageSize; render(); });
render();