/* ── RENDER ── */

function render() {
  const saved = getSaved();
  const data = merge(PROFILE, saved);
  setPageMeta(data);
  renderHero(data);
  renderAbout(data);
  renderTimeline(data);
  renderSkills(data);
  renderEducation(data);
  renderContact(data);
  initScrollEffects();
  initNav();
  initEditMode();
  initCardTilt();
}

function setPageMeta(d) {
  document.getElementById('page-title').textContent = d.name + ' · Career Profile';
  document.getElementById('nav-name').textContent = d.name;
  document.getElementById('footer-name').textContent = '© ' + new Date().getFullYear() + ' ' + d.name;
}

function calcTotalExperience(timeline) {
  if (!timeline || !timeline.length) return null;
  const M = { jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11 };
  const parseStart = (period) => {
    const s = period.split(/\s*[–—\-]+\s*/)[0].trim().toLowerCase();
    const yr = s.match(/\d{4}/);
    if (!yr) return null;
    const mo = s.match(/[a-z]+/);
    return { year: parseInt(yr[0]), month: mo ? (M[mo[0].slice(0,3)] ?? 0) : 0 };
  };
  let earliest = null;
  timeline.forEach(e => {
    if (!e.period) return;
    const s = parseStart(e.period);
    if (!s) return;
    if (!earliest || s.year < earliest.year || (s.year === earliest.year && s.month < earliest.month)) earliest = s;
  });
  if (!earliest) return null;
  const now = new Date();
  const yrs = Math.floor(((now.getFullYear() - earliest.year) * 12 + (now.getMonth() - earliest.month)) / 12);
  return yrs > 0 ? yrs + '+' : null;
}

function typewriter(el, text, speed) {
  el.textContent = '';
  el.classList.add('typing');
  let i = 0;
  const tick = () => {
    el.textContent = text.slice(0, ++i);
    if (i < text.length) setTimeout(tick, speed || 28);
    else el.classList.remove('typing');
  };
  setTimeout(tick, 700);
}

