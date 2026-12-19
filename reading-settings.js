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
// All three preference menus share disclosure, selection and keyboard behavior.
const settingsPickers = [];
function createSettingsPicker(root, { value, onChange, preview } = {}) {
  const trigger = root.querySelector('.settings-select-trigger');
  const selectedLabel = trigger.querySelector('.settings-select-value');
  const menu = root.querySelector('.settings-select-options');
  const options = [...menu.querySelectorAll('.settings-option')];
  let selected, tabbing = false;
  function select(next) {
    const option = options.find(item => item.dataset.value === next);
    if (!option) return;
    selected = option;
    for (const item of options) item.setAttribute('aria-pressed', String(item === option));
    selectedLabel.textContent = option.dataset.label || option.querySelector('.settings-option-name').textContent;
    if (preview) selectedLabel.style.fontFamily = preview[next];
  }
  function close(restoreFocus = false) {
    if (menu.hidden) return;
    if (restoreFocus) trigger.focus({preventScroll: true});
    menu.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
  }
  function open() {
    for (const picker of settingsPickers) picker.close();
    menu.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    const option = selected || options[0];
    if (option) {
      menu.scrollTop = Math.max(0, option.offsetTop - (menu.clientHeight - option.offsetHeight) / 2);
      option.focus({preventScroll: true});
    }
  }
  if (preview) {
    for (const option of options) option.querySelector('.settings-option-name').style.fontFamily = preview[option.dataset.value];
  }
  select(value);
  trigger.addEventListener('click', () => menu.hidden ? open() : close(true));
  menu.addEventListener('click', event => {
    const option = event.target.closest('.settings-option');
    if (!option || !menu.contains(option)) return;
    select(option.dataset.value);
    onChange?.(option.dataset.value);
    close(true);
  });
  root.addEventListener('keydown', event => {
    if (event.key === 'Tab') {
      tabbing = true;
      setTimeout(() => { tabbing = false; }, 0);
      return;
    }
    if (event.key === 'Escape' && !menu.hidden) {
      event.preventDefault();
      event.stopPropagation();
      close(true);
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') return;
    if (menu.hidden && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      open();
      return;
    }
    if (menu.hidden) return;
    event.preventDefault();
    const at = options.indexOf(document.activeElement);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
      : (Math.max(0, at) + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
    options[next]?.focus();
  });
  root.addEventListener('focusout', event => {
    // Do not shift the dialog during pointer-down on another control. Its
    // click handler closes this picker after the click has been delivered.
    if (tabbing && !root.contains(event.relatedTarget)) close();
  });
  document.addEventListener('click', event => {
    if (!root.contains(event.target)) close();
  });
  const picker = { close, select };
  settingsPickers.push(picker);
  return picker;
}
settings.addEventListener('close', () => {
  for (const picker of settingsPickers) picker.close();
  document.getElementById('translation-help').hidden = true;
  document.getElementById('translation-info').setAttribute('aria-expanded', 'false');
  settingsOpen.focus();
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
}
applyReadingFont();
createSettingsPicker(document.getElementById('font-picker'), {
  value: fontPicker.value,
  preview: readingFonts,
  onChange(value) {
    fontPicker.value = value;
    applyReadingFont();
    try { localStorage.setItem('gather-reading-font', value); } catch {}
  }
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

// Shared translation picker; each page supplies its own link updater.
const escapeSetting = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
async function setupTranslationPicker(catalog, applyTranslation){
  const versions=catalog.translations.slice().sort((a,b)=>a.abbreviation.localeCompare(b.abbreviation,'en'));
  const picker=document.getElementById('translation-picker');
  const options=document.getElementById('translation-options');
  let preferred;
  try{preferred=localStorage.getItem('gather-bible-translation')}catch{}
  options.innerHTML = versions.map(({ abbreviation, name }) => `
    <button type="button" class="settings-option" data-value="${escapeSetting(abbreviation)}" data-label="${escapeSetting(abbreviation)}" aria-pressed="false">
      <span class="settings-option-copy"><span class="settings-option-name"><b>${escapeSetting(abbreviation)}</b> — ${escapeSetting(name)}</span></span>
    </button>`).join('');
  const chosen = versions.find(version=>version.abbreviation===preferred)
    ??versions.find(version=>version.abbreviation===catalog.default) ?? versions[0];
  if (!chosen) return;
  applyTranslation(chosen);
  createSettingsPicker(picker, {
    value: chosen.abbreviation,
    onChange(value) {
      applyTranslation(versions.find(version=>version.abbreviation===value));
      try{localStorage.setItem('gather-bible-translation',value)}catch{}
    }
  });
  picker.hidden=false;
}
