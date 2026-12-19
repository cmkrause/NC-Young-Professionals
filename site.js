let savedTheme;
try { savedTheme = localStorage.getItem('gather-theme'); } catch {}
let dark = savedTheme ? savedTheme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
function setTheme() {
  document.body.classList.toggle('dark', dark);
  document.getElementById('theme-light').setAttribute('aria-pressed', String(!dark));
  document.getElementById('theme-dark').setAttribute('aria-pressed', String(dark));
  document.querySelector('meta[name=theme-color]').content = dark ? '#1c1c1c' : '#fafafa';
}
setTheme();
for (const mode of ['light', 'dark']) {
  document.getElementById('theme-' + mode).onclick = () => {
    dark = mode === 'dark';
    setTheme();
    try { localStorage.setItem('gather-theme', mode); } catch {}
  };
}
const settings = document.getElementById('reading-settings');
const settingsOpen = document.getElementById('settings-open');
settingsOpen.onclick = () => settings.showModal();
document.getElementById('settings-close').onclick = () => settings.close();
settings.addEventListener('click', event => {
  const bounds = settings.getBoundingClientRect();
  if (event.target === settings && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) settings.close();
});
settings.addEventListener('close', () => {
  document.getElementById('translation-options').hidden = true;
  document.getElementById('translation').setAttribute('aria-expanded', 'false');
  document.getElementById('font-picker').open = false;
  document.getElementById('translation-help').hidden = true;
  document.getElementById('translation-info').setAttribute('aria-expanded', 'false');
  settingsOpen.focus();
});
// Slide citation links are opt-in and follow the reader across all guides.
const slideAttributionToggle = document.getElementById('slide-attribution-toggle');
let showSlideAttribution = false;
try { showSlideAttribution = localStorage.getItem('gather-slide-attribution') === 'true'; } catch {}
function applySlideAttribution() {
  document.body.classList.toggle('show-slide-attribution', showSlideAttribution);
  slideAttributionToggle?.setAttribute('aria-checked', String(showSlideAttribution));
}
applySlideAttribution();
slideAttributionToggle?.addEventListener('click', () => {
  showSlideAttribution = !showSlideAttribution;
  applySlideAttribution();
  try { localStorage.setItem('gather-slide-attribution', String(showSlideAttribution)); } catch {}
});

const fontPicker = document.getElementById('reading-font');
const readingFonts = {
  atkinson: "'Atkinson Hyperlegible Next', system-ui, sans-serif",
  opendyslexic: "'OpenDyslexic', system-ui, sans-serif",
  lexend: "'Lexend', system-ui, sans-serif",
  andika: "'Andika', system-ui, sans-serif"
};
try {
  const storedFont = localStorage.getItem('gather-reading-font');
  if (Object.hasOwn(readingFonts, storedFont)) fontPicker.value = storedFont;
} catch {}
function applyReadingFont() {
  document.body.style.setProperty('--reading-font', readingFonts[fontPicker.value]);
  const selected = document.querySelector(`[name="font-choice"][value="${fontPicker.value}"]`);
  selected.checked = true;
  const label = document.getElementById('selected-font');
  label.textContent = selected.nextElementSibling.textContent;
  label.style.fontFamily = readingFonts[fontPicker.value];
}
applyReadingFont();
document.querySelectorAll('[name="font-choice"]').forEach(input => {
  input.closest('label').style.fontFamily = readingFonts[input.value];
  input.addEventListener('change', () => {
    fontPicker.value = input.value;
    applyReadingFont();
    try { localStorage.setItem('gather-reading-font', input.value); } catch {}
    document.getElementById('font-picker').open = false;
    document.querySelector('#font-picker summary').focus();
  });
});
const translationInfo = document.getElementById('translation-info');
translationInfo.onclick = () => {
  const help = document.getElementById('translation-help');
  help.hidden = !help.hidden;
  translationInfo.setAttribute('aria-expanded', String(!help.hidden));
};

const smaller = document.getElementById('smaller');
const larger = document.getElementById('larger');
const baseReadingSize = () => matchMedia('(max-width:500px)').matches ? 17 : 18;
let readingPercent = 100;
try {
  const storedPercent = Number(localStorage.getItem('gather-reading-percent'));
  const legacySize = Number(localStorage.getItem('gather-reading-size'));
  if (storedPercent >= 80 && storedPercent <= 160) readingPercent = Math.round(storedPercent / 10) * 10;
  else if (legacySize >= 15 && legacySize <= 28) readingPercent = Math.max(80, Math.min(160, Math.round(legacySize / baseReadingSize() * 10) * 10));
} catch {}
function setReadingSize() {
  document.body.style.setProperty('--reading-size', baseReadingSize() * readingPercent / 100 + 'px');
  document.getElementById('reading-size-value').textContent = readingPercent + '%';
  smaller.disabled = readingPercent <= 80;
  larger.disabled = readingPercent >= 160;
}
function resizeText(delta) {
  readingPercent = Math.max(80, Math.min(160, readingPercent + delta));
  setReadingSize();
  try { localStorage.setItem('gather-reading-percent', String(readingPercent)); } catch {}
}
setReadingSize();
smaller.onclick = () => resizeText(-10);
larger.onclick = () => resizeText(10);
matchMedia('(max-width:500px)').addEventListener('change', setReadingSize);

const descriptionHtml = paragraph => esc(paragraph).replace(/\*([^*]+)\*/g, '<em>$1</em>');

function teaser(paragraphs) {
  if (!paragraphs.length) return '';
  const format = descriptionHtml;
  const rest = paragraphs.slice(1).map(paragraph => '<p>' + format(paragraph) + '</p>').join('');
  return `
    <details class="teaser" open>
      <summary><span class="teaser-label">Description</span><span class="teaser-opening">${format(paragraphs[0])}</span></summary>
      <div class="teaser-rest">${rest}</div>
    </details>`;
}

let seriesById=new Map();
const slideParts = parts => parts.map(part =>
  part.emphasis ? `<strong><em>${esc(part.text)}</em></strong>` : esc(part.text)
).join('');