function animateStats() {
  document.querySelectorAll('.stat-chip').forEach(chip => {
    const node = chip.firstChild;
    if (!node) return;
    const raw = node.textContent.trim();
    const num = parseFloat(raw);
    if (isNaN(num)) return;
    const suffix = raw.replace(/[\d.]/g, '');
    const dur = 1200, start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / dur, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      node.textContent = Math.floor(ease * num) + suffix;
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

function renderHero(d) {
  document.getElementById('hero-name').textContent = d.name;
  document.getElementById('hero-title').textContent = d.title;
  document.getElementById('hero-subtitle').textContent = d.subtitle;
  const taglineEl = document.getElementById('hero-tagline');
  typewriter(taglineEl, d.tagline);

  // auto-inject calculated years experience into stats
  const yearsExp = calcTotalExperience(d.timeline);
  const stats = (d.stats || []).map(s =>
    (yearsExp && /years?\s+exp/i.test(s.label)) ? { ...s, value: yearsExp } : s
  );

  const statsEl = document.getElementById('hero-stats');
  statsEl.innerHTML = stats.map(s =>
    `<div class="stat-chip">${s.value}<span>${s.label}</span></div>`
  ).join('');

  // photo
  const photoSrc = saved_photo() || d.photo;
  setPhoto(photoSrc);

  animateStats();
}

function setPhoto(src) {
  const img = document.getElementById('profile-photo');
  const fallback = document.getElementById('photo-fallback');
  if (src && src !== 'assets/profile.jpg') {
    img.src = src;
    img.classList.remove('hidden');
    fallback.classList.add('hidden');
    img.onerror = () => { img.classList.add('hidden'); fallback.classList.remove('hidden'); showFallbackInitial(); };
  } else {
    const testImg = new Image();
    testImg.onload = () => { img.src = src; img.classList.remove('hidden'); fallback.classList.add('hidden'); };
    testImg.onerror = () => { img.classList.add('hidden'); fallback.classList.remove('hidden'); showFallbackInitial(); };
    testImg.src = src;
  }
}

function showFallbackInitial() {
  const name = document.getElementById('hero-name').textContent || '?';
  document.getElementById('photo-fallback').textContent = name.charAt(0).toUpperCase();
}

function renderAbout(d) {
  const el = document.getElementById('about-text');
  if (el) el.textContent = d.about || '';
}

function renderTimeline(d) {
  const list = document.getElementById('timeline-list');
  list.innerHTML = (d.timeline || []).map((entry, i) => `
    <div class="timeline-entry" style="transition-delay:${i * 0.08}s">
      <div class="timeline-dot"></div>
      <div class="timeline-card">
        <div class="timeline-meta">
          <div class="timeline-period editable-dyn" data-type="timeline" data-idx="${i}" data-field="period">${entry.period}</div>
          ${calcDuration(entry.period) ? `<div class="timeline-duration">${calcDuration(entry.period)}</div>` : ''}
        </div>
        <div class="timeline-role editable-dyn" data-type="timeline" data-idx="${i}" data-field="role">${entry.role}</div>
        <div class="timeline-company">
          <span class="editable-dyn" data-type="timeline" data-idx="${i}" data-field="company">${entry.company}</span>
          ${entry.location ? `<span class="loc-sep"> &nbsp;·&nbsp; </span><span class="editable-dyn" data-type="timeline" data-idx="${i}" data-field="location">${entry.location}</span>` : ''}
        </div>
        <ul class="timeline-achievements">
          ${(entry.achievements || []).filter(a => a.trim()).map(a => `<li>${a}</li>`).join('')}
        </ul>
        <textarea class="achievements-editor" data-idx="${i}" placeholder="One bullet point per line…" rows="4" spellcheck="true"></textarea>
        <div class="timeline-tags">
          ${(entry.tags || []).map((t, ti) => `<span class="tag editable-dyn" data-type="timeline" data-idx="${i}" data-field="tag-${ti}">${t}</span>`).join('')}
        </div>
      </div>
    </div>
  `).join('');
}

function calcDuration(period) {
  if (!period) return '';
  const M = { jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11 };
  const parse = (s) => {
    s = s.trim().toLowerCase();
    if (/present|current|now/.test(s)) { const n = new Date(); return { year: n.getFullYear(), month: n.getMonth() }; }
    const yr = s.match(/\d{4}/);
    if (!yr) return null;
    const mo = s.match(/[a-z]+/);
    const mIdx = mo ? (M[mo[0].slice(0, 3)] ?? 0) : 0;
    return { year: parseInt(yr[0]), month: mIdx };
  };
  const parts = period.split(/\s*[–—\-]+\s*/);
  if (parts.length < 2) return '';
  const s = parse(parts[0]), e = parse(parts[1]);
  if (!s || !e) return '';
  const total = (e.year - s.year) * 12 + (e.month - s.month);
  if (total <= 0) return '';
  const yrs = Math.floor(total / 12), mos = total % 12;
  if (yrs === 0) return `${mos} mo`;
  if (mos === 0) return `${yrs} yr${yrs > 1 ? 's' : ''}`;
  return `${yrs} yr${yrs > 1 ? 's' : ''} ${mos} mo`;
}

const SKILL_LEVELS = {
  'MES & Software': 95,
  'Validation & Testing': 93,
  'Standards & Compliance': 91,
  'Programming': 80,
  'Methodologies': 85,
};

function renderSkills(d) {
  const grid = document.getElementById('skills-grid');
  grid.innerHTML = Object.entries(d.skills || {}).map(([cat, badges]) => `
    <div class="skill-group" data-level="${SKILL_LEVELS[cat] ?? 88}">
      <div class="skill-group-title">${cat}</div>
      <div class="skill-bar"><div class="skill-bar-fill"></div></div>
      <div class="skill-badges">
        ${badges.map(b => `<span class="skill-badge">${b}</span>`).join('')}
      </div>
    </div>
  `).join('');
}

function renderEducation(d) {
  const list = document.getElementById('edu-list');
  list.innerHTML = (d.education || []).map((e, i) => {
    const text = e.text || [e.degree, e.institution, e.year].filter(Boolean).join(' · ');
    if (!text.trim()) return '';
    return `
      <div class="edu-item">
        <p class="edu-text editable-dyn" data-type="education" data-idx="${i}" data-field="text">${text}</p>
        <button class="edu-delete-btn" data-idx="${i}" title="Delete" aria-label="Delete entry">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
    `;
  }).join('');

  // add-entry button (only rendered here; shown/hidden via CSS)
  if (!document.getElementById('edu-add-btn')) {
    const btn = document.createElement('button');
    btn.id = 'edu-add-btn';
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Add Entry`;
    btn.addEventListener('click', () => {
      const saved = getSaved();
      const data = merge(PROFILE, saved);
      const edu = collectEducation();
      edu.push({ text: 'New entry — click to edit' });
      saved.education = edu;
      localStorage.setItem('profile_edits', JSON.stringify(saved));
      renderEducation(merge(PROFILE, getSaved()));
    });
    list.parentElement.appendChild(btn);
  }

  // delete handler
  list.querySelectorAll('.edu-delete-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const edu = collectEducation();
      edu.splice(parseInt(btn.dataset.idx), 1);
      const saved = getSaved();
      saved.education = edu;
      localStorage.setItem('profile_edits', JSON.stringify(saved));
      renderEducation(merge(PROFILE, getSaved()));
    });
  });
}

function renderContact(d) {
  const c = d.contact || {};
  const links = [];
  if (c.email) links.push(`
    <a href="mailto:${c.email}" class="contact-btn primary">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22,6 12,13 2,6"/></svg>
      ${c.email}
    </a>`);
  if (c.linkedin) links.push(`
    <a href="${c.linkedin}" target="_blank" rel="noopener" class="contact-btn secondary">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg>
      LinkedIn
    </a>`);
  if (c.github) links.push(`
    <a href="${c.github}" target="_blank" rel="noopener" class="contact-btn secondary">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/></svg>
      GitHub
    </a>`);
  document.getElementById('contact-links').innerHTML = links.join('');
}

/* ── SCROLL EFFECTS ── */

function initScrollEffects() {
  // timeline entry slide-in
  const obs = new IntersectionObserver(
    (recs) => recs.forEach(r => { if (r.isIntersecting) { r.target.classList.add('visible'); obs.unobserve(r.target); } }),
    { threshold: 0.12 }
  );
  document.querySelectorAll('.timeline-entry').forEach(e => obs.observe(e));

  // skill bar fill on scroll
  const skillObs = new IntersectionObserver((recs) => recs.forEach(r => {
    if (!r.isIntersecting) return;
    const fill = r.target.querySelector('.skill-bar-fill');
    if (fill) fill.style.width = (r.target.dataset.level || 85) + '%';
    skillObs.unobserve(r.target);
  }), { threshold: 0.3 });
  document.querySelectorAll('.skill-group').forEach(g => skillObs.observe(g));
}

/* ── SCROLL PROGRESS BAR ── */

function initScrollProgress() {
  const bar = document.getElementById('scroll-progress');
  if (!bar) return;
  window.addEventListener('scroll', () => {
    const pct = scrollY / (document.body.scrollHeight - innerHeight) * 100;
    bar.style.width = Math.min(pct, 100) + '%';
  }, { passive: true });
}

/* ── 3D CARD TILT ── */

function initCardTilt() {
  if (window.matchMedia('(hover: none)').matches) return;
  document.querySelectorAll('.timeline-card, .skill-group, .about-card, .contact-card').forEach(card => {
    let rafId;
    card.addEventListener('mousemove', e => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width  - 0.5;
        const y = (e.clientY - r.top)  / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateY(${x * 5}deg) rotateX(${-y * 4}deg) translateY(-2px)`;
      });
    });
    card.addEventListener('mouseleave', () => {
      cancelAnimationFrame(rafId);
      card.style.transform = '';
    });
  });
}

