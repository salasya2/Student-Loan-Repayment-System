// Simple, bulletproof Cognito authentication
class SimpleAuth {
  constructor() {
    this.user = null;
    this.listeners = [];
  }

  // Initialize auth - check if user is already logged in
  async initialize() {
    try {
      // Check for existing tokens in URL or localStorage
      const urlParams = new URLSearchParams(window.location.search);
      const code = urlParams.get('code');
      
      if (code) {
        // We're in a callback - process it
        console.log('🔄 Processing OAuth callback...');
        await this.handleCallback(code);
        // Clean up URL
        window.history.replaceState({}, document.title, window.location.pathname);
        console.log('✅ Callback processed successfully');
        return true;
      }
      
      // Check for stored user
      const storedUser = localStorage.getItem('cognito_user');
      if (storedUser) {
        this.user = JSON.parse(storedUser);
        this.notifyListeners();
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Auth initialization error:', error);
      return false;
    }
  }

  // Handle OAuth callback
  async handleCallback(code) {
    try {
      // Exchange code for tokens
      const tokenResponse = await this.exchangeCodeForTokens(code);
      
      // Decode ID token to get user info
      const idTokenPayload = this.decodeJWT(tokenResponse.id_token);
      const accessTokenPayload = this.decodeJWT(tokenResponse.access_token);
      
      // Create user object
      this.user = {
        email: idTokenPayload.email || idTokenPayload.sub,
        name: idTokenPayload.name || idTokenPayload.email || idTokenPayload.sub,
        groups: accessTokenPayload['cognito:groups'] || idTokenPayload['cognito:groups'] || [],
        tokens: tokenResponse,
        idTokenPayload,
        accessTokenPayload
      };
      
      console.log('User created:', {
        email: this.user.email,
        name: this.user.name,
        groups: this.user.groups,
        idTokenPayload: Object.keys(idTokenPayload),
        accessTokenPayload: Object.keys(accessTokenPayload),
        fullIdToken: idTokenPayload,
        fullAccessToken: accessTokenPayload
      });
      
      // Store user
      localStorage.setItem('cognito_user', JSON.stringify(this.user));
      
      this.notifyListeners();
      return this.user;
    } catch (error) {
      console.error('Callback handling error:', error);
      throw error;
    }
  }

  // Exchange authorization code for tokens
  async exchangeCodeForTokens(code) {
    const domain = import.meta.env.VITE_COGNITO_DOMAIN;
    const clientId = import.meta.env.VITE_COGNITO_CLIENT_ID;
    const redirectUri = import.meta.env.VITE_REDIRECT_URI;
    
    console.log('Exchanging code for tokens:', {
      domain,
      clientId,
      redirectUri,
      code: code.substring(0, 10) + '...'
    });
    
    const response = await fetch(`https://${domain}/oauth2/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: clientId,
        code: code,
        redirect_uri: redirectUri,
      }),
    });

    console.log('Token response status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Token exchange error response:', errorText);
      throw new Error(`Token exchange failed: ${response.status} - ${errorText}`);
    }

    const tokenData = await response.json();
    console.log('Token exchange successful:', Object.keys(tokenData));
    return tokenData;
  }

  // Decode JWT token
  decodeJWT(token) {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  }

  // Sign in
  signIn() {
    console.log('SIGNIN CALLED!');
    console.log('Environment check:', {
      domain: import.meta.env.VITE_COGNITO_DOMAIN,
      clientId: import.meta.env.VITE_COGNITO_CLIENT_ID,
      redirectUri: import.meta.env.VITE_REDIRECT_URI
    });
    
    const domain = import.meta.env.VITE_COGNITO_DOMAIN;
    const clientId = import.meta.env.VITE_COGNITO_CLIENT_ID;
    const redirectUri = import.meta.env.VITE_REDIRECT_URI;
    
    if (!domain || !clientId || !redirectUri) {
      console.error('Missing environment variables!');
      alert('Missing environment variables! Check console for details.');
      return;
    }
    
    const authUrl = `https://${domain}/oauth2/authorize?` +
      `response_type=code&` +
      `client_id=${clientId}&` +
      `redirect_uri=${encodeURIComponent(redirectUri)}&` +
      `scope=openid`;
    
    console.log('Redirecting to:', authUrl);
    window.location.href = authUrl;
  }

  // Sign out
  signOut() {
    console.log('Signing out...');
    this.user = null;
    localStorage.removeItem('cognito_user');
    
    const domain = import.meta.env.VITE_COGNITO_DOMAIN;
    const clientId = import.meta.env.VITE_COGNITO_CLIENT_ID;
    const logoutUri = import.meta.env.VITE_LOGOUT_URI;
    
    console.log('Redirecting to Cognito logout:', {
      domain,
      clientId,
      logoutUri
    });
    
    // Clear the URL to prevent callback processing
    window.history.replaceState({}, document.title, window.location.pathname);
    
    window.location.href = `https://${domain}/logout?client_id=${clientId}&logout_uri=${encodeURIComponent(logoutUri)}`;
  }

  // Check if authenticated
  isAuthenticated() {
    return this.user !== null;
  }

  // Get user role based on email pattern
  getUserRole() {
    if (!this.user) return null;
    const email = this.user.email;
    
    console.log('Checking user role for email:', email);
    
    // Check if email matches admin pattern: @admin.*
    if (email && email.includes('@admin.')) {
      console.log('Admin pattern detected:', email);
      return 'admin';
    }
    
    // Any other email format is considered employee (including @asu.edu, @gmail.com, etc.)
    if (email && email.includes('@')) {
      console.log('Employee pattern detected:', email);
      return 'employee';
    }
    
    console.log('No valid email pattern found, returning null');
    return null;
  }

  // Check if admin
  isAdmin() {
    return this.getUserRole() === 'admin';
  }

  // Check if employee
  isEmployee() {
    return this.getUserRole() === 'employee';
  }

  // Get user email
  getUserEmail() {
    return this.user?.email || null;
  }

  // Get user name
  getUserName() {
    return this.user?.name || this.user?.email || 'User';
  }

  // Add listener for auth state changes
  addListener(callback) {
    this.listeners.push(callback);
  }

  // Remove listener
  removeListener(callback) {
    this.listeners = this.listeners.filter(l => l !== callback);
  }

  // Notify all listeners
  notifyListeners() {
    this.listeners.forEach(callback => callback(this.user));
  }
}

// Create singleton instance
const simpleAuth = new SimpleAuth();

export default simpleAuth;
