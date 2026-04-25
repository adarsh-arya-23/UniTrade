/**
 * api.js
 * 
 * Centralized fetch wrapper for the frontend.
 * Automatically injects the JWT token into the Authorization header
 * and centralizes the base URL.
 */

// Dynamically align the Node API string with the exact hostname in the URL bar
// to natively prevent SameSite cookie dropping natively between 127.0.0.1 and localhost!
const API_BASE_URL = `http://${window.location.hostname}:5000/api`;

const api = {
  /**
   * Helper to retrieve the CSRF token from document.cookie
   * Using vanilla js regex
   */
  getCsrfToken: () => {
    const match = document.cookie.match(new RegExp('(^| )CSRF-TOKEN=([^;]+)'));
    if (match) return match[2];
    return null;
  },

  /**
   * Since JWT token is now strictly HttpOnly, these old wrappers are deprecated.
   * We will keep them returning true if the CSRF-TOKEN cookie exists to satisfy UI checking logic implicitly.
   */
  getToken: () => document.cookie.includes('CSRF-TOKEN'),
  setToken: () => { /* Handled natively via Set-Cookie headers now */ },
  clearToken: async () => {
    // Call our new rigorous /logout endpoint
    await fetch(API_BASE_URL + '/auth/logout', { method: 'POST', credentials: 'include' });
  },

  /**
   * Core request generic fetch wrapper
   */
  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    
    // Default headers
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    // If uploading FormData (images), browser sets Content-Type boundary automatically
    if (options.body instanceof FormData) {
      delete headers['Content-Type'];
    }

    // Extract Double Submit CSRF token manually from non-HttpOnly cookie
    const csrfToken = this.getCsrfToken();
    if (csrfToken && options.method !== 'GET') {
      headers['X-CSRF-Token'] = csrfToken;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        credentials: 'include', // Force browser to send HttpOnly cookies across origins for testing
      });
      
      const data = await response.json();

      // Automatically handle 401 Unauthorized (expired/missing token)
      if (response.status === 401) {
        // Trigger global logout behavior
        this.clearToken();
        // Dispath event so UI can react (redirect to login)
        window.dispatchEvent(new Event('auth_expired'));
      }

      // Return both HTTP status code and the server JSON
      return { status: response.status, data };
    } catch (error) {
      console.error('Fetch Error:', error);
      return { 
        status: 500, 
        data: { success: false, message: 'Network connection failed' } 
      };
    }
  },

  // ─────────────────────────────────────────────
  // Convenience Methods
  // ─────────────────────────────────────────────
  
  get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  },

  post(endpoint, body) {
    const isFormData = body instanceof FormData;
    return this.request(endpoint, {
      method: 'POST',
      body: isFormData ? body : JSON.stringify(body)
    });
  },

  patch(endpoint, body) {
    return this.request(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body)
    });
  },

  delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }
};
