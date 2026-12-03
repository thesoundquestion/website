(() => {
  'use strict';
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
