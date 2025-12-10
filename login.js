
document.addEventListener('DOMContentLoaded', () => {
  const loginBtn = document.getElementById('loginBtn');
  const loginOverlay = document.getElementById('loginOverlay');
  const closeBtn = document.getElementById('closeLogin');
  const loginForm = document.getElementById('loginForm');

  // Function to update login/logout button text based on auth state
  async function updateAuthButton() {
    const { data: { user } } = await supabaseClient.auth.getUser();

    if (user) {
      // User is logged in, change to logout
      loginBtn.textContent = 'Logout';
      // Remove login overlay if open
      loginOverlay.classList.add('hidden');
    } else {
      // No user logged in, show login
      loginBtn.textContent = 'Login';
    }
  }

  // Initial check on page load
  updateAuthButton();

  // Show login overlay if user not logged in or logout if logged in
  loginBtn.addEventListener('click', async () => {
    const { data: { user } } = await supabaseClient.auth.getUser();

    if (user) {
      // User is logged in, perform logout
      const { error } = await supabaseClient.auth.signOut();
      if (error) {
        alert('Logout failed: ' + error.message);
      } else {
        alert('Logged out successfully.');
        location.reload(); // Reload page on logout
      }
    } else {
      // User not logged in, show login overlay
      loginOverlay.classList.remove('hidden');
      loginOverlay.focus();
    }
  });

  // Close overlay on close button
  closeBtn.addEventListener('click', () => {
    loginOverlay.classList.add('hidden');
    loginBtn.focus();
  });

  // Close overlay on clicking outside container
  loginOverlay.addEventListener('click', (e) => {
    if (e.target === loginOverlay) {
      loginOverlay.classList.add('hidden');
      loginBtn.focus();
    }
  });

  // Close overlay on Escape key press
  document.addEventListener('keydown', (e) => {
    if (!loginOverlay.classList.contains('hidden') && e.key === 'Escape') {
      loginOverlay.classList.add('hidden');
      loginBtn.focus();
    }
  });

  // Handle form submission: authenticate with Supabase
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = loginForm.email.value.trim();
    const password = loginForm.password.value.trim();

    if (!email || !password) {
      alert('Please fill out both fields.');
      return;
    }

    try {
      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        alert(`Login error: ${error.message}`);
        return;
      }

      alert(`Welcome back, ${data.user.email}!`);
      loginOverlay.classList.add('hidden');
      loginBtn.focus();
      loginForm.reset();

      // Reload the entire page on successful login
      location.reload();

    } catch (err) {
      alert(`Unexpected error: ${err.message}`);
    }
  });

  // Listen for auth state changes to update button accordingly (optional)
  supabaseClient.auth.onAuthStateChange((_event, session) => {
    updateAuthButton();
  });
});