/* ── NAV ── */

function initNav() {
  const navbar = document.getElementById('navbar');
  const toggle = document.getElementById('nav-toggle');
  const links = document.getElementById('nav-links');
  const navAnchors = links.querySelectorAll('a[href^="#"]');
  const sections = Array.from(navAnchors).map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);

  // active section highlight on scroll
  const onScroll = () => {
    navbar.classList.toggle('scrolled', window.scrollY > 20);
    let current = sections[0];
    sections.forEach(s => { if (window.scrollY >= s.offsetTop - 120) current = s; });
    navAnchors.forEach(a => {
      const isActive = a.getAttribute('href') === '#' + current.id;
      a.classList.toggle('active', isActive);
      a.parentElement.classList.toggle('active', isActive);
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  toggle.addEventListener('click', () => links.classList.toggle('open'));
  navAnchors.forEach(a => a.addEventListener('click', () => links.classList.remove('open')));
}

/* ── EDIT MODE ── */

let editMode = false;

function initEditMode() {
  const fab = document.getElementById('edit-fab');
  const fabLabel = document.getElementById('edit-fab-label');
  const exportBtn = document.getElementById('export-btn');
  const photoInput = document.getElementById('photo-input');

  fab.addEventListener('click', () => {
    editMode = !editMode;
    document.body.classList.toggle('edit-mode', editMode);
    fabLabel.textContent = editMode ? 'Done Editing' : 'Edit Profile';

    if (editMode) {
      document.querySelectorAll('.editable, .editable-dyn').forEach(el => {
        el.contentEditable = 'true';
        el.spellcheck = true;
      });
      // hide bullet lists and show textareas; populate from saved data (not DOM)
      const currentData = merge(PROFILE, getSaved());
      document.querySelectorAll('.timeline-achievements').forEach(ul => { ul.style.display = 'none'; });
      document.querySelectorAll('.achievements-editor').forEach(ta => {
        const idx = parseInt(ta.dataset.idx);
        const entry = currentData.timeline && currentData.timeline[idx];
        ta.value = entry && entry.achievements ? entry.achievements.join('\n') : '';
      });
    } else {
      document.querySelectorAll('.editable, .editable-dyn').forEach(el => {
        el.contentEditable = 'false';
        el.blur();
      });
      persistEdits();
      // re-render timeline so the <ul> reflects textarea edits
      const data = merge(PROFILE, getSaved());
      renderTimeline(data);
      initScrollEffects();
    }
  });

  // auto-save on input (editable fields and achievement textareas)
  document.addEventListener('input', (e) => {
    if (!editMode) return;
    if (e.target.classList.contains('editable') || e.target.classList.contains('editable-dyn') || e.target.classList.contains('achievements-editor')) {
      persistEdits();
    }
  });

  exportBtn.addEventListener('click', exportData);

  photoInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      localStorage.setItem('profile_photo', dataUrl);
      setPhoto(dataUrl);
    };
    reader.readAsDataURL(file);
  });
}

