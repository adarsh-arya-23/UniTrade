/**
 * auth.js
 * 
 * Heavily upgraded: Includes DOM-swapping logic allowing users to submit
 * Step 1 (Registration data) and Step 2 (6-digit OTP data) seamlessly without reloading HTML.
 */

document.addEventListener('DOMContentLoaded', () => {
  const registerForm = document.getElementById('register-form');
  const loginForm = document.getElementById('login-form');

  // We'll store the email globally in memory during registration to inject it into the verify-otp payload silently
  let pendingEmail = '';

  // ─────────────────────────────────────────────
  // Multi-Step Registration Engine
  // ─────────────────────────────────────────────
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const alertBox = document.getElementById('register-alert');
      const btn = document.getElementById('register-btn');
      
      // -- STEP A: Are we submitting the initial info?
      if (!document.getElementById('otp-container')) {
        const name = document.getElementById('name').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        showAlert(alertBox, '', 'none');
        btn.textContent = 'Authenticating Address...';
        btn.disabled = true;

        if (!email.endsWith('@lpu.in')) {
          showAlert(alertBox, 'Strictly @lpu.in institutional emails permitted.', 'error');
          btn.textContent = 'Create Account';
          btn.disabled = false;
          return;
        }

        const response = await api.post('/auth/register', { name, email, password });
        
        btn.textContent = 'Create Account';
        btn.disabled = false;

        if (response.status === 201) {
          // Success! Save the email globally to reference later
          pendingEmail = email;
          
          showAlert(alertBox, response.data.message, 'success');
          
          // Switch the DOM completely (hide name/password inputs securely, display OTP input natively)
          document.getElementById('name').parentElement.style.display = 'none';
          document.getElementById('email').parentElement.style.display = 'none';
          document.getElementById('password').parentElement.style.display = 'none';
          
          // Inject new HTML container seamlessly
          const otpDiv = document.createElement('div');
          otpDiv.id = 'otp-container';
          otpDiv.className = 'filter-group';
          otpDiv.innerHTML = `
            <label style="display:block; margin-bottom:5px;">Enter 6-Digit Code</label>
            <input type="text" id="otp-code" class="glass-input" placeholder="123456" maxlength="6" style="text-align:center; font-size:1.5rem; letter-spacing:8px;" required>
          `;
          
          // Attach it right before the button
          btn.parentElement.insertBefore(otpDiv, btn);
          btn.textContent = 'Verify Authentication Code';
        } else {
          showAlert(alertBox, response.data.message || 'Registration failed.', 'error');
        }
      } 
      // -- STEP B: We are verifying the OTP
      else {
        const otp = document.getElementById('otp-code').value;
        
        showAlert(alertBox, '', 'none');
        btn.textContent = 'Verifying cryptographic payload...';
        btn.disabled = true;
        
        const response = await api.post('/auth/verify-otp', { email: pendingEmail, otp });
        
        btn.textContent = 'Verify Authentication Code';
        btn.disabled = false;

        if (response.status === 201) {
          showAlert(alertBox, 'Registration fully completed. Redirecting to Login...', 'success');
          // Wait 2 seconds, redirect to login
          setTimeout(() => {
            window.location.href = 'login.html';
          }, 2000);
        } else {
          showAlert(alertBox, response.data.message, 'error');
        }
      }
    });
  }

  // ─────────────────────────────────────────────
  // Seamless Login Engine (HttpOnly JWT integration)
  // ─────────────────────────────────────────────
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      
      const alertBox = document.getElementById('login-alert');
      const btn = document.getElementById('login-btn');
      
      showAlert(alertBox, '', 'none');
      btn.textContent = 'Decrypting...';
      btn.disabled = true;

      const response = await api.post('/auth/login', { email, password });
      
      btn.textContent = 'Log In';
      btn.disabled = false;

      if (response.status === 200) {
        // STEP 6 & 8: Verify explicitly before assuming auth succeeded natively
        btn.textContent = 'Verifying Server Session...';
        
        try {
          const verifyAuth = await api.get('/auth/me');
          
          if (verifyAuth.status === 200 && verifyAuth.data.success) {
            console.log('[DEV LOG] Frontend confirmed JWT cookie stored and session valid!');
            window.location.href = '../index.html'; // Safe to redirect
          } else {
            showAlert(alertBox, 'Session dropped. Check browser CORS settings.', 'error');
            btn.textContent = 'Log In';
            btn.disabled = false;
          }
        } catch (err) {
          showAlert(alertBox, 'Network failed reading newly set cookies.', 'error');
          btn.textContent = 'Log In';
          btn.disabled = false;
        }
      } else {
        showAlert(alertBox, response.data.message || 'Login rejected.', 'error');
      }
    });
  }
});

function showAlert(element, text, type) {
  if (type === 'none') {
    element.style.display = 'none';
    element.className = 'alert'; 
    return;
  }
  
  element.style.display = 'block';
  element.innerHTML = text; 
  
  if (type === 'error') {
    element.className = 'alert alert-error';
  } else if (type === 'success') {
    element.className = 'alert alert-success';
  }
}
