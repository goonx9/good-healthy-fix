const form = document.querySelector('#finder');
const search = document.querySelector('#recipe-search');
const status = document.querySelector('#search-status');
const groups = [...document.querySelectorAll('.recipe-group')];
form.hidden = false;
search.addEventListener('input', () => {
  const words = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  let hits = 0;
  for (const group of groups) {
    const rows = [...group.querySelectorAll('[data-recipe]')];
    const category = group.querySelector('h3').textContent;
    let visible = 0;
    for (const row of rows) {
      const text = (row.querySelector('a').textContent + ' ' + category).toLowerCase();
      row.hidden = !words.every(word => text.includes(word));
      if (!row.hidden) visible++;
    }
    group.hidden = visible === 0;
    hits += visible;
  }
  status.hidden = words.length === 0;
  status.textContent = hits ? hits + (hits === 1 ? ' recipe found' : ' recipes found') : 'No recipes found. Try a dish or ingredient such as chicken.';
});