function renderSlide(slide) {
  let content;
  let layout = '';
  if (slide.kind === 'quote') {
    layout = ' is-quote';
    const quote = slide.parts ? slideParts(slide.parts) : esc(slide.quote);
    content = `
      <div class="slide-quote-frame">
        <div class="slide-quote-scroll" tabindex="0">
          <blockquote class="slide-quote">${quote}</blockquote>
        </div>
        <div class="slide-quote-bar" aria-hidden="true" hidden>
          <span class="slide-quote-thumb"></span>
        </div>
      </div>
      <p class="slide-attribution"><strong>${esc(slide.name)}</strong><em>${esc(slide.role)}</em></p>`;
  } else if (slide.kind === 'list') {
    layout = ' is-list';
    const tag = slide.ordered === false ? 'ul' : 'ol';
    const heading = slide.heading ? slideParts(slide.heading) : esc(slide.title);
    content = `<h2>${heading}</h2><${tag} class="slide-list">${slide.items.map(item =>
      '<li>' + slideParts(item.parts) + (item.detail ? '<span class="slide-list-detail">' + esc(item.detail) + '</span>' : '') + '</li>'
    ).join('')}</${tag}>`;
  } else if (slide.kind === 'picture') {
    layout = ' is-picture';
    const credit = slide.credit ? `<p class="picture-credit">${esc(slide.credit)}</p>` : '';
    const source = slide.sourceUrl && /^https:\/\//i.test(slide.sourceUrl)
      ? `<p class="picture-source"><a href="${esc(slide.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(slide.sourceLabel || 'Image source')}</a></p>`
      : '';
    content = `
      <div class="picture-image">
        <img src="${esc(slide.src)}" alt="${esc(slide.alt || slide.title)}" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer">
      </div>
      <div class="picture-caption">
        <h2>${slide.heading ? slideParts(slide.heading) : esc(slide.title)}</h2>
        ${credit}
      </div>
      ${source}`;
  } else if (slide.kind === 'statement') {
    layout = ' is-statement';
    content = `<p>${slideParts(slide.parts)}</p>`;
  } else if (slide.text) {
    content = `<h2>${esc(slide.title)}</h2>${slide.text.map(p => '<p>' + esc(p) + '</p>').join('')}`;
  } else {
    return `
      <figure>
        <img src="${esc(slide.src)}" alt="${esc(slide.alt)}" width="1280" height="720" draggable="false">
      </figure>`;
  }

  const tabStop = slide.kind === 'quote' ? '' : ' tabindex="0"';
  return `
    <figure class="text-slide">
      <div class="text-slide-copy${layout}"${tabStop} role="region" aria-label="${esc(slide.title)}">
        ${content}
      </div>
    </figure>`;
}

function slideDeck(slides, backgroundTone = 'light') {
  return `
    <div class="slide-deck" data-background-tone="${backgroundTone === 'dark' ? 'dark' : 'light'}">
      <div class="slide-track" id="slide-track" role="region" aria-label="Slide Deck" tabindex="0">
        ${slides.map(renderSlide).join('')}
      </div>
      <div class="slide-controls">
        <button id="slide-prev" aria-label="Previous slide">‹</button>
        <span id="slide-count" class="slide-count" aria-live="polite">1 / ${slides.length}</span>
        <button id="slide-next" aria-label="Next slide">›</button>
      </div>
    </div>`;
}

