(() => {
  'use strict';
  const views = [...document.querySelectorAll('[data-graph-view]')];
  for (const button of views) button.addEventListener('click', () => {
    const raw = button.dataset.graphView === 'raw';
    for (const b of views) b.setAttribute('aria-pressed', String(b === button));
    for (const path of document.querySelectorAll('[data-raw-d][data-compensated-d]')) path.setAttribute('d', raw ? path.dataset.rawD : path.dataset.compensatedD);
    document.querySelector('#graph-view-note').textContent = raw ? 'Raw measurements are shown: room and microphone response remain.' : 'Experimental compensation is shown. Estimates above 16 kHz are especially uncertain; the correction cannot remove every room reflection.';
  });
  for (const legend of document.querySelectorAll('.speaker-graph-legend')) {
    const chart = legend.nextElementSibling;
    if (!chart || chart.tagName.toLowerCase() !== 'svg') continue;
    const controls = [...legend.querySelectorAll('[data-speaker-trace]')];
    function show(button, visible) {
      button.setAttribute('aria-pressed', String(visible));
      for (const trace of chart.querySelectorAll('[data-trace]')) {
        if (trace.dataset.trace === button.dataset.speakerTrace) trace.classList.toggle('speaker-trace-hidden', !visible);
      }
    }
    for (const button of controls) button.addEventListener('click', () => show(button, button.getAttribute('aria-pressed') !== 'true'));
    legend.querySelector('[data-show-all]').addEventListener('click', () => controls.forEach(button => show(button, true)));
  }
})();
