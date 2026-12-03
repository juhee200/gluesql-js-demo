(() => {
  'use strict';
  const slides = [...document.querySelectorAll('.slide')];
  const previous = document.getElementById('prev-slide');
  const next = document.getElementById('next-slide');
  const notes = document.getElementById('notes-dialog');
  const overview = document.getElementById('overview-dialog');
  const localDialog = document.getElementById('local-dialog');
  let current = 0;
  let toastTimer;

  function notify(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 2800);
  }

  function resize() {
    const viewport = document.querySelector('.viewport');
    const scale = Math.min(viewport.clientWidth / 1440, viewport.clientHeight / 810);
    document.documentElement.style.setProperty('--deck-scale', String(scale));
  }

  function renderNotes() {
    const slide = slides[current];
    document.getElementById('notes-time').textContent = `${current + 1} / ${slides.length} · ${slide.dataset.section} · ${slide.dataset.time}`;
    document.getElementById('notes-title').textContent = slide.dataset.title;
    document.getElementById('notes-content').textContent = slide.querySelector('.speaker-notes').textContent;
    document.getElementById('notes-prev').disabled = current === 0;
    document.getElementById('notes-next').disabled = current === slides.length - 1;
  }

  function setOriginAnswer(row, revealed) {
    const button = row.querySelector('.origin-reveal');
    const url = row.querySelector('code').textContent;
    const verdict = row.querySelector('[data-origin-answer]').textContent;
    row.classList.toggle('is-revealed', revealed);
    button.setAttribute('aria-expanded', String(revealed));
    button.setAttribute('aria-label', revealed
      ? url + ': ' + verdict + '. 정답 가리기'
      : url + ' 정답 보기');
    row.querySelectorAll('[data-origin-answer]').forEach(answer => { answer.hidden = !revealed; });
    row.querySelectorAll('[data-origin-mask]').forEach(mask => { mask.hidden = revealed; });
  }

  function showSlide(index, updateHash = true) {
    const oldSlide = slides[current];
    const focusWasInSlide = oldSlide.contains(document.activeElement);
    current = Math.max(0, Math.min(slides.length - 1, index));
    if (slides[current] !== oldSlide) {
      slides[current].querySelectorAll('[data-origin-question]').forEach(row => setOriginAnswer(row, false));
    }
    slides.forEach((slide, i) => {
      slide.classList.toggle('is-active', i === current);
      slide.setAttribute('aria-hidden', String(i !== current));
      slide.inert = i !== current;
    });
    previous.disabled = current === 0;
    next.disabled = current === slides.length - 1;
    document.getElementById('slide-count').textContent = `${String(current + 1).padStart(2, '0')} / ${slides.length}`;
    document.getElementById('section-label').textContent = slides[current].dataset.section;
    document.getElementById('progress-fill').style.width = `${(current + 1) / slides.length * 100}%`;
    document.title = `${current + 1}. ${slides[current].dataset.title} · FOSS for All 2026`;
    document.querySelectorAll('.overview-item').forEach((button, i) => button.setAttribute('aria-current', String(i === current)));
    renderNotes();
    if (updateHash && location.hash !== `#${current + 1}`) location.hash = String(current + 1);
    if (focusWasInSlide) document.getElementById('presentation').focus({ preventScroll: true });
    if (matchMedia('(max-width:760px)').matches) window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function readHash() {
    const value = /^#(\d+)$/.exec(location.hash);
    showSlide(value ? Number(value[1]) - 1 : 0, false);
  }

  slides.forEach((slide, i) => {
    slide.setAttribute('role', 'group');
    slide.setAttribute('aria-roledescription', '슬라이드');
    slide.setAttribute('aria-label', `${i + 1} / ${slides.length}: ${slide.dataset.title}`);
    const button = document.createElement('button');
    button.className = 'overview-item';
    const meta = document.createElement('small');
    meta.textContent = `${String(i + 1).padStart(2, '0')} · ${slide.dataset.section}`;
    const title = document.createElement('strong');
    title.textContent = slide.dataset.title;
    button.append(meta, title);
    button.addEventListener('click', () => { overview.close(); showSlide(i); });
    document.getElementById('overview-grid').append(button);
  });

  document.querySelectorAll('[data-origin-question]').forEach(row => {
    const button = row.querySelector('.origin-reveal');
    row.addEventListener('click', () => {
      setOriginAnswer(row, button.getAttribute('aria-expanded') !== 'true');
      button.focus({ preventScroll: true });
    });
  });

  previous.addEventListener('click', () => showSlide(current - 1));
  next.addEventListener('click', () => showSlide(current + 1));
  document.querySelector('.skip-link').addEventListener('click', event => {
    event.preventDefault();
    document.getElementById('presentation').focus({ preventScroll: true });
  });
  document.getElementById('notes-prev').addEventListener('click', () => showSlide(current - 1));
  document.getElementById('notes-next').addEventListener('click', () => showSlide(current + 1));
  document.getElementById('notes-button').addEventListener('click', () => notes.showModal());
  document.getElementById('overview-button').addEventListener('click', () => overview.showModal());
  document.querySelectorAll('.dialog-close').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
  document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  }));

  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else notify('이 브라우저에서는 브라우저 메뉴의 전체 화면을 사용해 주세요.');
    } catch { notify('브라우저 메뉴에서 전체 화면을 켜 주세요.'); }
  }
  document.getElementById('fullscreen-button').addEventListener('click', fullscreen);

  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest('input,textarea,select,[contenteditable="true"]')) return;
    if (document.querySelector('dialog[open]')) return;
    const key = event.key.toLowerCase();
    if (key === 'n') { event.preventDefault(); notes.showModal(); return; }
    if (key === 'g') { event.preventDefault(); overview.showModal(); return; }
    if (key === 'f') { event.preventDefault(); fullscreen(); return; }
    if (event.target.closest('button,a') && [' ', 'enter'].includes(key)) return;
    if (['arrowright', 'pagedown', ' '].includes(key)) { event.preventDefault(); showSlide(current + 1); }
    if (['arrowleft', 'pageup'].includes(key)) { event.preventDefault(); showSlide(current - 1); }
    if (key === 'home') { event.preventDefault(); showSlide(0); }
    if (key === 'end') { event.preventDefault(); showSlide(slides.length - 1); }
  });

  document.querySelectorAll('.copy-button').forEach(button => button.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(button.dataset.copy); notify('설치 명령을 복사했습니다.'); }
    catch { notify('복사할 명령: npm install gluesql'); }
  }));
  document.querySelectorAll('.demo-link').forEach(link => link.addEventListener('click', event => {
    if (link.protocol === 'file:') { event.preventDefault(); localDialog.showModal(); }
  }));

  // Native print includes every slide, including those hidden for presentation.
  window.addEventListener('beforeprint', () => slides.forEach(slide => { slide.inert = false; slide.removeAttribute('aria-hidden'); }));
  window.addEventListener('afterprint', () => showSlide(current, false));
  window.addEventListener('hashchange', readHash);
  window.addEventListener('resize', resize);
  document.documentElement.classList.add('js');
  readHash();
  resize();
})();
