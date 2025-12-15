document.addEventListener('DOMContentLoaded', () => {
  const loginOverlay = document.getElementById('loginOverlay');
  const closeBtn = document.getElementById('closeLogin');
  const loginForm = document.getElementById('loginForm');
  const logoutBtn = document.getElementById('logoutBtn');

  
  async function checkAuthState() {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (user) {
      logoutBtn.style.display = 'inline-block'; 
    } else {
      logoutBtn.style.display = 'none'; 
    }
    return user;
  }

  
  checkAuthState();

  
  logoutBtn.addEventListener('click', async () => {
    const { error } = await supabaseClient.auth.signOut();
    if (error) {
      alert('Logout failed: ' + error.message);
    } else {
      alert('Logged out successfully.');
      location.reload(); 
    }
  });

  
  document.addEventListener('keydown', async (event) => {
    if (event.key === 'F12') {
      event.preventDefault(); 
      const user = await checkAuthState();
      if (!user) {
        const overlay = document.getElementById('loginOverlay');
        overlay.classList.remove('hidden');
        overlay.focus();
      }
    }
  });

  
  closeBtn.addEventListener('click', () => {
    loginOverlay.classList.add('hidden');
  });

  
  loginOverlay.addEventListener('click', (e) => {
    if (e.target === loginOverlay) {
      loginOverlay.classList.add('hidden');
    }
  });

  
  document.addEventListener('keydown', (e) => {
    if (!loginOverlay.classList.contains('hidden') && e.key === 'Escape') {
      loginOverlay.classList.add('hidden');
    }
  });

  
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
      loginForm.reset();

      
      location.reload();

    } catch (err) {
      alert(`Unexpected error: ${err.message}`);
    }
  });


  supabaseClient.auth.onAuthStateChange((_event, session) => {
    checkAuthState();
  });
});
