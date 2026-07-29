// Handles the dashboard page. session check, mood chart, entry list, and the check-in form.

let moodChart = null; // holds the current Chart so it can be destroyed/redrawn

// Converts the AI's plain-text reply into simple HTML (headers + paragraphs)
function formatFeedback(text) {
  // Turn "### Header" lines into <h3>, rest into paragraphs
  const lines = text.split('\n');
  let html = '';
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('### ')) {
      html += `<h3>${trimmed.slice(4)}</h3>`;
    } else {
      html += `<p>${trimmed}</p>`;
    }
  }
  return html;
}

// Formats an ISO date string for display in the entry list (e.g. "Jul 27, 3:45 PM")
function formatDate(iso) {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
  });
}

// Confirms the user is logged in; redirects to the login page if not
async function requireSession() {
  const res = await fetch('/api/auth/me', { credentials: 'include' });
  if (!res.ok) {
    window.location.href = '/homepage';
    return null;
  }
  return res.json();
}

// Formats a date for the chart's x-axis labels (e.g. "Jul 27")
function getShortDate(entry) {
  return new Date(entry.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// Draws/redraws the mood-over-time line chart
function renderChart(entries) {
  // Entries come back newest-first, but the chart should read oldest -> newest
  const ordered = [...entries].reverse();
  const labels = ordered.map(getShortDate);
  const data = ordered.map(entry => entry.mood);

  const ctx = document.getElementById('mood-chart');
  if (moodChart) {
    moodChart.destroy();
  }
  moodChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Mood (1-10)',
        data,
        borderColor: '#5b8a72',
        backgroundColor: 'rgba(91, 138, 114, 0.15)',
        tension: 0.3,
        fill: true,
        pointBackgroundColor: '#5b8a72'
      }]
    },
    options: {
      scales: {
        y: { min: 0, max: 10, ticks: { stepSize: 1 } }
      },
      plugins: {
        legend: { display: false }
      }
    }
  });
}

// Rebuilds the "Past Entries" list HTML and wires up each entry's delete button
function renderEntryList(entries) {
  const list = document.getElementById('entry-list');
  list.innerHTML = '';

  if (entries.length === 0) {
    list.innerHTML = '<li class="empty-state">No entries yet — your check-ins will show up here.</li>';
    return;
  }

  entries.forEach(entry => {
    const li = document.createElement('li');
    li.className = 'entry-item';
    li.innerHTML = `
      <div style="display:flex; gap:12px; align-items:flex-start;">
        <span class="entry-mood-badge">${entry.mood}</span>
        <div>
          <div>${escapeHtml(entry.feeling)}</div>
          <div class="entry-meta">${formatDate(entry.createdAt)}</div>
        </div>
      </div>
      <button class="delete-btn" data-id="${entry._id}">Delete</button>
    `;
    list.appendChild(li);
  });

  list.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      await fetch(`/api/entries/${btn.dataset.id}`, { method: 'DELETE', credentials: 'include' });
      loadEntries();
    });
  });
}

// escapes user text before inserting it as HTML(This stops the browser from reading user text as real webpage code.)
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// Fetches all entries from the API and refreshes both the list and the chart
async function loadEntries() {
  const res = await fetch('/api/entries', { credentials: 'include' });
  if (!res.ok) return;
  const entries = await res.json();
  renderEntryList(entries);
  renderChart(entries);
}

// Keeps the mood number next to the slider in sync as it's dragged
document.getElementById('mood').addEventListener('input', (e) => {
  document.getElementById('mood-value').textContent = e.target.value;
});

// Logs the user out and sends them back to the login page
document.getElementById('logout-btn').addEventListener('click', async () => {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  window.location.href = '/homepage';
});

// Submits a new mood check-in and displays the AI's feedback
document.getElementById('entry-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errorEl = document.getElementById('entry-error');
  const submitBtn = document.getElementById('submit-btn');
  const feedbackEl = document.getElementById('ai-feedback');
  errorEl.textContent = '';

  const mood = document.getElementById('mood').value;
  const feeling = document.getElementById('feeling').value.trim();
  const stressCause = document.getElementById('stress').value.trim();

  if (!feeling) {
    errorEl.textContent = 'Please describe how you are feeling.';
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Thinking...';
  feedbackEl.innerHTML = '<p class="loading">Your AI wellness assistant is reflecting on your entry...</p>';

  try {
    const res = await fetch('/api/entries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ mood, feeling, stressCause })
    });
    const data = await res.json();
    if (!res.ok) {
      errorEl.textContent = data.error || 'Something went wrong.';
      feedbackEl.innerHTML = '<p class="empty-state">No feedback available.</p>';
      return;
    }
    feedbackEl.innerHTML = formatFeedback(data.aiFeedback);
    document.getElementById('feeling').value = '';
    document.getElementById('stress').value = '';
    loadEntries();
  } catch (err) {
    errorEl.textContent = 'Could not reach the server. Please try again.';
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Save & Get Feedback';
  }
});

// Runs when the page loads: check login, greet the user, and load their entries
async function init() {
  const user = await requireSession();
  if (!user) return;
  document.getElementById('welcome-msg').textContent = `Hi, ${user.username}`;
  loadEntries();
}
init();
