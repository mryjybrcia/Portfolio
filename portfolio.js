'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];

function setupNavigation() {
  const bar = $('.topbar');
  const menu = $('.menu');
  const nav = $('#navigation');
  const mobile = matchMedia('(max-width: 800px)');
  const links = [...all('a', nav), $('.contact-link', bar)];
  const sections = links.map(link => $(link.hash));

  function toggle(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  }

  function resizeMenu() {
    menu.hidden = !mobile.matches;
    toggle(false);
  }

  bar.classList.add('enhanced');
  resizeMenu();
  mobile.addEventListener('change', resizeMenu);
  menu.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    toggle(open);
    if (open) links[0].focus({ preventScroll: true });
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggle(false);
  });
  document.addEventListener('focusin', event => {
    if (!bar.contains(event.target)) toggle(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      toggle(false);
      menu.focus();
    }
  });

  function markSection() {
    const threshold = bar.offsetHeight + Math.min(160, innerHeight / 4);
    let active = 0;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= threshold) active = index;
    });
    // The last section can be shorter than the available screen height.
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 1) active = links.length - 1;
    if (active === links.findIndex(link => link.hasAttribute('aria-current'))) return;
    links.forEach(link => link.removeAttribute('aria-current'));
    links[active]?.setAttribute('aria-current', 'location');
  }
  markSection();
  window.addEventListener('scroll', markSection, { passive: true });
  window.addEventListener('resize', markSection);
}

function setupProjects() {
  const filters = $('.filters');
  const entries = all('[data-category]');
  filters.hidden = false;

  for (const option of all('button', filters)) {
    option.addEventListener('click', () => {
      const category = option.dataset.filter;
      for (const button of all('button', filters)) button.setAttribute('aria-pressed', String(button === option));
      let count = 0;
      for (const entry of entries) {
        entry.hidden = category !== 'all' && !entry.dataset.category.split(' ').includes(category);
        if (!entry.hidden) count++;
      }
      $('#filter-count').textContent = count + (count === 1 ? ' project' : ' projects');
    });
  }

  const dialog = $('#viewer');
  if (!dialog.showModal) return;
  const image = $('#capture');
  const title = $('#project-title');
  const screens = all('[data-screen]', dialog);

  function changeScreen(size) {
    screens.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.screen === size)));
    const suffix = size === 'mobile' ? '-mobile' : '';
    image.src = 'assets/work/' + dialog.dataset.project + suffix + '.webp';
    image.alt = title.textContent + ' homepage on ' + size;
  }
  screens.forEach(button => button.addEventListener('click', () => changeScreen(button.dataset.screen)));

  function previewProject(event, item) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    title.textContent = $('h3', item).textContent;
    dialog.dataset.project = item.dataset.project;
    $('.project-detail', dialog).textContent = $('.detail', item).textContent;
    $('.tools', dialog).textContent = $('.tech', item).textContent;
    $('.notes a', dialog).href = $('.preview', item).href;
    changeScreen(matchMedia('(max-width: 600px)').matches ? 'mobile' : 'desktop');
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  const projects = all('article[data-project]');
  for (const item of projects) {
    const preview = $('.preview', item);
    $('span', preview).hidden = false;
    preview.setAttribute('aria-label', 'Preview ' + $('h3', item).textContent);
    preview.setAttribute('aria-haspopup', 'dialog');
    preview.addEventListener('click', event => previewProject(event, item));
  }
  setupFeaturedProjects(projects, previewProject);
}

// Share project data with the gallery. Only switch on a visitor's request.
function setupFeaturedProjects(projects, previewProject) {
  const feature = $('.feature');
  const open = $('.feature-open', feature);
  const link = $('.feature-link', feature);
  const image = $('img', open);
  const count = $('.feature-count', feature);
  const status = $('[role="status"]', feature);
  let index = 0;

  function showProject(next) {
    index = (next + projects.length) % projects.length;
    const project = projects[index];
    const name = $('h3', project).textContent;
    const url = $('.preview', project).href;
    const src = 'assets/work/' + project.dataset.project + '.webp';
    if (image.getAttribute('src') !== src) image.src = src;
    open.href = url;
    link.href = url;
    $('span', link).textContent = name;
    open.setAttribute('aria-label', 'Preview featured project ' + name);
    count.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(projects.length).padStart(2, '0');
    status.textContent = name + ', project ' + (index + 1) + ' of ' + projects.length;
  }

  open.setAttribute('aria-haspopup', 'dialog');
  open.addEventListener('click', event => previewProject(event, projects[index]));
  for (const button of all('[data-step]', feature)) {
    button.addEventListener('click', () => showProject(index + Number(button.dataset.step)));
  }
  feature.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showProject(index + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  // Start with the project in the static preview, independent of the grid order.
  const first = projects.findIndex(item => $('.preview', item).href === open.href);
  if (first > 0) projects.unshift(...projects.splice(first, 1));
  showProject(0);
  $('.feature-controls', feature).hidden = projects.length < 2;
}

function setupDialogs() {
  for (const dialog of all('dialog')) {
    $('.close', dialog).addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
    });
  }
}

