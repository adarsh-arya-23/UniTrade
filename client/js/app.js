/**
 * app.js
 * 
 * Global frontend logic, authentication state management,
 * and UI initialization script.
 */

document.addEventListener('DOMContentLoaded', () => {
  console.log('🌟 UniTrade Frontend Initialized');
  
  checkAuthState();
  
  // Listen for the custom 401 event broadcast by api.js
  window.addEventListener('auth_expired', () => {
    alert('Your session has expired. Please log in again.');
    window.location.href = 'pages/login.html';
  });
});

/**
 * Checks if the user is currently logged in, then alters the NavBar 
 * to either show "Login/Signup" OR "Dashboard / Profile Avatar"
 */
async function checkAuthState() {
  const navLogin = document.getElementById('nav-login');
  const navSignup = document.getElementById('nav-signup');
  const navLinks = document.querySelector('.nav-links');
  
  // STEP 5 & 6: Attempt to silently ping `/api/auth/me` unconditionally.
  // Because HttpOnly cookies are invisible to JS, we must ask the server natively.
  try {
    const res = await api.get('/auth/me');
    
    if (res.status === 200 && res.data.success) {
      // User is genuinely logged in
      const user = res.data.data.user;
    
    // Replace Login/Signup buttons with authenticated options
    if (navLogin && navSignup) {
      navLogin.remove();
      navSignup.remove();
      
      const dashboardLink = document.createElement('a');
      dashboardLink.href = 'pages/dashboard.html';
      dashboardLink.className = 'nav-link';
      dashboardLink.textContent = 'Dashboard';
      
      const logoutBtn = document.createElement('button');
      logoutBtn.className = 'btn btn-outline';
      logoutBtn.textContent = 'Log Out';
      logoutBtn.onclick = () => {
        api.clearToken();
        window.location.reload();
      };
      
      navLinks.appendChild(dashboardLink);
      navLinks.appendChild(logoutBtn);
    }
  } // End of if res.status
  } catch (error) {
     // Implicit failure means they aren't logged in, keep UI showing Login/Signup
     console.log('[DEV LOG] Authenticated UI bypassed natively.');
  }
}
