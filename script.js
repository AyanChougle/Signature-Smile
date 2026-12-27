const CLINIC_WHATSAPP = '919326857044';
const MIN_MINUTES_LEFT = 30; // hide a slot for today once less than this remains
const MAX_MONTHS_AHEAD = 6;

/* ---------- Mobile menu ---------- */
const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.navlinks');

function setMenu(open) {
  nav.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
const menuIsOpen = () => nav.classList.contains('open');

menuButton.addEventListener('click', () => setMenu(!menuIsOpen()));
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuIsOpen()) {
    setMenu(false);
    menuButton.focus();
  }
});
document.addEventListener('click', event => {
  if (menuIsOpen() && !event.target.closest('.site-header')) setMenu(false);
});

document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- Floating WhatsApp button: step aside for the form and footer ---------- */
const floating = document.querySelector('.floating-wa');
if (floating && 'IntersectionObserver' in window) {
  const covered = new Set();
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => entry.isIntersecting ? covered.add(entry.target) : covered.delete(entry.target));
    floating.classList.toggle('is-hidden', covered.size > 0);
  });
  document.querySelectorAll('#appointment, .footer').forEach(el => observer.observe(el));
}

/* ---------- Movement ---------- */
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Headings, curves and photos play once when they come into view.
const revealTargets = document.querySelectorAll('.reveal, .photo, .treatments, .hours, .faq-list, .booking-form');
if ('IntersectionObserver' in window) {
  const revealer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('in');
    revealer.unobserve(entry.target);
  }), { threshold: 0.12 });
  revealTargets.forEach(el => revealer.observe(el));
} else {
  revealTargets.forEach(el => el.classList.add('in'));
}

// Scroll movement eases towards the real scroll position, so it glides instead of jumping.
const drifting = [...document.querySelectorAll('[data-drift]')];
const siteHeader = document.querySelector('.site-header');
const heroPhoto = document.querySelector('.hero-photo');
const steps = document.querySelector('.steps');
const stepItems = steps ? [...steps.children] : [];
const clamp = value => Math.min(1, Math.max(0, value));
let shownY = window.scrollY;
let frame = 0;
function glide() {
  const target = window.scrollY;
  shownY = reducedMotion.matches || Math.abs(target - shownY) < 0.3 ? target : shownY + (target - shownY) * 0.12;
  const lag = target - shownY;
  siteHeader.classList.toggle('is-stuck', target > 12);
  if (!reducedMotion.matches) {
    const height = window.innerHeight;
    if (heroPhoto && shownY < height * 1.3) heroPhoto.style.setProperty('--drop', clamp(shownY / height).toFixed(4));
    drifting.forEach(img => {
      const box = img.parentElement.getBoundingClientRect();
      const top = box.top + lag;
      if (top + box.height < -200 || top > height + 200) return;
      const progress = (top + box.height / 2 - height / 2) / (height / 2 + box.height / 2);
      img.style.translate = `0 ${(Math.max(-1, Math.min(1, progress)) * -5).toFixed(3)}%`;
    });
    if (steps) {
      const walk = clamp((height * 0.8 - (steps.getBoundingClientRect().top + lag)) / (height * 0.45));
      steps.style.setProperty('--walk', walk.toFixed(4));
      stepItems.forEach((item, index) => item.classList.toggle('on', walk > 0.02 + index * 0.33));
    }
  }
  frame = shownY === target ? 0 : requestAnimationFrame(glide);
}
const startGlide = () => { if (!frame) frame = requestAnimationFrame(glide); };
window.addEventListener('scroll', startGlide, { passive: true });
window.addEventListener('resize', startGlide);
glide();

// Items in a list follow one another in.
document.querySelectorAll('.treatments, .hours tbody, .faq-list').forEach(list =>
  [...list.children].forEach((item, index) => item.style.setProperty('--i', index)));

// Moving review bar: a copy of the reviews follows the first set so the loop has no gap.
// It slows to a stop on hover, on keyboard focus or with the Pause button.
const marquee = document.querySelector('.marquee');
if (marquee) {
  const track = marquee.querySelector('.track');
  const copy = track.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  marquee.append(copy);
  const toggle = document.querySelector('.marquee-toggle');
  let paused = false;
  let resting = false;
  let rate = 1;
  let easing = 0;
  const ease = () => {
    const goal = paused || resting ? 0 : 1;
    rate = Math.abs(goal - rate) < 0.02 ? goal : rate + (goal - rate) * 0.09;
    [track, copy].forEach(el => el.getAnimations().forEach(motion => { motion.playbackRate = rate; }));
    easing = rate === goal ? 0 : requestAnimationFrame(ease);
  };
  const settle = () => { if (!easing) easing = requestAnimationFrame(ease); };
  toggle.addEventListener('click', () => {
    paused = !paused;
    toggle.textContent = paused ? 'Play' : 'Pause';
    settle();
  });
  [['pointerenter', true], ['pointerleave', false], ['focus', true], ['blur', false]].forEach(([type, value]) =>
    marquee.addEventListener(type, event => {
      if (event.pointerType === 'touch') return;
      resting = value;
      settle();
    }));
}

