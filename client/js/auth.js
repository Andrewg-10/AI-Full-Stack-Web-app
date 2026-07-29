// Handles the landing page: switching tabs, and the login/signup form submissions.

const tabButtons = document.querySelectorAll('.tab-btn');
const loginPanel = document.getElementById('login-panel');
const signupPanel = document.getElementById('signup-panel');
const panels = { login: loginPanel, signup: signupPanel };

// Removes the "active" class from every tab button and every panel
function hideAllTabsAndPanels() {
  tabButtons.forEach(b => b.classList.remove('active'));
  loginPanel.classList.remove('active');
  signupPanel.classList.remove('active');
}

// Clicking a tab button shows its matching panel and hides the other one
tabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    hideAllTabsAndPanels();
    btn.classList.add('active');
    panels[btn.dataset.tab].classList.add('active');
  });
});

// If the user already has a valid session cookie, skip the login page entirely
async function checkAlreadySignedIn() {
  const res = await fetch('/api/auth/me', { credentials: 'include' });
  if (res.ok) {
    window.location.href = '/journal';
  }
}
checkAlreadySignedIn();

// Login form. send credentials to the API and go to the dashboard if eveything is good to go
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errorEl = document.getElementById('login-error');
  errorEl.textContent = '';

  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include', // send/receive the session cookie
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) {
      errorEl.textContent = data.error || 'Unable to Login .';
      return;
    }
    window.location.href = '/journal';
  } catch (err) {
    errorEl.textContent = 'Could not reach the server. Please try again.';
  }
});

// Signup form. create a new account, then go to the dashboard on success
document.getElementById('signup-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errorEl = document.getElementById('signup-error');
  errorEl.textContent = '';

  const username = document.getElementById('signup-username').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const password = document.getElementById('signup-password').value;

  try {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ username, email, password })
    });
    const data = await res.json();
    if (!res.ok) {
      errorEl.textContent = data.error || 'Unable to Sign up.';
      return;
    }
    window.location.href = '/journal';
  } catch (err) {
    errorEl.textContent = 'Could not reach the server. Please try again.';
  }
});