function persistEdits() {
  const edits = {};
  document.querySelectorAll('.editable[data-field]').forEach(el => {
    edits[el.dataset.field] = el.textContent.trim();
  });
  edits.timeline = collectTimeline();
  edits.education = collectEducation();
  localStorage.setItem('profile_edits', JSON.stringify(edits));
}

function collectTimeline() {
  const base = merge(PROFILE, getSaved()).timeline.map(e => ({
    ...e,
    achievements: [...(e.achievements || [])],
    tags: [...(e.tags || [])]
  }));
  base.forEach((entry, i) => {
    const get = (f) => {
      const el = document.querySelector(`.editable-dyn[data-type="timeline"][data-idx="${i}"][data-field="${f}"]`);
      return el ? el.textContent.trim() : null;
    };
    ['period', 'role', 'company', 'location'].forEach(f => { if (get(f) !== null) entry[f] = get(f); });

    // read achievements from the textarea (one line per bullet)
    const ta = document.querySelector(`.achievements-editor[data-idx="${i}"]`);
    if (ta) entry.achievements = ta.value.split('\n').map(s => s.trim()).filter(Boolean);

    const tagEls = document.querySelectorAll(`.editable-dyn[data-type="timeline"][data-idx="${i}"][data-field^="tag-"]`);
    entry.tags = Array.from(tagEls).map(el => el.textContent.trim()).filter(Boolean);
  });
  return base;
}

function collectEducation() {
  return Array.from(document.querySelectorAll('.editable-dyn[data-type="education"][data-field="text"]'))
    .map(el => ({ text: el.textContent.trim() }))
    .filter(e => e.text);
}

function getSaved() {
  try { return JSON.parse(localStorage.getItem('profile_edits') || '{}'); } catch { return {}; }
}

function saved_photo() {
  return localStorage.getItem('profile_photo') || null;
}

function merge(base, overrides) {
  const out = Object.assign({}, base);
  Object.keys(overrides).forEach(k => { out[k] = overrides[k]; });
  return out;
}

/* ── EXPORT ── */

