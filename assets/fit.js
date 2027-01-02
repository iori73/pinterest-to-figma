// Size each name to the box it was given.
//   data-fw="480"  -> the line is exactly 480px wide
//   data-fh="420"  -> the (vertical) line is exactly 420px tall
document.fonts.ready.then(() => {
  for (const el of document.querySelectorAll('[data-fw],[data-fh]')) {
    el.style.fontSize = '100px';
    const r = el.getBoundingClientRect();
    const k = el.dataset.fw ? +el.dataset.fw / r.width : +el.dataset.fh / r.height;
    el.style.fontSize = 100 * k + 'px';
  }
  document.body.dataset.fitted = '1';
});
