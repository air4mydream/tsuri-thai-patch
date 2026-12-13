'use strict';
(() => {
  const link = document.getElementById('trailer');
  const dialog = document.getElementById('trailer-dialog');
  if (!link || !dialog || !dialog.showModal) return;
  const video = dialog.querySelector('video');
  const fallback = dialog.querySelector('.trailer-fallback');
  link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    dialog.showModal();
    if (!video.src) video.src = link.href;
    video.play().catch(() => {
      // The built-in controls also allow manual playback.
      if (video.error) fallback.hidden = false;
    });
  });
  video.addEventListener('error', () => { fallback.hidden = false; });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    video.pause();
    video.currentTime = 0;
  });
})();
