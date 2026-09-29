// Menu mobile
const toggle = document.querySelector('.nav__toggle');
const links = document.querySelector('.nav__links');

toggle.addEventListener('click', () => {
  const open = links.classList.toggle('is-open');
  toggle.setAttribute('aria-expanded', open);
});
links.querySelectorAll('a').forEach(a =>
  a.addEventListener('click', () => {
    links.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
  })
);

// Filtre des réalisations par compétence
const filters = document.querySelectorAll('.filter');
const cards = document.querySelectorAll('.card');

filters.forEach(btn =>
  btn.addEventListener('click', () => {
    filters.forEach(f => f.classList.remove('is-active'));
    btn.classList.add('is-active');
    const tag = btn.dataset.filter;
    cards.forEach(card => {
      const show = tag === 'all' || card.dataset.tags.split(' ').includes(tag);
      card.classList.toggle('is-hidden', !show);
    });
  })
);

// Année du footer
document.getElementById('year').textContent = new Date().getFullYear();