function exportData() {
  const saved = getSaved();
  const data = merge(PROFILE, saved);
  const photo = saved_photo();

  let photoNote = '';
  if (photo && photo.startsWith('data:')) {
    photoNote = `  // NOTE: You changed your photo in the browser. To publish it:\n  // 1. Save it as assets/profile.jpg and upload to GitHub.\n  // 2. Then change the line below back to: photo: "assets/profile.jpg"\n  photo: "assets/profile.jpg", // ← update if you renamed your photo\n`;
  } else {
    photoNote = `  photo: ${JSON.stringify(data.photo || 'assets/profile.jpg')},\n`;
  }

  const js = `const PROFILE = {
  name: ${JSON.stringify(data.name)},
  title: ${JSON.stringify(data.title)},
  subtitle: ${JSON.stringify(data.subtitle)},
  tagline: ${JSON.stringify(data.tagline)},
  about: ${JSON.stringify(data.about)},
  stats: ${JSON.stringify(data.stats, null, 4).replace(/\n/g, '\n  ')},
${photoNote}
  timeline: ${JSON.stringify(data.timeline, null, 4).replace(/\n/g, '\n  ')},

  skills: ${JSON.stringify(data.skills, null, 4).replace(/\n/g, '\n  ')},

  education: ${JSON.stringify(data.education, null, 4).replace(/\n/g, '\n  ')},

  contact: ${JSON.stringify(data.contact, null, 4).replace(/\n/g, '\n  ')}
};
`;

  const blob = new Blob([js], { type: 'text/javascript' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'data.js';
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ── RESUME IMPORT ── */

function initResumeImport() {
  const input = document.getElementById('resume-input');
  input.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    input.value = '';

    const btn = document.getElementById('import-resume-btn');
    const origHTML = btn.innerHTML;
    btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> Parsing…`;
    btn.style.pointerEvents = 'none';

    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      const parsed = parseResumeText(result.value);
      showResumeModal(parsed);
    } catch (err) {
      alert('Could not read the file. Make sure it is a .docx Word document.');
      console.error(err);
    } finally {
      btn.innerHTML = origHTML;
      btn.style.pointerEvents = '';
    }
  });

  document.getElementById('modal-cancel').addEventListener('click', closeModal);
  document.getElementById('resume-modal').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
  });
  document.getElementById('modal-apply').addEventListener('click', applyResumeData);
}

function parseResumeText(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const out = { name: '', email: '', linkedin: '', about: '', timeline: [], skills: [], education: [] };

  // email & linkedin
  const fullText = lines.join(' ');
  const emailMatch = fullText.match(/[\w.+\-]+@[\w\-]+\.[a-zA-Z]{2,}/);
  if (emailMatch) out.email = emailMatch[0];
  const liMatch = fullText.match(/linkedin\.com\/in\/([\w\-]+)/i);
  if (liMatch) out.linkedin = 'https://linkedin.com/in/' + liMatch[1];

  // name: first line that looks like a person's name (2–4 capitalized words, no digits)
  for (const line of lines.slice(0, 6)) {
    if (/^[A-Z][a-zA-Z]+(\s[A-Z][a-zA-Z]+){1,3}$/.test(line) && !/\d/.test(line)) {
      out.name = line;
      break;
    }
  }

  // section detection — covers common multi-word headers (e.g. "Professional Summary", "Career History")
  const sectionRe = /^(SUMMARY|PROFILE|OBJECTIVE|ABOUT( ME)?|PROFESSIONAL SUMMARY|CAREER SUMMARY|EXECUTIVE SUMMARY|PROFESSIONAL PROFILE|PERSONAL STATEMENT|PROFESSIONAL BACKGROUND|EXPERIENCE|WORK EXPERIENCE|PROFESSIONAL EXPERIENCE|CAREER EXPERIENCE|CAREER HISTORY|WORK HISTORY|EMPLOYMENT HISTORY|EMPLOYMENT|POSITIONS? HELD|PROFESSIONAL HISTORY|EDUCATION|EDUCATIONAL BACKGROUND|ACADEMIC BACKGROUND|QUALIFICATIONS?|SKILLS|TECHNICAL SKILLS|CORE COMPETENCIES|KEY SKILLS|AREAS OF EXPERTISE|SKILL SET|CERTIFICATIONS?|LICENSES?|TRAINING|PROFESSIONAL DEVELOPMENT|CREDENTIALS?)(\s|$)/i;
  const dateRe = /(\b(19|20)\d{2}\b.*?(?:\b(19|20)\d{2}\b|present|current|now)|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4})/i;

  let currentSection = '';
  let currentEntry = null;
  const sections = { about: [], experience: [], education: [], skills: [] };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const sectionMatch = line.match(sectionRe);

    if (sectionMatch) {
      if (currentEntry) { sections.experience.push(currentEntry); currentEntry = null; }
      const key = sectionMatch[1].toUpperCase();
      if (/SUMMARY|PROFILE|OBJECTIVE|ABOUT/.test(key)) currentSection = 'about';
      else if (/EXPERIENCE|EMPLOYMENT|CAREER HISTORY|WORK HISTORY|EMPLOYMENT HISTORY|POSITION|PROFESSIONAL HISTORY|CAREER EXPERIENCE/.test(key)) currentSection = 'experience';
      else if (/EDUCATION|ACADEMIC|QUALIFICATION/.test(key)) currentSection = 'education';
      else if (/SKILLS|COMPETENCIES|TECHNICAL|EXPERTISE|CREDENTIAL/.test(key)) currentSection = 'skills';
      else if (/CERT|LICENSE|TRAINING|DEVELOPMENT/.test(key)) currentSection = 'education';
      // PROFESSIONAL BACKGROUND could be about or experience; treat as about
      else if (/BACKGROUND|STATEMENT/.test(key)) currentSection = 'about';
      continue;
    }

    // Heuristic: if no section yet and we see a date line, assume experience section
    if (!currentSection && dateRe.test(line)) {
      currentSection = 'experience';
    }

    if (currentSection === 'about') {
      sections.about.push(line);
    } else if (currentSection === 'experience') {
      if (dateRe.test(line)) {
        if (currentEntry) sections.experience.push(currentEntry);
        const period = normalizePeriod(line);

        // Strip the date range out of the line to see if there's a title left over
        const withoutDate = line
          .replace(/((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*)?\d{4}\s*[-–—]+\s*((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*)?(\d{4}|present|current|now)/gi, '')
          .replace(/^[\s|,–\-·]+|[\s|,–\-·]+$/g, '')
          .trim();

        // If what's left is just a month name (e.g. "June" from "June 2021 – Present"),
        // treat it as empty — the real title will be on the next line(s).
        const MONTH_ONLY = /^(january|february|march|april|may|june|july|august|september|october|november|december)$/i;
        const inlineTitle = (!withoutDate || MONTH_ONLY.test(withoutDate)) ? '' : withoutDate;

        currentEntry = { period, role: inlineTitle, company: '', location: '', achievements: [], tags: [] };
      } else if (currentEntry) {
        const isBullet = /^[•\-\*→▪▸]/.test(line);

        if (!currentEntry.role && !isBullet && line.length < 120) {
          // First non-bullet line after date = "Title" or "Title | Company" or "Title | Company | Location"
          const parts = line.split(/\s*[|·]\s*/);
          currentEntry.role = parts[0].trim();
          if (parts[1]) {
            currentEntry.company = parts[1].replace(/,\s*.+$/, '').trim();
            const locM = parts[1].match(/,\s*(.+)$/);
            if (locM) currentEntry.location = locM[1].trim();
          }
          if (parts[2] && !currentEntry.location) currentEntry.location = parts[2].trim();
        } else if (!currentEntry.company && !isBullet && line.length < 120) {
          // Second non-bullet line = "Company" or "Company, Location" or "Company | Location"
          const parts = line.split(/[,|·]/);
          currentEntry.company = parts[0].trim();
          if (parts[1]) currentEntry.location = parts[1].trim();
        } else if (isBullet) {
          currentEntry.achievements.push(line.replace(/^[•\-\*→▪▸]\s*/, ''));
        }
      }
    } else if (currentSection === 'education') {
      sections.education.push(line);
    } else if (currentSection === 'skills') {
      sections.skills.push(line);
    }
  }
  if (currentEntry) sections.experience.push(currentEntry);

  // about
  if (sections.about.length) out.about = sections.about.join(' ');

  // timeline
  out.timeline = sections.experience.filter(e => e.role || e.company).map(e => ({
    period: e.period || '',
    role: cleanTitle(e.role),
    company: e.company,
    location: e.location,
    achievements: e.achievements.slice(0, 5),
    tags: []
  }));

  // education — group lines around year markers
  const eduLines = sections.education;
  let eduEntry = null;
  for (const line of eduLines) {
    const yearMatch = line.match(/\b(19|20)\d{2}\b/);
    const isBullet = /^[•\-\*→▪▸]/.test(line);
    if (isBullet) continue;

    if (yearMatch) {
      // Line contains a year — could be "Degree, Institution, 2015" or just "2015"
      const withoutYear = line.replace(/[\s,|–\-]*\b(19|20)\d{2}\b.*/, '').trim();
      if (eduEntry) {
        // attach year to existing open entry
        if (!eduEntry.year) eduEntry.year = yearMatch[0];
        if (!eduEntry.degree && withoutYear) eduEntry.degree = withoutYear;
        out.education.push(eduEntry);
        eduEntry = null;
      } else {
        out.education.push({
          degree: withoutYear || line,
          institution: '',
          year: yearMatch[0]
        });
      }
    } else if (!eduEntry) {
      eduEntry = { degree: line, institution: '', year: '' };
    } else if (!eduEntry.institution) {
      eduEntry.institution = line;
    }
  }
  if (eduEntry) out.education.push(eduEntry);

  // skills: flatten comma/semicolon separated lists
  out.skills = sections.skills
    .join(', ')
    .split(/[,;|•\n]/)
    .map(s => s.trim())
    .filter(s => s.length > 1 && s.length < 50);

  return out;
}

function normalizePeriod(line) {
  const m = line.match(/((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*)?\d{4}\s*[-–—to]+\s*((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*)?\d{4}|((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*)?\d{4}\s*[-–—to]+\s*(present|current|now)/i);
  return m ? m[0].replace(/\s+/g, ' ').trim() : '';
}

function cleanTitle(str) {
  if (!str) return '';
  return str.replace(/\|\s*.*$/, '').replace(/,\s*.*$/, '').trim();
}

function showResumeModal(parsed) {
  const body = document.getElementById('modal-body');
  body.innerHTML = '';

  const hasAny = parsed.name || parsed.email || parsed.about || parsed.timeline.length || parsed.skills.length || parsed.education.length;
  if (!hasAny) {
    body.innerHTML = `<div class="modal-warning">⚠️ Could not extract structured data from this document. The formatting may be unusual. Try editing manually instead.</div>`;
    document.getElementById('modal-apply').disabled = true;
  } else {
    document.getElementById('modal-apply').disabled = false;
    body.innerHTML = `
      <div class="modal-warning">⚠️ Parsing is best-effort — review each field before applying. You can uncheck anything that looks wrong.</div>
      ${field('name', 'Full Name', parsed.name)}
      ${field('email', 'Email', parsed.email)}
      ${field('linkedin', 'LinkedIn', parsed.linkedin)}
      ${field('about', 'About / Summary', parsed.about)}
      ${parsed.timeline.length ? section('Experience', parsed.timeline.map((e, i) =>
          field('timeline_' + i, `Role ${i + 1}`, [e.period, e.role, e.company, e.location].filter(Boolean).join(' · ') + (e.achievements.length ? '\n  → ' + e.achievements.join('\n  → ') : ''))
        ).join('')) : ''}
      ${parsed.skills.length ? field('skills', 'Skills (comma-separated)', parsed.skills.join(', ')) : ''}
      ${parsed.education.length ? section('Education', parsed.education.map((e, i) =>
          field('edu_' + i, `Entry ${i + 1}`, [e.degree, e.institution, e.year].filter(Boolean).join(' · '))
        ).join('')) : ''}
    `;
  }

  // store parsed data for apply step
  document.getElementById('resume-modal')._parsed = parsed;
  document.getElementById('resume-modal').hidden = false;
}

function field(id, label, value) {
  if (!value) return '';
  return `<div class="modal-field">
    <input type="checkbox" id="rf_${id}" checked />
    <div class="modal-field-content">
      <div class="modal-field-label">${label}</div>
      <div class="modal-field-value">${value}</div>
    </div>
  </div>`;
}

function section(title, content) {
  if (!content) return '';
  return `<div class="modal-section"><div class="modal-section-title">${title}</div>${content}</div>`;
}

function closeModal() {
  document.getElementById('resume-modal').hidden = true;
}

function applyResumeData() {
  const modal = document.getElementById('resume-modal');
  const parsed = modal._parsed;
  const saved = getSaved();

  const checked = (id) => {
    const el = document.getElementById('rf_' + id);
    return el && el.checked;
  };

  if (checked('name') && parsed.name) saved.name = parsed.name;
  if (checked('email') && parsed.email) saved.contact = Object.assign({}, saved.contact || PROFILE.contact, { email: parsed.email });
  if (checked('linkedin') && parsed.linkedin) saved.contact = Object.assign({}, saved.contact || PROFILE.contact, { linkedin: parsed.linkedin });
  if (checked('about') && parsed.about) {
    saved.about = parsed.about;
    const el = document.getElementById('about-text');
    if (el) el.textContent = parsed.about;
  }

  if (parsed.timeline.length) {
    const checkedEntries = parsed.timeline.filter((_, i) => checked('timeline_' + i));
    if (checkedEntries.length) saved.timeline = checkedEntries;
  }

  if (checked('skills') && parsed.skills.length) {
    saved.skills = { 'From Resume': parsed.skills };
  }

  if (parsed.education.length) {
    const checkedEdu = parsed.education.filter((_, i) => checked('edu_' + i));
    if (checkedEdu.length) saved.education = checkedEdu;
  }

  localStorage.setItem('profile_edits', JSON.stringify(saved));
  closeModal();

  // re-render the page with new data
  const data = merge(PROFILE, getSaved());
  setPageMeta(data);
  renderHero(data);
  renderTimeline(data);
  renderSkills(data);
  renderEducation(data);
  renderContact(data);
  initScrollEffects();
}

/* ── CAREER BAR ── */

function initCareerBar() {
  const inner = document.getElementById('career-bar-inner');
  if (!inner) return;
  const data = merge(PROFILE, getSaved());
  inner.innerHTML = (data.timeline || []).map(entry => {
    const dur = calcDuration(entry.period);
    const startYear = (entry.period || '').match(/\d{4}/)?.[0] || '';
    return `
      <div class="cbar-item">
        <div class="cbar-label">
          <span class="cbar-company">${entry.company || entry.role}</span>
          <span class="cbar-meta">${startYear}${dur ? ' · ' + dur : ''}</span>
        </div>
        <div class="cbar-dot"></div>
      </div>
    `;
  }).join('');
}

/* ── PARTICLE CANVAS ── */

function initParticleCanvas() {
  const canvas = document.getElementById('particle-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const N = 55;
  const DIST = 130;
  let W, H, pts;

  function resize() {
    W = canvas.width  = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
  }

  function spawn() {
    pts = Array.from({ length: N }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.38,
      vy: (Math.random() - 0.5) * 0.38,
      r: 1.4 + Math.random() * 1.4
    }));
  }

  function rgb() {
    return document.body.classList.contains('dark') ? '56,189,248' : '56,189,248';
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const c = rgb();
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dx = pts[i].x - pts[j].x;
        const dy = pts[i].y - pts[j].y;
        const d  = Math.sqrt(dx * dx + dy * dy);
        if (d < DIST) {
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.strokeStyle = `rgba(${c},${(1 - d / DIST) * 0.3})`;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }
    }
    pts.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${c},0.55)`;
      ctx.fill();
    });
  }

  function tick() {
    pts.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
    });
  }

  function loop() {
    tick();
    draw();
    requestAnimationFrame(loop);
  }

  resize();
  spawn();
  loop();
  window.addEventListener('resize', () => { resize(); spawn(); }, { passive: true });
}

/* ── DARK MODE TOGGLE ── */

function initDarkMode() {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;
  // Default to dark unless the user explicitly toggled to light
  if (localStorage.getItem('theme') !== 'light') document.body.classList.add('dark');
  btn.addEventListener('click', () => {
    document.body.classList.toggle('dark');
    localStorage.setItem('theme', document.body.classList.contains('dark') ? 'dark' : 'light');
  });
}

/* ── INIT ── */
function initOwnerMode() {
  let presses = [], LIMIT = 3, WINDOW = 1000;
  document.addEventListener('keydown', e => {
    if (e.key.toLowerCase() !== 'e' || e.ctrlKey || e.metaKey || e.altKey) return;
    const now = Date.now();
    presses = presses.filter(t => now - t < WINDOW);
    presses.push(now);
    if (presses.length >= LIMIT) {
      presses = [];
      document.getElementById('edit-fab-wrap').classList.toggle('owner-visible');
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  render();
  initResumeImport();
  initParticleCanvas();
  initCareerBar();
  initScrollProgress();
  initOwnerMode();
  initDarkMode();
});