let slideBackgroundObserver;
function setupSlideBackground(deck,background){
  if(!deck||!background)return;
  const variants=Array.isArray(background)?[...background].sort((a,b)=>a.width-b.width):null;
  const track=deck.querySelector('.slide-track');
  let current;
  let queued=false;
  function preload(){
    queued=false;
    if(!deck.isConnected||deck.open)return;
    const image=new Image();
    image.fetchPriority='low';
    image.src=current.src;
  }
  function update(){
    const pixels=deck.clientWidth*(window.devicePixelRatio||1);
    const next=variants
      ?variants.find(variant=>variant.width>=pixels)??variants.at(-1)
      :{src:background,width:Infinity};
    // Keep a larger image already requested when the viewport shrinks.
    if(!next||(current&&current.width>=next.width))return;
    current=next;
    track.style.setProperty('--slide-background','url('+JSON.stringify(next.src)+')');
    if(deck.open||queued)return;
    queued=true;
    requestAnimationFrame(()=>{
      if('requestIdleCallback' in window){
        window.requestIdleCallback(preload,{timeout:1500});
      }else{
        setTimeout(preload,0);
      }
    });
  }
  update();
  if(variants&&'ResizeObserver' in window){
    slideBackgroundObserver=new ResizeObserver(update);
    slideBackgroundObserver.observe(deck);
  }
}
let quoteResizeObserver;
function setupQuoteScrollbars(track){
  quoteResizeObserver?.disconnect();
  if(!track)return;
  const updates=new Map();
  quoteResizeObserver=new ResizeObserver(entries=>{
    for(const entry of entries)updates.get(entry.target)();
  });
  for(const scroller of track.querySelectorAll('.slide-quote-scroll')){
    const quote=scroller.firstElementChild;
    const bar=scroller.nextElementSibling;
    const thumb=bar.firstElementChild;
    const update=()=>{
      const viewport=scroller.clientHeight;
      const overflow=scroller.scrollHeight-viewport;
      bar.hidden=viewport===0||overflow<=1;
      if(bar.hidden)return;
      const height=bar.clientHeight;
      const thumbHeight=Math.min(height,Math.max(16,height*viewport/scroller.scrollHeight));
      const progress=Math.max(0,Math.min(1,scroller.scrollTop/overflow));
      thumb.style.height=thumbHeight+'px';
      thumb.style.transform='translateY('+progress*(height-thumbHeight)+'px)';
    };
    scroller.addEventListener('scroll',update,{passive:true});
    for(const element of [scroller,quote]){
      updates.set(element,update);
      quoteResizeObserver.observe(element);
    }
    update();
  }
}
function setupSlides() {
  slideBackgroundObserver?.disconnect();
  const track = document.getElementById('slide-track');
  setupQuoteScrollbars(track);
  if (!track) return;

  const prev = document.getElementById('slide-prev');
  const next = document.getElementById('slide-next');
  const count = document.getElementById('slide-count');
  const total = track.children.length;
  const index = () => track.clientWidth ? Math.round(track.scrollLeft / track.clientWidth) : 0;

  function update() {
    const current = index();
    prev.disabled = current === 0;
    next.disabled = current >= total - 1;
    count.textContent = (current + 1) + ' / ' + total;
  }

  function go(delta) {
    const target = Math.max(0, Math.min(total - 1, index() + delta));
    track.scrollTo({
      left: target * track.clientWidth,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    });
  }

  prev.onclick = () => go(-1);
  next.onclick = () => go(1);
  track.addEventListener('scroll', update, { passive: true });
  track.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      go(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
  track.closest('details').addEventListener('toggle', update);
  update();
}

function fold(title, body, open = false, className = '') {
  return `
    <details${className ? ` class="${className}"` : ''}${open ? ' open' : ''}>
      <summary>${title}</summary>
      <div class="section-body">${body}</div>
    </details>`;
}

const escapedCharacters = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = value => String(value).replace(/[&<>"']/g, character => escapedCharacters[character]);
let selectedTranslation;
const formattedText=value=>esc(value).replace(/_([^_]+)_/g,'<em>$1</em>');
function bibleUrl(passage){
  if(!selectedTranslation)return '';
  const {id,abbreviation}=selectedTranslation;
  return 'https://www.bible.com/bible/'+id+'/'+encodeURIComponent(passage)+'.'+encodeURIComponent(abbreviation.toUpperCase());
}
function textHtml(value){
  if(!Array.isArray(value))return formattedText(value);
  return value.map(({text,passage,slide}, index)=>{
    if (Number.isInteger(slide) && slide > 0) {
      const previousText = value[index - 1]?.text || '';
      const nextText = value[index + 1]?.text || '';
      const before = /\S$/u.test(previousText) ? ' ' : '';
      const after = /^\p{L}/u.test(nextText) ? ' ' : '';
      const icon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="2.5" y="5" width="19" height="14" rx="2"/>
        <path d="M6.5 9h8 M6.5 13h11 M6.5 16h7"/>
      </svg>`;
      return `<span class="slide-citation">${before}<sup><a class="slide-reference" href="#slide-${slide}" data-slide="${slide}" aria-label="Go to slide ${slide}">${icon}${slide}</a></sup></span>${after}`;
    }
    const label=formattedText(text);
    if(!passage)return label;
    const url=bibleUrl(passage);
    return `<a data-passage="${esc(passage)}"${url?` href="${esc(url)}"`:''}>${label}</a>`;
  }).join('');
}
async function setupTranslations(){
  const catalog=await readJson('translations.json');
  const versions=catalog.translations.slice().sort((a,b)=>a.abbreviation.localeCompare(b.abbreviation,'en'));
  const toggle=document.getElementById('translation');
  const picker=toggle.closest('.translation-picker');
  const badge=toggle.querySelector('.translation-abbreviation');
  const options=document.getElementById('translation-options');
  let preferred;
  try{preferred=localStorage.getItem('gather-bible-translation')}catch{}
  options.innerHTML = versions.map(({ abbreviation, name }) => `
    <button type="button" class="translation-option" data-translation="${esc(abbreviation)}">
      <b>${esc(abbreviation)}</b> — ${esc(name)}
    </button>`).join('');
  const buttons=[...options.querySelectorAll('button')];
  function applyTranslation(version){
    selectedTranslation=version;
    badge.textContent=version.abbreviation;
    toggle.setAttribute('aria-label','Bible link translation: '+version.abbreviation);
    for(const button of buttons){
      button.setAttribute('aria-pressed',String(button.dataset.translation===version.abbreviation));
    }
    document.querySelectorAll('a[data-passage]').forEach(link=>{link.href=bibleUrl(link.dataset.passage)});
  }
  function setOpen(open){
    options.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
    if(open)buttons.find(button=>button.dataset.translation===selectedTranslation.abbreviation)?.focus();
  }
  toggle.addEventListener('click',()=>setOpen(options.hidden));
  options.addEventListener('click',event=>{
    const button=event.target.closest('[data-translation]');
    if(!button)return;
    const version=versions.find(item=>item.abbreviation===button.dataset.translation);
    applyTranslation(version);
    try{localStorage.setItem('gather-bible-translation',version.abbreviation)}catch{}
    toggle.focus();
    setOpen(false);
  });
  picker.addEventListener('keydown',event=>{
    if(options.hidden||event.key!=='Escape')return;
    event.preventDefault();
    event.stopPropagation();
    toggle.focus();
    setOpen(false);
  });
  picker.addEventListener('focusout',event=>{
    if(!picker.contains(event.relatedTarget))setOpen(false);
  });
  document.addEventListener('click',event=>{
    if(!picker.contains(event.target))setOpen(false);
  });
  applyTranslation(versions.find(version=>version.abbreviation===preferred)
    ??versions.find(version=>version.abbreviation===catalog.default));
  picker.hidden=false;
}
function list(items, tag = 'ul', type = '') {
  const listType = type ? ` type="${type}"` : '';
  const entries = items.map(item => '<li>' + textHtml(item) + '</li>').join('');
  return `<${tag}${listType}>${entries}</${tag}>`;
}
const date = value => new Date(value + 'T12:00:00').toLocaleDateString('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric'
});
let weeks = [];
let listedWeeks=[];
const guideRequests=new Map();
let navigation=0;
async function readJson(path){
  const response=await fetch(path);
  if(!response.ok)throw Error('Could not load '+path);
  return response.json();
}
function loadGuide(path){
  if(!guideRequests.has(path)){
    guideRequests.set(path,readJson(path).catch(error=>{
      guideRequests.delete(path);
      throw error;
    }));
  }
  return guideRequests.get(path);
}
function setDraftIndexing(isDraft){
  const robots=document.head.querySelector('meta[name="robots"]');
  if(isDraft&&!robots){
    const tag=document.createElement('meta');
    tag.name='robots';
    tag.content='noindex';
    document.head.append(tag);
  }else if(!isDraft){
    robots?.remove();
  }
}
async function show(id){
  groupMode.setGuide(null);
  const request=++navigation;
  const article=document.getElementById('article');
  const entry=id
    ?weeks.find(week=>week.id===id)??weeks.find(week=>week.aliases?.includes(id))
    :listedWeeks[0];
  const isDraft=entry?.published===false;
  setDraftIndexing(isDraft);
  if(!entry){
    article.innerHTML='<h1>Week not found</h1><p>Please choose a sermon from All Sermons.</p>';
    setupSlides();
    return;
  }
  article.innerHTML='<p role="status">Loading guide…</p>';
  setupSlides();
  let guide;
  try{
    guide=await loadGuide(entry.file);
  }catch{
    if(request===navigation)article.innerHTML='<p>The guide could not load. Please refresh.</p>';
    return;
  }
  if(request!==navigation)return;
  renderGuide({...guide,...entry},isDraft);
}
// Compact metadata for series badges; other dates keep their full formatting.
function seriesPartDate(value, currentYear = new Date().getFullYear()) {
  const date = new Date(value + 'T12:00:00');
  const options = { month: 'short', day: 'numeric' };
  if (date.getFullYear() !== currentYear) options.year = 'numeric';
  return new Intl.DateTimeFormat('en-US', options).format(date);
}

let activeSeriesTooltip;
let seriesTooltipCloseTimer;
function closeSeriesTooltip() {
  clearTimeout(seriesTooltipCloseTimer);
  activeSeriesTooltip?.classList.remove('show-tooltip');
  activeSeriesTooltip = undefined;
}
function showSeriesTooltip(wrapper) {
  closeSeriesTooltip();
  if (!wrapper) return;
  const tooltip = wrapper.querySelector('.series-part-tooltip');
  const badge = wrapper.querySelector('.series-part');
  wrapper.classList.add('show-tooltip');
  const bounds = badge.getBoundingClientRect();
  const width = tooltip.getBoundingClientRect().width;
  const height = tooltip.getBoundingClientRect().height;
  const left = Math.max(8, Math.min(bounds.left, window.innerWidth - width - 8));
  const below = bounds.bottom + 8;
  const top = below + height <= window.innerHeight - 8
    ? below : Math.max(8, bounds.top - height - 8);
  tooltip.style.left = left + 'px';
  tooltip.style.top = top + 'px';
  activeSeriesTooltip = wrapper;
}
document.addEventListener('pointerover', event => {
  if (event.pointerType === 'touch') return;
  const wrapper = event.target.closest('.series-part-wrap');
  if (wrapper) clearTimeout(seriesTooltipCloseTimer);
  if (wrapper && !wrapper.contains(event.relatedTarget) && wrapper !== activeSeriesTooltip) showSeriesTooltip(wrapper);
});
document.addEventListener('pointerout', event => {
  const wrapper = event.target.closest('.series-part-wrap');
  if (wrapper && !wrapper.contains(event.relatedTarget)) seriesTooltipCloseTimer = setTimeout(closeSeriesTooltip, 150);
});
document.addEventListener('focusin', event => {
  const wrapper = event.target.closest('.series-part-wrap');
  if (wrapper) showSeriesTooltip(wrapper);
  else closeSeriesTooltip();
});
document.addEventListener('focusout', event => {
  const wrapper = event.target.closest('.series-part-wrap');
  if (wrapper && !wrapper.contains(event.relatedTarget)) closeSeriesTooltip();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeSeriesTooltip();
});
window.addEventListener('scroll', closeSeriesTooltip, { passive: true });
window.addEventListener('resize', closeSeriesTooltip);

function browseIcon(kind) {
  const shape = kind === 'speaker'
    ? '<circle cx="12" cy="7" r="3.4"/><path d="M5 21v-3a7 7 0 0 1 14 0v3Z"/>'
    : '<rect x="3" y="3" width="13" height="10" rx="1.7" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="8" y="10" width="13" height="10" rx="1.7" fill="var(--bg)" stroke="currentColor" stroke-width="1.7"/>';
  return '<svg class="browse-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">' + shape + '</svg>';
}

function sermonHeading(guide) {
  const seriesName = seriesById.get(guide.series)?.name;
  if (!seriesName || !guide.partLabel || !guide.sermonTitle) {
    return `<h1>${esc(guide.title)}</h1>`;
  }

  const parts = listedWeeks.filter(week => week.series === guide.series && week.partLabel && week.sermonTitle);
  if (!guide.published) parts.push(guide);
  parts.sort((a, b) => a.date.localeCompare(b.date));

  const badges = parts.map((part, index) => {
    const label = esc(part.partLabel);
    const tooltipId = 'series-part-info-' + index;
    const info = esc(seriesPartDate(part.date)) + (part.speaker ? ' • ' + esc(part.speaker) : '');
    const attributes = `aria-describedby="${tooltipId}" aria-label="${label}: ${esc(part.sermonTitle)}"`;
    const badge = part.id === guide.id
      ? `<span class="series-part" aria-current="page" tabindex="0" ${attributes}>${label}</span>`
      : `<a class="series-part" href="?week=${encodeURIComponent(part.id)}" ${attributes}>${label}</a>`;
    return `<span class="series-part-wrap">${badge}<span class="series-part-tooltip" id="${tooltipId}" role="tooltip"><strong>${esc(part.sermonTitle)}</strong><span>${info}</span></span></span>`;
  }).join('');
  return `
    <nav class="series-nav" aria-label="${esc(seriesName)} series">
      <a class="series-name" title="See other sermons in the ${esc(seriesName)} series" href="?series=${encodeURIComponent(guide.series)}">${browseIcon('series')}${esc(seriesName)}</a>
      ${badges}
    </nav>
    <h1>${esc(guide.sermonTitle)}</h1>`;
}

function headerDate(value, currentYear = new Date().getFullYear()) {
  const day = new Date(value + 'T12:00:00');
  const options = { month: 'long', day: 'numeric' };
  if (day.getFullYear() !== currentYear) options.year = 'numeric';
  return day.toLocaleDateString('en-US', options);
}

function guideHeader(guide, isDraft) {
  return `
    ${isDraft ? '<p class="draft-status">Unlisted draft</p>' : ''}
    <div class="guide-heading">
      ${sermonHeading(guide)}
      <div class="date-share">
        <p class="subtitle">${guide.speaker ? '<a class="speaker-link" title="See other sermons by ' + esc(guide.speaker) + '" href="?speaker=' + encodeURIComponent(guide.speaker) + '">' + browseIcon('speaker') + esc(guide.speaker) + '</a> ' : ''}<span class="guide-date">${esc(headerDate(guide.date))}</span></p>
      </div>
      <button class="copy-link" id="copy-link" aria-label="Copy link to this week" title="Copy link to this week">
        <span aria-hidden="true">🔗</span>
      </button>
      <span class="share-status" id="share-status" role="status"></span>
      <input class="permalink-field" id="permalink-field" aria-label="Link to this week" readonly hidden>
    </div>`;
}

function sermonRecording(guide, isDraft) {
  if (!NCVideoPlayer.validId(guide.videoId)) {
    return isDraft ? '<p>Recording to be added.</p>' : '';
  }
  return NCVideoPlayer.render({
    id: guide.videoId,
    title: 'Sermon for ' + date(guide.date),
    youtubeLabel: 'Open sermon on YouTube'
  });
}

function scriptureLine(line) {
  const spans = Array.isArray(line) ? line : [line];
  return spans.map(span => {
    if (typeof span === 'string') return esc(span);
    const text = esc(span.text);
    return span.redLetter === true ? `<span class="red-letter">${text}</span>` : text;
  }).join('');
}

function scriptureReading(guide) {
  const groups = guide.scriptureGroups;
  const paragraphs = groups
    ? groups.map(group => '<p>' + group.map(scriptureLine).join('<br>') + '</p>')
    : (guide.scripture || []).map(paragraph => '<p>' + scriptureLine(paragraph) + '</p>');
  return `
    <blockquote${groups ? ' class="scripture-poetry"' : ''}>${paragraphs.join('')}</blockquote>
    <p class="credit">${textHtml(guide.scriptureCredit)}</p>`;
}

function openLinkedSlide(fragment) {
  const match = /^#slide-([1-9]\d*)$/.exec(fragment);
  const track = document.getElementById('slide-track');
  const index = match ? Number(match[1]) - 1 : -1;
  if (!track || index < 0 || index >= track.children.length) return false;

  const deck = track.closest('details');
  deck.open = true;
  track.scrollTo({ left: index * track.clientWidth, behavior: 'instant' });
  track.focus({ preventScroll: true });
  deck.scrollIntoView({ block: 'start' });
  return true;
}

function groupQuestionList(guide, questions) {
  if (!guide.extraFollowUps) return list(questions, 'ol', 'A');
  const entries = questions.map((question, index) => {
    const reading = guide.extraReadings?.[index];
    const followUp = guide.extraFollowUps[index];
    return `<li><p>${reading ? `${textHtml(reading)} ` : ''}${textHtml(question)}</p>${followUp ? `<ul id="group-follow-up-${index}" class="group-follow-up" hidden><li>${textHtml(followUp)}</li></ul>` : ''}</li>`;
  }).join('');
  const controls = guide.extraFollowUps.map((text, index) => text ? `group-follow-up-${index}` : '').filter(Boolean).join(' ');
  return `<button type="button" class="follow-ups-toggle" id="follow-ups-toggle" aria-expanded="false" aria-controls="${controls}">Show Follow-Ups</button><ol type="A">${entries}</ol>`;
}

// Supplementary questions are visible during the sermon week (Pacific calendar dates).
// Use calendar-day arithmetic so daylight saving changes do not alter the seven-day window.
function isYoungProfessionalWeek(sermonDate, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(sermonDate || '')) return false;
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(now).map(({type, value}) => [type, value]));
  const today = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day));
  const age = (today - Date.parse(sermonDate + 'T00:00:00Z')) / 86400000;
  return age >= 0 && age < 7;
}

function renderGuide(guide, isDraft) {
  history.replaceState(null, '', '?week=' + encodeURIComponent(guide.id) + location.hash);
  document.querySelectorAll('.week').forEach(link => {
    link.setAttribute('aria-current', String(link.dataset.id === guide.id));
  });
  document.title = guide.title + ' · NC Young Professionals';

  const series = seriesById.get(guide.series);
  const slideBackground = series?.slideBackground;
  const slideBackgroundTone = series?.slideBackgroundTone ?? 'light';
  const extraQuestions = (guide.extra || []).filter(question => {
    const text = Array.isArray(question) ? question.map(part => part.text).join('') : question;
    return text.trim().length > 0;
  });
  const slides = guide.slides?.length
    ? fold('Slide Deck', slideDeck(guide.slides, slideBackgroundTone), false, 'slide-deck-section')
    : '';
  const showYoungProfessional = isYoungProfessionalWeek(guide.date);
  const groupQuestions = showYoungProfessional && extraQuestions.length
    ? fold('Young Professional Discussion Questions', groupQuestionList(guide, extraQuestions))
    : '';

  document.getElementById('article').innerHTML = `
    ${guideHeader(guide, isDraft)}
    ${teaser(guide.description || [])}
    ${fold('Recording', sermonRecording(guide, isDraft), true, 'recording')}
    ${slides}
    ${fold('Scripture Reading', scriptureReading(guide))}
    ${fold('Big Ideas', list(guide.ideas))}
    <div class="nc-discussion-wrapper">${fold('Discussion Questions', list(guide.questions, 'ol'), false, 'nc-discussion-section')}</div>
    ${groupQuestions}`;

  setupSlides();
  setupPermalink(guide.id);
  const followUpsToggle = document.getElementById('follow-ups-toggle');
  if (followUpsToggle) followUpsToggle.addEventListener('click', () => {
    const show = followUpsToggle.getAttribute('aria-expanded') !== 'true';
    document.querySelectorAll('.group-follow-up').forEach(item => { item.hidden = !show; });
    followUpsToggle.setAttribute('aria-expanded', String(show));
    followUpsToggle.textContent = show ? 'Hide Follow-Ups' : 'Show Follow-Ups';
  });
  setupSlideBackground(document.querySelector('.slide-deck-section'), slideBackground);
  document.getElementById('article').onclick = event => {
    const link = event.target.closest('a[data-slide]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (!openLinkedSlide(link.hash)) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  };
  openLinkedSlide(location.hash);
  groupMode.setGuide(guide, slideBackground, showYoungProfessional);
}

function setupPermalink(id){
  document.getElementById('copy-link').onclick=async()=>{
    const url=new URL(location.href);
    url.search='?week='+encodeURIComponent(id);
    url.hash='';
    const status=document.getElementById('share-status');
    try{
      await navigator.clipboard.writeText(url.href);
      status.textContent='Link copied';
    }catch{
      const field=document.getElementById('permalink-field');
      field.hidden=false;
      field.value=url.href;
      field.focus();
      field.select();
      status.textContent='Select and copy this link';
    }
  };
}

const archive = document.getElementById('archive');
const archiveDialog = document.getElementById('sermon-archive');
const archiveToggle = document.getElementById('archive-toggle');
function setArchive(open) {
  if (open && !archiveDialog.open) {
    closeSeriesTooltip();
    archiveDialog.showModal();
    archiveToggle.setAttribute('aria-expanded', 'true');
    const current = archive.querySelector('[aria-current="true"]');
    if (current) {
      current.focus({ preventScroll: true });
      current.scrollIntoView({ block: 'nearest' });
    }
  } else if (!open && archiveDialog.open) {
    archiveDialog.close();
  }
}
archiveToggle.onclick = () => setArchive(!archiveDialog.open);
document.getElementById('archive-close').onclick = () => setArchive(false);
archiveDialog.addEventListener('click', event => {
  const bounds = archiveDialog.getBoundingClientRect();
  if (event.target === archiveDialog && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) setArchive(false);
});
archiveDialog.addEventListener('close', () => {
  archiveToggle.setAttribute('aria-expanded', 'false');
  archiveToggle.focus();
});

function sermonArchiveEntry(guide) {
  const title = guide.sermonTitle || guide.title;
  const part = guide.partLabel ? '<span class="archive-part">' + esc(guide.partLabel) + ' · </span>' : '';
  const metadata = seriesPartDate(guide.date) + (guide.speaker ? ' • ' + guide.speaker : '');
  return `<a class="week" href="?week=${encodeURIComponent(guide.id)}" data-id="${esc(guide.id)}" aria-current="false"><strong class="archive-sermon-title">${part}${esc(title)}</strong><span class="archive-metadata">${esc(metadata)}</span></a>`;
}
function groupedSermonArchive(entries) {
  const groups = [];
  for (const entry of entries) {
    const series = seriesById.has(entry.series) ? entry.series : null;
    let group = groups.at(-1);
    if (!group || group.series !== series) {
      group = { series, entries: [] };
      groups.push(group);
    }
    group.entries.push(entry);
  }
  return groups.map((group, index) => {
    const heading = group.series
      ? `<a class="browse-series" title="See other sermons in the ${esc(seriesById.get(group.series).name)} series" href="?series=${encodeURIComponent(group.series)}">${browseIcon('series')}${esc(seriesById.get(group.series).name)}</a>`
      : 'Standalone Sermons';
    return `<section class="archive-group" aria-labelledby="archive-group-${index}"><h3 id="archive-group-${index}">${heading}</h3><div class="archive-group-entries">${group.entries.map(sermonArchiveEntry).join('')}</div></section>`;
  }).join('');
}
function setupArchive() {
  archive.innerHTML = groupedSermonArchive(listedWeeks);
  archive.querySelectorAll('.week').forEach(link => {
    link.onclick = async event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.pushState(null, '', link.getAttribute('href'));
      setArchive(false);
      await show(link.dataset.id);
      const heading = document.querySelector('#article h1');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
        heading.scrollIntoView({ block: 'start' });
      }
    };
  });
}


let speakerObserver;
function collectionSermonEntry(entry, kind) {
  const series = seriesById.get(entry.series)?.name;
  return `<section class="speaker-sermon" data-guide-id="${esc(entry.id)}">
    <h2><a href="?week=${encodeURIComponent(entry.id)}">${esc(entry.sermonTitle || entry.title)}</a></h2>
    ${kind === 'series'
      ? (entry.partLabel ? `<p class="speaker-series">${esc(entry.partLabel)}</p>` : '')
      : (series ? `<p class="speaker-series"><em><a class="browse-series" title="See other sermons in the ${esc(series)} series" href="?series=${encodeURIComponent(entry.series)}">${browseIcon('series')}${esc(series)}</a>${entry.partLabel ? ' • ' + esc(entry.partLabel) : ''}</em></p>` : '')}
    <p class="speaker-date">${entry.speaker ? `<a class="speaker-link" title="See other sermons by ${esc(entry.speaker)}" href="?speaker=${encodeURIComponent(entry.speaker)}">${browseIcon('speaker')}${esc(entry.speaker)}</a> • ` : ''}${esc(date(entry.date))}</p>
    <div class="speaker-sermon-body"><div class="speaker-description"><p role="status">Loading description…</p></div></div>
  </section>`;
}
function showSpeaker(name) {
  return showSermonCollection('Sermons by ' + name, entry => entry.speaker === name, 'speaker', `Sermons by <strong>${esc(name)}</strong>`);
}
function showSeries(id) {
  const name = seriesById.get(id)?.name;
  return showSermonCollection(name ? 'Sermons in ' + name + ' Series' : 'Series not found', entry => Boolean(name) && entry.series === id, 'series', name ? `Sermons in <strong>${esc(name)}</strong> Series` : 'Series not found');
}
async function showSermonCollection(title, matches, kind, heading = esc(title)) {
  groupMode.setGuide(null);
  const request = ++navigation;
  speakerObserver?.disconnect();
  closeSeriesTooltip();
  setDraftIndexing(false);
  const article = document.getElementById('article');
  article.onclick = null;
  document.title = title + ' · NC Young Professionals';
  document.querySelectorAll('.week').forEach(link => link.setAttribute('aria-current', 'false'));
  const entries = listedWeeks.filter(matches);
  article.innerHTML = `<h1 class="speaker-heading">${heading}</h1>
    ${entries.length ? entries.map(entry => collectionSermonEntry(entry, kind)).join('') : '<p>No published sermons found for this ' + kind + '.</p>'}`;
  setupSlides();
  // Fetch only nearby cards, with bounded concurrency even for a large archive.
  const queue = [];
  let active = 0;
  async function loadCard(card) {
    const entry = entries.find(entry => entry.id === card.dataset.guideId);
    try {
      const guide = await loadGuide(entry.file);
      if (request !== navigation) return;
      card.querySelector('.speaker-description').innerHTML = (guide.description || []).map(
        paragraph => '<p>' + descriptionHtml(paragraph) + '</p>'
      ).join('');
      if (/^[A-Za-z0-9_-]{11}$/.test(guide.videoId || '')) {
        const thumbnail = document.createElement('a');
        thumbnail.className = 'speaker-thumbnail';
        thumbnail.href = '?week=' + encodeURIComponent(entry.id);
        thumbnail.setAttribute('aria-label', 'Open ' + (entry.sermonTitle || entry.title));
        // The small-screen source is empty: phones never download a video thumbnail.
        thumbnail.innerHTML = `<picture><source media="(min-width: 701px)" srcset="https://i.ytimg.com/vi/${guide.videoId}/mqdefault.jpg"><img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="" width="320" height="180" loading="lazy" decoding="async"></picture>`;
        card.querySelector('.speaker-sermon-body').prepend(thumbnail);
      }
    } catch {
      if (request === navigation) card.querySelector('.speaker-description').innerHTML =
        '<p>Description could not load. <a href="?week=' + encodeURIComponent(entry.id) + '">Open the sermon guide</a>.</p>';
    }
  }
  function drain() {
    if (request !== navigation) return;
    while (active < 4 && queue.length) {
      active++;
      loadCard(queue.shift()).finally(() => { active--; drain(); });
    }
  }
  const cards = article.querySelectorAll('.speaker-sermon');
  if ('IntersectionObserver' in window) {
    speakerObserver = new IntersectionObserver(items => {
      for (const item of items) {
        if (!item.isIntersecting) continue;
        speakerObserver.unobserve(item.target);
        queue.push(item.target);
      }
      drain();
    }, { rootMargin: '400px' });
    cards.forEach(card => speakerObserver.observe(card));
  } else {
    queue.push(...cards);
    drain();
  }
}

function showRequestedGuide(){
  const params = new URLSearchParams(location.search);
  if (params.has('speaker')) return showSpeaker(params.get('speaker'));
  if (params.has('series')) return showSeries(params.get('series'));
  speakerObserver?.disconnect();
  return show(params.get('week'));
}

async function start(){
  setupTranslations().catch(error=>console.error('Could not load Bible translations',error));
  try{
    const data=await readJson('guides.json');
    seriesById=new Map(Object.entries(data.series));
    weeks=data.guides;
    listedWeeks=weeks.filter(w=>w.published===true).sort((a,b)=>b.date.localeCompare(a.date));
    setupArchive();
    addEventListener('popstate',showRequestedGuide);
    await showRequestedGuide();
  }catch{
    document.getElementById('article').innerHTML='<p>The guide could not load. Please refresh.</p>';
  }
}
// A presentation of the existing guide data, not a second independently maintained guide.
const groupMode = (() => {
  const byId = id => document.getElementById(id);
  const modal = byId('group-mode');
  const launch = byId('group-launch');
  const settingsPanel = byId('group-settings');
  const background = byId('group-background');
  const awake = byId('group-awake');
  const status = byId('group-wake-status');
  const setPicker = byId('group-set');
  const content = byId('group-content');
  const card = byId('group-card');
  const question = byId('group-question');
  const follow = byId('group-follow');
  const followToggle = byId('group-follow-toggle');
  const progress = byId('group-progress');
  const next = byId('group-next');
  const prev = byId('group-prev');
  let guide, sets = {}, sourceBackground, wakeLock, requesting = false, epoch = 0;
  let index = 0;
  const positions = new Map(), activeSets = new Map(), shownFollowUps = new Set();
  const getPref = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const savePref = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
  background.value = getPref('gather-group-background') === 'theme' ? 'theme' : 'sermon';
  let keepAwake = getPref('gather-group-awake') === 'true';
  awake.setAttribute('aria-checked', String(keepAwake));
  background.addEventListener('change', () => savePref('gather-group-background', background.value));
  awake.addEventListener('click', () => {
    keepAwake = !keepAwake;
    awake.setAttribute('aria-checked', String(keepAwake));
    savePref('gather-group-awake', String(keepAwake));
  });
  const currentKey = () => guide.id + ':' + setPicker.value;
  const followKey = () => currentKey() + ':' + index;
  const items = () => sets[setPicker.value] || [];
  const hasText = value => Array.isArray(value)
    ? value.some(part => part?.text?.trim() && !part.slide)
    : typeof value === 'string' && value.trim().length > 0;

  function setGuide(value, slideBackground, showYoungProfessional = false) {
    if (modal.open) modal.close();
    guide = value;
    sourceBackground = slideBackground;
    sets = {};
    if (guide) {
      const core = (guide.questions || []).filter(hasText).map(text => ({text}));
      const extra = (guide.extra || []).map((text, i) => ({
        text, reading: guide.extraReadings?.[i], follow: guide.extraFollowUps?.[i]
      })).filter(item => hasText(item.text));
      if (showYoungProfessional && extra.length) sets.yp = extra;
      if (core.length) sets.nc = core;
    }
    launch.hidden = settingsPanel.hidden = Object.keys(sets).length === 0;
    if (!launch.hidden) document.querySelector('.nc-discussion-section')?.before(launch);
    document.body.classList.toggle('has-group-mode', !launch.hidden);
  }

  function applyBackground() {
    modal.classList.remove('group-art');
    modal.style.removeProperty('--group-art');
    if (background.value !== 'sermon' || !sourceBackground) return;
    const variants = Array.isArray(sourceBackground) ? sourceBackground : [{src: sourceBackground}];
    // Portrait cover scales a landscape image to its height, not its width.
    const selected = [...variants].sort((a,b) => (b.width || 0) - (a.width || 0))[0];
    if (!selected?.src) return;
    const image = new Image();
    image.onload = () => {
      if (!modal.open || background.value !== 'sermon' || sourceBackground !== imageSource) return;
      modal.style.setProperty('--group-art', 'url(' + JSON.stringify(selected.src) + ')');
      modal.classList.add('group-art');
    };
    const imageSource = sourceBackground;
    image.src = selected.src;
  }

  // Measure the actual card (including scripture, links and visible follow-ups).
  // One algorithm for every viewport; keep a readable floor and a comfortable ceiling.
  function fitQuestion() {
    if (!modal.open || !content.clientHeight || !content.clientWidth) return;
    const min = 24;
    const max = Math.max(min, Math.floor(Math.min(120, modal.clientWidth * .12, modal.clientHeight * .085)));
    const heightBudget = Math.floor(content.clientHeight * .94);
    const apply = size => card.style.setProperty('--group-font-size', size + 'px');
    const fits = size => {
      apply(size);
      // The card is non-shrinking, so this is its natural, fully wrapped height.
      return card.getBoundingClientRect().height <= heightBudget &&
        card.scrollWidth <= card.clientWidth + 1;
    };
    // Most short questions can use the ceiling immediately.
    if (fits(max)) return;
    // If even the readable minimum exceeds the budget, preserve it and allow scrolling.
    if (!fits(min)) return;
    let low = min, high = max - 1;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (fits(mid)) low = mid;
      else high = mid - 1;
    }
    apply(low);
  }

  let fitQueued = false;
  function queueFit() {
    if (!modal.open || fitQueued) return;
    fitQueued = true;
    requestAnimationFrame(() => {
      fitQueued = false;
      fitQuestion();
    });
  }
  // Observe the available space, not the card whose size we change.
  if ('ResizeObserver' in window) new ResizeObserver(queueFit).observe(content);
  else window.addEventListener('resize', queueFit);
  if (document.fonts) {
    document.fonts.ready.then(queueFit);
    document.fonts.addEventListener('loadingdone', queueFit);
  }

  function render() {
    const entries = items();
    if (!entries.length) return;
    index = Math.max(0, Math.min(index, entries.length - 1));
    positions.set(currentKey(), index);
    const item = entries[index];
    question.innerHTML = (item.reading ? '<div class="group-reading">' + textHtml(item.reading) + '</div>' : '') + textHtml(item.text);
    follow.innerHTML = item.follow ? textHtml(item.follow) : '';
    // Scripture opens separately so the leader returns to the same question.
    modal.querySelectorAll('a[data-passage]').forEach(link => {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    });
    const hasFollow = hasText(item.follow);
    const showFollow = hasFollow && shownFollowUps.has(followKey());
    followToggle.hidden = !hasFollow;
    follow.hidden = !showFollow;
    followToggle.textContent = showFollow ? 'Hide follow-up' : 'Show follow-up';
    followToggle.setAttribute('aria-expanded', String(showFollow));
    byId('group-counter').textContent = 'Question ' + (index + 1) + ' of ' + entries.length;
    progress.setAttribute('aria-valuemin', '1');
    progress.setAttribute('aria-valuemax', String(entries.length));
    progress.setAttribute('aria-valuenow', String(index + 1));
    progress.innerHTML = entries.map((_, i) => '<span class="' + (i < index ? 'complete' : i === index ? 'current' : '') + '"></span>').join('');
    prev.disabled = index === 0;
    next.innerHTML = index === entries.length - 1 ? 'Finish <span aria-hidden="true">✓</span>' : 'Next question <span aria-hidden="true">→</span>';
    fitQuestion();
    content.scrollTop = 0;
  }

  function move(delta) {
    if (index + delta < 0 || index + delta >= items().length) return;
    index += delta;
    render();
  }

  async function requestWake() {
    if (!keepAwake || !modal.open || document.visibilityState !== 'visible' || wakeLock || requesting) return;
    if (!navigator.wakeLock) {
      status.textContent = 'Screen wake lock is unavailable in this browser.';
      status.hidden = false;
      return;
    }
    requesting = true;
    const requestEpoch = epoch;
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (!modal.open || !keepAwake || epoch !== requestEpoch || document.visibilityState !== 'visible') {
        await lock.release();
        return;
      }
      wakeLock = lock;
      status.hidden = true;
      lock.addEventListener('release', () => { if (wakeLock === lock) wakeLock = null; });
    } catch {
      if (modal.open && epoch === requestEpoch) {
        status.textContent = 'Could not keep the screen awake.';
        status.hidden = false;
      }
    } finally {
      requesting = false;
      if (epoch !== requestEpoch && modal.open) requestWake();
    }
  }
  function releaseWake() {
    epoch++;
    if (wakeLock) { const lock = wakeLock; wakeLock = null; lock.release().catch(() => {}); }
  }

  function open() {
    if (!guide || !Object.keys(sets).length || modal.open) return;
    byId('group-title').textContent = guide.sermonTitle || guide.title;
    setPicker.replaceChildren(...Object.keys(sets).map(key => {
      const option = document.createElement('option');
      option.value = key;
      option.textContent = key === 'yp' ? 'Young Professional Questions' : 'Discussion Questions';
      return option;
    }));
    const rememberedSet = activeSets.get(guide.id);
    setPicker.value = Object.hasOwn(sets, rememberedSet) ? rememberedSet : Object.keys(sets)[0];
    byId('group-set-label').hidden = Object.keys(sets).length < 2;
    index = positions.get(currentKey()) || 0;
    status.hidden = true;
    render();
    modal.showModal();
    fitQuestion();
    applyBackground();
    requestWake();
  }
  launch.addEventListener('click', open);
  byId('group-close').addEventListener('click', () => modal.close());
  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => index === items().length - 1 ? modal.close() : move(1));
  setPicker.addEventListener('change', () => {
    activeSets.set(guide.id, setPicker.value);
    index = positions.get(currentKey()) || 0;
    render();
  });
  followToggle.addEventListener('click', () => {
    const key = followKey();
    if (shownFollowUps.has(key)) shownFollowUps.delete(key); else shownFollowUps.add(key);
    const scroll = content.scrollTop;
    render();
    content.scrollTop = scroll;
    followToggle.focus({preventScroll: true});
  });
  modal.addEventListener('close', releaseWake);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') requestWake();
    else releaseWake();
  });
  modal.addEventListener('keydown', event => {
    if (event.target.matches('select, input') || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  modal.addEventListener('click', event => {
    const link = event.target.closest('a[data-slide]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    modal.close();
    if (openLinkedSlide(link.hash) && location.hash !== link.hash) history.pushState(null, '', link.hash);
  });
  let touch;
  content.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 && !event.target.closest('a, button') ?
      {x: event.touches[0].clientX, y: event.touches[0].clientY} : null;
  }, {passive: true});
  content.addEventListener('touchcancel', () => { touch = null; });
  content.addEventListener('touchend', event => {
    if (!touch || !event.changedTouches.length) return;
    const dx = event.changedTouches[0].clientX - touch.x, dy = event.changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
  }, {passive: true});
  return {setGuide};
})();

start();

// Adapt anchor clearance when the header wraps or reading preferences change.
const stickyHeader = document.querySelector('header');
if (stickyHeader) {
  const updateHeaderHeight = () => {
    document.documentElement.style.setProperty('--header-height', `${stickyHeader.getBoundingClientRect().height}px`);
  };
  updateHeaderHeight();
  new ResizeObserver(updateHeaderHeight).observe(stickyHeader);
}