// Answers open and close smoothly.
document.querySelectorAll('.faq-list details').forEach(item => {
  const answer = item.querySelector('.answer');
  let running;
  item.querySelector('summary').addEventListener('click', event => {
    if (reducedMotion.matches || !answer.animate) return;
    event.preventDefault();
    const opening = !item.open || item.classList.contains('closing');
    const from = item.open ? answer.offsetHeight : 0;
    if (running) running.cancel();
    item.classList.toggle('closing', !opening);
    item.open = true;
    running = answer.animate(
      { height: [`${from}px`, `${opening ? answer.scrollHeight : 0}px`] },
      { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' }
    );
    running.onfinish = () => {
      if (!opening) item.open = false;
      item.classList.remove('closing');
    };
  });
});

/* ---------- Appointment form ---------- */
if (document.getElementById('booking-form')) {
  const form = document.getElementById('booking-form');
  const { name: nameField, date: dateField, time: timeField, reason: reasonField, notes: notesField } =
    Object.fromEntries(['name', 'date', 'time', 'reason', 'notes'].map(n => [n, form.elements.namedItem(n)]));
  const statusText = document.getElementById('form-status');
  const fallbackLink = document.getElementById('form-fallback');

  // "Today" and "now" are always the clinic's time (Mumbai), wherever the visitor is.
  function clinicNow() {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata', hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
    }).formatToParts(new Date()).map(p => [p.type, p.value]));
    return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
  }

  function updateDateLimits() {
    const { date } = clinicNow();
    const max = new Date(`${date}T00:00:00Z`);
    max.setUTCMonth(max.getUTCMonth() + MAX_MONTHS_AHEAD);
    dateField.min = date;
    dateField.max = max.toISOString().slice(0, 10);
  }

  function toMinutes(text) {
    const [, h, m, half] = text.match(/(\d+):(\d+) (am|pm)/);
    return (Number(h) % 12 + (half === 'pm' ? 12 : 0)) * 60 + Number(m);
  }

  // Sunday is evening only; today's finished slots are no longer offered.
  function updateTimeSlots() {
    const now = clinicNow();
    const isSunday = dateField.value && new Date(`${dateField.value}T00:00:00Z`).getUTCDay() === 0;
    [...timeField.options].slice(1).forEach(option => {
      const [start, end] = option.value.split(' – ').map(toMinutes);
      const closed = isSunday && start < 18 * 60;
      const passed = dateField.value === now.date && end - now.minutes < MIN_MINUTES_LEFT;
      option.disabled = option.hidden = Boolean(closed || passed);
    });
    if (timeField.selectedOptions[0]?.disabled) {
      timeField.value = '';
      setError(timeField, 'That time is not available on this day. Please choose another.');
    }
  }
  const noSlotsLeft = () => [...timeField.options].slice(1).every(option => option.disabled);

  function setError(field, message) {
    document.getElementById(`e-${field.name}`).textContent = message;
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }

  const checks = {
    name: () => nameField.value.trim() ? '' : 'Please enter your name.',
    date: () => {
      if (!dateField.value) return 'Please choose a date.';
      if (dateField.value < dateField.min) return 'Please choose today or a later date.';
      if (dateField.value > dateField.max) return `Please choose a date within the next ${MAX_MONTHS_AHEAD} months.`;
      return noSlotsLeft() ? 'No times are left today. Please choose another day.' : '';
    },
    time: () => timeField.value ? '' : 'Please choose a time.',
    reason: () => reasonField.value ? '' : 'Please choose a reason.'
  };
  const required = [nameField, dateField, timeField, reasonField];

  updateDateLimits();
  updateTimeSlots();

  form.addEventListener('input', event => {
    const field = event.target;
    if (field === dateField) {
      updateDateLimits();
      updateTimeSlots();
    }
    if (field.getAttribute('aria-invalid') && !checks[field.name]()) setError(field, '');
    // Details changed: the earlier message is out of date.
    statusText.textContent = '';
    fallbackLink.hidden = true;
  });

  // "Enquire" links choose the matching reason in the form.
  document.querySelectorAll('[data-reason]').forEach(link => link.addEventListener('click', () => {
    reasonField.value = link.dataset.reason;
    setError(reasonField, '');
  }));

  function buildMessage() {
    const date = new Intl.DateTimeFormat('en-IN', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
    }).format(new Date(`${dateField.value}T00:00:00Z`));
    const notes = notesField.value.trim();
    const details = [
      `Name: ${nameField.value.trim()}`,
      `Preferred date: ${date}`,
      `Preferred time: ${timeField.value}`,
      `Reason: ${reasonField.value}`
    ];
    if (notes) details.push(`Additional note: ${notes}`);
    return [
      'Hello Signature Smile Dental Clinic, I would like to request an appointment.',
      details.join('\n'),
      'Please confirm availability. I understand this request is not confirmed until the clinic replies.'
    ].join('\n\n');
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    updateDateLimits();
    updateTimeSlots();
    required.forEach(field => setError(field, checks[field.name]()));
    const firstInvalid = required.find(field => field.getAttribute('aria-invalid'));
    if (firstInvalid) {
      statusText.textContent = '';
      fallbackLink.hidden = true;
      firstInvalid.focus();
      return;
    }
    const url = `https://wa.me/${CLINIC_WHATSAPP}?text=${encodeURIComponent(buildMessage())}`;
    fallbackLink.href = url;
    fallbackLink.hidden = false;
    const popup = window.open(url, '_blank');
    if (popup) popup.opener = null;
    statusText.textContent = popup
      ? 'Your message is ready in WhatsApp. Press send there to reach the clinic.'
      : 'Your browser blocked the new tab. Use the link below to open WhatsApp.';
  });
}
