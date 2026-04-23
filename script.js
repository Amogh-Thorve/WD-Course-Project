// Utility selector helpers
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const schemeState = { data: [], filtered: [] };
const newsState = { data: [], filtered: [] };

// Mobile menu
const menuToggle = $('.menu-toggle');
const menu = $('#main-menu');
menuToggle?.addEventListener('click', () => {
  const isOpen = menu.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
});

// Dropdown navigation
const dropdown = $('.dropdown');
const dropdownBtn = $('.dropdown-btn');
dropdownBtn?.addEventListener('click', () => {
  const open = dropdown.classList.toggle('open');
  dropdownBtn.setAttribute('aria-expanded', String(open));
});

// Dark mode
const body = document.body;
const themeToggle = $('#theme-toggle');
const savedTheme = localStorage.getItem('theme');
if (savedTheme === 'dark') body.classList.add('dark');

function updateThemeButton() {
  themeToggle.textContent = body.classList.contains('dark') ? '☀️ Light Mode' : '🌙 Dark Mode';
}
updateThemeButton();

themeToggle?.addEventListener('click', () => {
  body.classList.toggle('dark');
  const newTheme = body.classList.contains('dark') ? 'dark' : 'light';
  localStorage.setItem('theme', newTheme);
  updateThemeButton();
});

// Card renderers
function renderCards(containerId, items, factory) {
  const container = $(`#${containerId}`);
  if (!container) return;
  container.innerHTML = items.length
    ? items.map(factory).join('')
    : '<article class="card"><p>No matching records found.</p></article>';
}

function schemeCard(item) {
  return `
    <article class="card reveal">
      <h3>${item.title}</h3>
      <p><strong>Category:</strong> ${item.category}</p>
      <p>${item.description}</p>
    </article>
  `;
}

function newsCard(item) {
  const date = new Date(item.date).toLocaleDateString('en-IN', {
    year: 'numeric', month: 'short', day: 'numeric'
  });
  return `
    <article class="card reveal">
      <h3>${item.title}</h3>
      <p><strong>Date:</strong> ${date}</p>
      <p>${item.summary}</p>
    </article>
  `;
}

function parseFallbackJson(id) {
  const el = document.getElementById(id);
  if (!el) return [];
  try {
    return JSON.parse(el.textContent.trim());
  } catch {
    return [];
  }
}

async function loadJsonWithFallback(url, fallbackId) {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Fetch failed');
    return await response.json();
  } catch {
    // Works for local file:// opening
    return parseFallbackJson(fallbackId);
  }
}

async function initializeData() {
  const schemesLoading = $('#schemes-loading');
  const newsLoading = $('#news-loading');

  const [schemes, news] = await Promise.all([
    loadJsonWithFallback('data/schemes.json', 'fallback-schemes'),
    loadJsonWithFallback('data/news.json', 'fallback-news')
  ]);

  schemeState.data = schemes;
  schemeState.filtered = schemes;
  newsState.data = news;
  newsState.filtered = news;

  renderCards('schemes-grid', schemeState.filtered, schemeCard);
  renderCards('news-grid', newsState.filtered, newsCard);

  if (schemesLoading) schemesLoading.style.display = 'none';
  if (newsLoading) newsLoading.style.display = 'none';

  revealOnScroll();
}

function filterItems(inputId, state, fields, containerId, cardFactory) {
  const input = $(`#${inputId}`);
  input?.addEventListener('input', () => {
    const query = input.value.trim().toLowerCase();
    state.filtered = state.data.filter(item =>
      fields.some(field => String(item[field]).toLowerCase().includes(query))
    );
    renderCards(containerId, state.filtered, cardFactory);
    revealOnScroll();
  });
}

filterItems('scheme-search', schemeState, ['title', 'category', 'description'], 'schemes-grid', schemeCard);
filterItems('news-search', newsState, ['title', 'summary', 'date'], 'news-grid', newsCard);

// Budget charts
function createCharts() {
  if (typeof Chart === 'undefined') return;

  const allocationCtx = $('#allocationChart');
  const deficitCtx = $('#deficitChart');
  if (!allocationCtx || !deficitCtx) return;

  new Chart(allocationCtx, {
    type: 'doughnut',
    data: {
      labels: ['Infrastructure', 'Education', 'Healthcare', 'Agriculture', 'Defence'],
      datasets: [{
        data: [24, 16, 14, 12, 34],
        backgroundColor: ['#f07f1a', '#0b2d58', '#138808', '#fbbf24', '#64748b']
      }]
    },
    options: {
      plugins: { legend: { position: 'bottom' } },
      responsive: true,
      maintainAspectRatio: false
    }
  });

  new Chart(deficitCtx, {
    type: 'line',
    data: {
      labels: ['2021-22', '2022-23', '2023-24', '2024-25', '2025-26'],
      datasets: [{
        label: 'Fiscal Deficit (% of GDP)',
        data: [6.8, 6.4, 5.9, 5.3, 4.9],
        borderColor: '#0b2d58',
        backgroundColor: 'rgba(11,45,88,0.2)',
        fill: true,
        tension: 0.3
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });
}

// Contact form validation
const contactForm = $('#contact-form');
contactForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = $('#name').value.trim();
  const email = $('#email').value.trim();
  const message = $('#message').value.trim();

  const nameError = $('#name-error');
  const emailError = $('#email-error');
  const messageError = $('#message-error');
  const status = $('#form-status');

  nameError.textContent = '';
  emailError.textContent = '';
  messageError.textContent = '';
  status.textContent = '';

  let valid = true;

  if (name.length < 3) {
    nameError.textContent = 'Please enter at least 3 characters.';
    valid = false;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(email)) {
    emailError.textContent = 'Please enter a valid email address.';
    valid = false;
  }

  if (message.length < 10) {
    messageError.textContent = 'Message should be at least 10 characters.';
    valid = false;
  }

  if (!valid) return;

  status.textContent = 'Your message has been submitted successfully.';
  contactForm.reset();
});

// Simple reveal animation
function revealOnScroll() {
  $$('.reveal').forEach((el) => {
    const top = el.getBoundingClientRect().top;
    if (top < window.innerHeight - 80) el.classList.add('visible');
  });
}

window.addEventListener('scroll', revealOnScroll);

window.addEventListener('DOMContentLoaded', async () => {
  await initializeData();
  createCharts();
  revealOnScroll();
});
