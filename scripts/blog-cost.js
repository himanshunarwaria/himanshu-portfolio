// Cost calculator in blog/video-editing-cost.html. The article works without it: the hours
// table and a worked example sit above, and the form stays hidden until this file runs.
// Hours come from the table on that page (data-hours on each option), rates from the visitor.
(function () {
  'use strict';
  const form = document.querySelector('[data-cost-calc]');
  if (!form) return;
  const kind = form.querySelector('[data-calc-kind]');
  const rate = form.querySelector('[data-calc-rate]');
  const total = form.querySelector('[data-calc-total]');
  const detail = form.querySelector('[data-calc-detail]');
  const money = value => '$' + Math.round(value).toLocaleString('en-US');

  const update = () => {
    const [low, high] = kind.selectedOptions[0].dataset.hours.split('-').map(Number);
    const hourly = Number(rate.value);
    if (!rate.value || !Number.isFinite(hourly) || hourly <= 0 || hourly > 1000) {
      total.textContent = 'Enter an hourly rate';
      detail.textContent = 'Use a number from 1 to 1,000.';
      return;
    }
    // 10% on top of the shortest job, 20% on top of the longest: the revision buffer in the article.
    total.textContent = money(low * hourly * 1.1) + ' to ' + money(high * hourly * 1.2);
    detail.textContent = low + ' to ' + high + ' hours at ' + money(hourly) + ' an hour, plus 10% to 20% for changes.';
  };

  form.addEventListener('submit', event => event.preventDefault());
  kind.addEventListener('change', update);
  rate.addEventListener('input', update);
  form.hidden = false;
  update();
}());
