import { Amplify } from 'aws-amplify';
import { getCurrentUser, signOut, fetchAuthSession } from 'aws-amplify/auth';
import { Hub } from 'aws-amplify/utils';

// Configure Amplify with fallback values for development
const amplifyConfig = {
  Auth: {
    Cognito: {
      region: import.meta.env.VITE_COGNITO_REGION || 'us-east-1',
      userPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID || 'us-east-1_xxxxxxxx',
      userPoolClientId: import.meta.env.VITE_COGNITO_CLIENT_ID || 'xxxxxxxxxxxxxxxxxxxxxxxxxx',
      loginWith: {
        oauth: {
          domain: import.meta.env.VITE_COGNITO_DOMAIN || 'llm-proxy-ctl.auth.us-east-1.amazoncognito.com',
          scopes: ['email', 'openid', 'profile'],
          redirectSignIn: [import.meta.env.VITE_REDIRECT_URI || 'http://localhost:5174/callback'],
          redirectSignOut: [import.meta.env.VITE_LOGOUT_URI || 'http://localhost:5174/'],
          responseType: 'code',
        },
      },
    },
  },
};

// Always configure Amplify (with fallback values if needed)
Amplify.configure(amplifyConfig);

class AuthService {
  constructor() {
    this.currentUser = null;
    this.userGroups = [];
  }

  // Initialize auth service
  async initialize() {
    // Check if Cognito is properly configured
    if (!import.meta.env.VITE_COGNITO_USER_POOL_ID || 
        !import.meta.env.VITE_COGNITO_CLIENT_ID || 
        !import.meta.env.VITE_COGNITO_DOMAIN) {
      console.log('Cognito not configured, using demo mode');
      return false;
    }

    try {
      await getCurrentUser();
      await this.getCurrentUser();
      return true;
    } catch (error) {
      console.log('No authenticated user');
      return false;
    }
  }

  // Get current authenticated user
  async getCurrentUser() {
    try {
      const user = await getCurrentUser();
      this.currentUser = user;
      
      // Get user groups
      const session = await fetchAuthSession();
      const idToken = session.tokens?.idToken;
      this.userGroups = idToken?.payload['cognito:groups'] || [];
      
      return {
        user,
        groups: this.userGroups,
        isAdmin: this.userGroups.includes('admins'),
        isUser: this.userGroups.includes('users'),
      };
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  }

  // Sign in with Cognito Hosted UI
  async signIn() {
    try {
      // Use Amplify's signInWithRedirect for OAuth
      const { signInWithRedirect } = await import('aws-amplify/auth');
      await signInWithRedirect({ provider: 'Cognito' });
    } catch (error) {
      console.error('Error signing in:', error);
      throw error;
    }
  }

  // Handle OAuth callback
  async handleAuthCallback() {
    try {
      // Use Amplify's fetchAuthSession to handle the callback
      const { fetchAuthSession } = await import('aws-amplify/auth');
      await fetchAuthSession();
      
      // Now get the user data
      const userData = await this.getCurrentUser();
      return userData;
    } catch (error) {
      console.error('Error handling auth callback:', error);
      throw error;
    }
  }

  // Sign out
  async signOut() {
    try {
      await signOut({ global: true });
      this.currentUser = null;
      this.userGroups = [];
    } catch (error) {
      console.error('Error signing out:', error);
      throw error;
    }
  }

  // Check if user is authenticated
  async isAuthenticated() {
    try {
      await getCurrentUser();
      return true;
    } catch (error) {
      return false;
    }
  }

  // Get user role based on groups
  getUserRole() {
    if (this.userGroups.includes('admins')) {
      return 'admin';
    } else if (this.userGroups.includes('users')) {
      return 'employee';
    }
    return null;
  }

  // Get user email
  getUserEmail() {
    return this.currentUser?.attributes?.email || null;
  }

  // Get user name
  getUserName() {
    return this.currentUser?.attributes?.name || 
           this.currentUser?.attributes?.email || 
           'User';
  }
}

// Create singleton instance
const authService = new AuthService();

export default authService;
