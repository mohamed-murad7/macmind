const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Each section settles into place the first time it is seen.
const seen = new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
}, { rootMargin: '0px 0px -12% 0px' });
$$('[data-reveal]').forEach(el => seen.observe(el));

// A film runs only while it can be seen.
function whileSeen(film, shown = () => true) {
  let near = false;
  const roll = () => near && !calm && !document.hidden && shown() ? film.play().catch(() => {}) : film.pause();
  new IntersectionObserver(([e]) => { near = e.isIntersecting; roll(); }, { threshold: .2 }).observe(film);
  document.addEventListener('visibilitychange', roll);
  return roll;
}
$$('.next video').forEach(film => whileSeen(film));

// Hero: Notch / Smart Care
const seg = $('.seg');
if (seg) {
  const pill = $('.pill', seg);
  const buttons = $$('button', seg);
  const place = () => {
    const on = $('[aria-pressed=true]', seg);
    pill.style.width = on.offsetWidth + 'px';
    pill.style.transform = `translateX(${on.offsetLeft}px)`;
  };
  buttons.forEach(b => b.addEventListener('click', () => {
    buttons.forEach(x => {
      x.setAttribute('aria-pressed', x === b);
      document.getElementById(x.dataset.look).classList.toggle('on', x === b);
    });
    place();
  }));
  new ResizeObserver(place).observe(seg);

  const film = $('.hero video');
  const roll = whileSeen(film, () => film.closest('.look').classList.contains('on'));
  buttons.forEach(b => b.addEventListener('click', roll));
}

// The highlights: they move on by themselves while they are on screen, until paused.
const track = $('.track');
if (track) {
  const cards = $$('.card', track);
  const play = $('.play');
  const every = i => (cards[i].dataset.for || 6) * 1000;   // a card with a film stays until it ends
  let current = 0, elapsed = 0, last = 0, visible = false, playing = !calm, target = null;

  const dots = cards.map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Highlight ${i + 1}`);
    b.innerHTML = '<span><i></i></span>';
    b.addEventListener('click', () => go(i));
    $('.dots-nav').append(b);
    return b;
  });

  const middle = c => c.offsetLeft - track.offsetLeft - (track.clientWidth - c.offsetWidth) / 2;

  function mark(i) {
    const v = $('video', cards[i]);
    if (v && i !== current) v.currentTime = 0;
    current = i;
    elapsed = 0;
    cards.forEach((c, n) => c.classList.toggle('cur', n === i));
    dots.forEach((d, n) => {
      d.classList.toggle('on', n === i);
      n === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current');
    });
    film();
  }
  function go(i) {
    target = i;
    track.scrollTo({ left: middle(cards[i]), behavior: calm ? 'auto' : 'smooth' });
    mark(i);
  }
  function film() {
    cards.forEach((c, i) => {
      const v = $('video', c);
      if (v) visible && playing && i === current ? v.play().catch(() => {}) : v.pause();
    });
  }
  function setPlaying(on) {
    playing = on;
    play.classList.toggle('paused', !on);
    play.setAttribute('aria-label', on ? 'Pause highlights' : 'Play highlights');
    film();
  }

  // A swipe chooses the card nearest the middle; a scroll started by `go` keeps its own target.
  track.addEventListener('scroll', () => {
    const at = cards.reduce((best, c, i) =>
      Math.abs(middle(c) - track.scrollLeft) < Math.abs(middle(cards[best]) - track.scrollLeft) ? i : best, 0);
    if (target !== null) { if (at === target) target = null; return; }
    if (at !== current) mark(at);
  }, { passive: true });
  track.addEventListener('pointerdown', () => { target = null; });
  track.addEventListener('wheel', () => { target = null; }, { passive: true });
  track.addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    go(Math.min(cards.length - 1, Math.max(0, current + step)));
  });
  play.addEventListener('click', () => setPlaying(!playing));
  addEventListener('resize', () => track.scrollTo({ left: middle(cards[current]), behavior: 'instant' }));

  function tick(now) {
    if (!visible) return;
    if (playing && !document.hidden) elapsed += Math.min(now - last, 100);
    last = now;
    if (elapsed >= every(current)) go((current + 1) % cards.length);
    dots[current].style.setProperty('--p', elapsed / every(current));
    requestAnimationFrame(tick);
  }
  new IntersectionObserver(([e]) => {
    const was = visible;
    visible = e.isIntersecting;
    film();
    if (visible && !was) { last = performance.now(); requestAnimationFrame(tick); }
  }, { threshold: .4 }).observe(track);

  mark(0);
  setPlaying(playing);
}

// See everything MacMind does
const toggle = $('.toggle');
if (toggle) {
  const list = $('#list');
  const open = on => {
    toggle.setAttribute('aria-expanded', on);
    list.classList.toggle('open', on);
    list.inert = !on;
  };
  toggle.addEventListener('click', () => open(!list.classList.contains('open')));
  $$('[data-open-list]').forEach(a => a.addEventListener('click', () => open(true)));
  if (location.hash === '#everything') open(true);
}