function setupContact() {
  const time = new Intl.DateTimeFormat('en-PH', {
    hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila'
  });
  function showTime() {
    $('#local-time').textContent = time.format(new Date()) + ' PHT';
  }
  showTime();
  setInterval(showTime, 30000);
  $('#year').textContent = new Date().getFullYear();

  if (navigator.clipboard?.writeText) {
    let timer;
    for (const button of all('[data-copy]')) {
      button.hidden = false;
      button.addEventListener('click', async () => {
        const status = $('.copy-status');
        clearTimeout(timer);
        try {
          await navigator.clipboard.writeText(button.dataset.copy);
          status.textContent = button.dataset.copy.includes('@') ? 'Email copied.' : 'Phone number copied.';
        } catch {
          status.textContent = 'Copy unavailable. Select the contact details to copy them manually.';
        }
        timer = setTimeout(() => { status.textContent = ''; }, 3500);
      });
    }
  }

  const form = $('#contact-form');
  const fields = $('#fields');
  const submit = $('button[type="submit"]', form);
  const label = $('span', submit);
  const error = $('.send-error');
  const success = $('.success');

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled || form.elements.botcheck.checked) return;
    for (const field of [form.elements.namedItem('name'), form.elements.message]) {
      if (!field.value.trim()) {
        field.value = '';
        field.reportValidity();
        return;
      }
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    error.hidden = true;
    submit.disabled = true;
    label.textContent = 'Sending…';
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
        signal: controller.signal
      });
      if (!response.ok || !(await response.json()).success) throw new Error('Submission failed');
      fields.hidden = true;
      success.hidden = false;
      success.focus();
    } catch {
      error.hidden = false;
    } finally {
      clearTimeout(timeout);
      submit.disabled = false;
      label.textContent = 'Send message';
    }
  });
  form.addEventListener('reset', () => {
    fields.hidden = false;
    success.hidden = true;
    error.hidden = true;
    form.elements.namedItem('name').focus();
  });
}

// This local FAQ never submits a visitor’s questions to a service.
function setupAssistant() {
  const dialog = $('#assistant');
  if (!dialog.showModal) return;
  const open = $('#ask');
  const form = $('#question');
  const input = $('input', form);
  const log = $('#conversation');
  const contact = ['Get in touch', '#contact'];
  const topics = [
    [/\b(rates?|cost|price|pricing|salary|budget|how much|notice|visa|remote|relocate|start date|quote|freelance)\b/,
      'Mary Joy can discuss timing, work arrangements and pricing directly.', ...contact],
    [/\b(resume|cv|download)\b/, 'Her résumé covers her projects, work history and certificates.', 'Download the PDF', $('a[download]').getAttribute('href')],
    [/\b(github|repos?|source code)\b/, 'You can find her code on GitHub.', 'View GitHub', 'https://github.com/mryjybrcia'],
    [/\b(contact|email|phone|reach|message|call|talk|number)\b/,
      'Email mryjybrcia@gmail.com, call +63 948 292 7936 or send a message using the contact form.', ...contact],
    [/\b(available|availability|hiring|hire|open to|looking for|open for|vacancies)\b/,
      'She’s open to web development projects and IT support roles.', ...contact],
    [/\b(where|city|based|location|located|time ?zone|time|country)\b/,
      'Mary Joy is based in Quezon City, Philippines (UTC+8).', ...contact],
    [/\b(certs?|certificates?|certifications?|training|courses?|education|qualified|qualifications)\b/,
      'Her five course certificates cover Okta, AWS identity management, access governance and AI.', 'View certificates', '#certificates'],
    [/\b(experience|career|years?|how long|worked|history|jobs?|employers?|background|astreya|team lead)\b/,
      'She has 10+ years in IT and support and now works as a Level II IT Helpdesk Analyst at Astreya PH. She previously led 21 agents on the Assurant account.', 'See her roles', '#experience'],
    [/\b(skills?|stack|technologies|languages?|frameworks?|tools?|mern|laravel|react|php|gohighlevel|microsoft|okta|azure|devices?|identity)\b/,
      'She builds with the MERN stack, Laravel, PHP, Tailwind CSS and GoHighLevel. Her IT toolkit includes Microsoft 365, Okta, Azure AD, Jamf, Intune and ServiceNow.', 'View toolkit', '#stack'],
    [/\b(work|projects?|sites?|portfolio|websites?|examples?|clients?|built|booking|ordering)\b/,
      'Her seven client projects include a venue booking flow, a pizza ordering site and a quote form for a welding business. Six have desktop and mobile previews.', 'Explore projects', '#work'],
    [/\b(about|who|does|do|services?|roles?|developer|support|specialties)\b/,
      'Mary Joy builds and maintains client websites and helps teams manage accounts, devices and IT issues.', 'About Mary Joy', '#about'],
    [/\b(hi|hello|hey)\b/, 'Hello! Ask me about Mary Joy’s projects, work experience or skills.'],
    [/\b(thanks|thank you|bye)\b/, 'Thanks for visiting!']
  ];

  function answer(question) {
    const text = question.trim();
    if (!text) return;
    const visitor = document.createElement('p');
    visitor.className = 'visitor';
    visitor.textContent = text;
    const query = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const [, reply, label, url] = topics.find(([pattern]) => pattern.test(query))
      || [null, 'That detail isn’t on this page. You can ask Mary Joy directly.', ...contact];
    const response = document.createElement('p');
    response.textContent = reply;
    if (url) {
      const link = document.createElement('a');
      link.href = url;
      link.textContent = label;
      if (url.startsWith('#')) link.addEventListener('click', () => dialog.close());
      else if (url.endsWith('.pdf')) link.download = '';
      else { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
      response.append(' ', link);
    }
    log.append(visitor, response);
    log.scrollTop = log.scrollHeight;
  }
  open.hidden = false;
  open.addEventListener('click', () => dialog.showModal());
  all('.suggestions button').forEach(button => button.addEventListener('click', () => answer(button.textContent)));
  form.addEventListener('submit', event => {
    event.preventDefault();
    answer(input.value);
    input.value = '';
    input.focus();
  });
}

setupNavigation();
setupDialogs();
setupProjects();
setupContact();
setupAssistant();
