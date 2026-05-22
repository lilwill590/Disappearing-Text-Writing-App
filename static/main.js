const editor       = document.getElementById('editor');
const timerBadge   = document.getElementById('timer-badge');
const progressBar  = document.getElementById('progress-bar');
const wordCount    = document.getElementById('word-count');
const deletedFlash = document.getElementById('deleted-flash');

const LIMIT     = 5000; // ms before deletion
const WARN_AT   = 3000; // ms elapsed → amber warning
const DANGER_AT = 4000; // ms elapsed → red danger

let deadline = null;
let raf      = null;
let started  = false;

function getWords(text) {
  return text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
}

function updateWordCount() {
  const n = getWords(editor.value);
  wordCount.textContent = n === 1 ? '1 word' : n + ' words';
}

function resetTimer() {
  deadline = Date.now() + LIMIT;
  if (!started) {
    started = true;
    tick();
  }
}

function clearTimer() {
  started  = false;
  deadline = null;
  if (raf) { cancelAnimationFrame(raf); raf = null; }
  setIdle();
}

function setIdle() {
  timerBadge.className         = 'idle';
  timerBadge.textContent       = 'IDLE';
  progressBar.style.width      = '0%';
  progressBar.style.background = '#639922';
  editor.classList.remove('warning-state', 'danger-state');
}

function deleteAll() {
  editor.classList.add('danger-state');
  setTimeout(() => {
    editor.classList.add('erasing');
    setTimeout(() => {
      editor.value = '';
      editor.style.opacity = '';
      editor.classList.remove('danger-state', 'erasing', 'warning-state');

      deletedFlash.classList.remove('show');
      void deletedFlash.offsetWidth; // force reflow to restart animation
      deletedFlash.classList.add('show');

      updateWordCount();
      clearTimer();

      setTimeout(() => deletedFlash.classList.remove('show'), 700);
    }, 300);
  }, 200);
}

function tick() {
  if (!started || deadline === null) return;

  const now       = Date.now();
  const remaining = deadline - now;

  if (remaining <= 0) {
    deleteAll();
    return;
  }

  const elapsed = LIMIT - remaining;
  const pct     = Math.min(100, (elapsed / LIMIT) * 100);
  progressBar.style.width = pct + '%';

  const secs = Math.ceil(remaining / 1000);

  if (elapsed >= DANGER_AT) {
    timerBadge.className         = 'danger';
    timerBadge.textContent       = secs + 's';
    progressBar.style.background = '#E24B4A';
    editor.classList.add('danger-state');
    editor.classList.remove('warning-state');
  } else if (elapsed >= WARN_AT) {
    timerBadge.className         = 'warning';
    timerBadge.textContent       = secs + 's';
    progressBar.style.background = '#EF9F27';
    editor.classList.add('warning-state');
    editor.classList.remove('danger-state');
  } else {
    timerBadge.className         = 'safe';
    timerBadge.textContent       = secs + 's';
    progressBar.style.background = '#639922';
    editor.classList.remove('warning-state', 'danger-state');
  }

  raf = requestAnimationFrame(tick);
}

editor.addEventListener('input', () => {
  updateWordCount();
  if (editor.value.length === 0) { clearTimer(); return; }
  resetTimer();
});

// Also reset on keydown so held keys keep pushing the deadline back
editor.addEventListener('keydown', () => {
  if (editor.value.length > 0) resetTimer();
});

editor.focus();
