(function () {
  var jobs = [];
  var jobsEl = document.getElementById('jobs');
  var emptyEl = document.getElementById('empty');
  var errorEl = document.getElementById('error');
  var countEl = document.getElementById('count');
  var searchEl = document.getElementById('search');
  var categoryEl = document.getElementById('category');
  var regionEl = document.getElementById('region');
  var minPayEl = document.getElementById('minPay');
  var sortEl = document.getElementById('sort');

  // In the Drive source layout this page sits in 04-website and jobs.json
  // sits in the sibling 03-checked folder. When publishing, put jobs.json
  // beside index.html; the first path then loads it.
  var jobPaths = ['jobs.json', '../03-checked/jobs.json', '03-checked/jobs.json'];

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function display(value) {
    var text = String(value == null || value === '' ? 'unknown' : value);
    if (text.toLowerCase().indexOf('unknown') === 0) {
      return 'Unknown' + text.slice(7);
    }
    return text;
  }

  function loadJobs(index) {
    if (index >= jobPaths.length) {
      errorEl.hidden = false;
      errorEl.textContent = 'Could not load jobs.json. When publishing, put jobs.json beside index.html, or keep the 03-checked folder next to 04-website.';
      countEl.textContent = '';
      return;
    }
    fetch(jobPaths[index])
      .then(function (response) {
        if (!response.ok) { throw new Error('Not found: ' + jobPaths[index]); }
        return response.json();
      })
      .then(function (data) {
        jobs = Array.isArray(data) ? data : [];
        buildCategoryOptions();
        render();
      })
      .catch(function () { loadJobs(index + 1); });
  }

  function buildCategoryOptions() {
    var seen = {};
    jobs.forEach(function (job) {
      if (job.category && !seen[job.category]) {
        seen[job.category] = true;
        var option = document.createElement('option');
        option.value = job.category;
        option.textContent = job.category;
        categoryEl.appendChild(option);
      }
    });
  }

  function matchesRegion(job) {
    var value = regionEl.value;
    var regions = String(job.eligible_regions || '').toLowerCase();
    if (value === 'worldwide') { return regions.indexOf('worldwide') !== -1; }
    if (value === 'remote-unknown') { return regions.indexOf('no country list shown') !== -1; }
    return true;
  }

  function matchesSearch(job, query) {
    if (!query) { return true; }
    var haystack = [job.title, job.company, job.category, job.pay, job.hours_per_week, job.eligible_regions, job.fit_note]
      .join(' ').toLowerCase();
    return haystack.indexOf(query) !== -1;
  }

  function filterJobs() {
    var query = searchEl.value.trim().toLowerCase();
    var minPay = Number(minPayEl.value || 0);
    var result = jobs.filter(function (job) {
      if (categoryEl.value && job.category !== categoryEl.value) { return false; }
      if (!matchesRegion(job)) { return false; }
      if (minPay && !(job.pay_max_usd != null && job.pay_max_usd >= minPay)) { return false; }
      return matchesSearch(job, query);
    });
    if (sortEl.value === 'pay-desc') {
      result.sort(function (a, b) { return (b.pay_max_usd || 0) - (a.pay_max_usd || 0); });
    } else if (sortEl.value === 'pay-asc') {
      result.sort(function (a, b) { return (a.pay_max_usd || 0) - (b.pay_max_usd || 0); });
    } else if (sortEl.value === 'title') {
      result.sort(function (a, b) { return String(a.title).localeCompare(String(b.title)); });
    } else if (sortEl.value === 'company') {
      result.sort(function (a, b) { return String(a.company).localeCompare(String(b.company)); });
    }
    return result;
  }

  function cardHtml(job) {
    var badge = job.status === 'Verified Active'
      ? '<span class="badge">Verified Active</span>' : '';
    return '<article class="job-card">' +
      badge +
      '<h2>' + escapeHtml(job.title) + '</h2>' +
      '<p class="company-category">' + escapeHtml(job.company) + ' · ' + escapeHtml(job.category) + '</p>' +
      '<dl class="job-meta">' +
        '<div><dt>Pay</dt><dd class="pay">' + escapeHtml(display(job.pay)) + '</dd></div>' +
        '<div><dt>Hours</dt><dd>' + escapeHtml(display(job.hours_per_week)) + '</dd></div>' +
        '<div><dt>Eligible regions</dt><dd>' + escapeHtml(display(job.eligible_regions)) + '</dd></div>' +
        '<div><dt>Date posted</dt><dd>' + escapeHtml(display(job.date_posted)) + '</dd></div>' +
        '<div><dt>Last verified</dt><dd>' + escapeHtml(display(job.verified_date)) + '</dd></div>' +
        '<div><dt>Source</dt><dd>' + escapeHtml(display(job.source)) + '</dd></div>' +
      '</dl>' +
      '<p class="fit-note">' + escapeHtml(display(job.fit_note)) + '</p>' +
      '<a class="apply-link" href="' + escapeHtml(job.apply_url) + '" target="_blank" rel="noopener noreferrer">View job and apply on source site</a>' +
    '</article>';
  }

  function render() {
    var result = filterJobs();
    jobsEl.innerHTML = result.map(cardHtml).join('');
    emptyEl.hidden = result.length !== 0;
    countEl.textContent = 'Showing ' + result.length + ' of ' + jobs.length + ' checked jobs. Verified means the source page was opened and appeared open on the verified date.';
  }

  [searchEl, categoryEl, regionEl, minPayEl, sortEl].forEach(function (el) {
    el.addEventListener('input', render);
    el.addEventListener('change', render);
  });

  loadJobs(0);
})();
