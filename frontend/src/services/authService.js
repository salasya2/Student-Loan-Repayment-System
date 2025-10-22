import { useAuth } from 'react-oidc-context';

// Custom hook for authentication
export function useAuthService() {
  const auth = useAuth();

  // Get user role based on Cognito groups
  const getUserRole = () => {
    if (!auth.user) return null;
    
    console.log('Full user object:', auth.user);
    console.log('User profile:', auth.user.profile);
    console.log('User claims:', auth.user.claims);
    console.log('Access token payload:', auth.user.access_token?.payload);
    
    // Try to get groups from different possible locations
    const groups = auth.user.profile?.['cognito:groups'] || 
                   auth.user.claims?.['cognito:groups'] || 
                   auth.user.access_token?.payload?.['cognito:groups'] || [];
    
    console.log('Found groups:', groups);
    
    if (groups.includes('admins')) {
      return 'admin';
    } else if (groups.includes('users')) {
      return 'employee';
    }
    return null;
  };

  // Check if user is admin
  const isAdmin = () => {
    return getUserRole() === 'admin';
  };

  // Check if user is employee
  const isEmployee = () => {
    return getUserRole() === 'employee';
  };

  // Get user email
  const getUserEmail = () => {
    return auth.user?.profile?.email || 
           auth.user?.claims?.email || 
           auth.user?.access_token?.payload?.email || 
           null;
  };

  // Get user name
  const getUserName = () => {
    return auth.user?.profile?.name || 
           auth.user?.claims?.name ||
           auth.user?.access_token?.payload?.name ||
           auth.user?.profile?.email || 
           auth.user?.claims?.email ||
           auth.user?.access_token?.payload?.email ||
           'User';
  };

  // Sign out with proper redirect
  const signOut = () => {
    const clientId = import.meta.env.VITE_COGNITO_CLIENT_ID;
    const logoutUri = import.meta.env.VITE_LOGOUT_URI;
    const cognitoDomain = `https://${import.meta.env.VITE_COGNITO_DOMAIN}`;
    
    window.location.href = `${cognitoDomain}/logout?client_id=${clientId}&logout_uri=${encodeURIComponent(logoutUri)}`;
  };

  return {
    // Auth state
    isLoading: auth.isLoading,
    error: auth.error,
    isAuthenticated: auth.isAuthenticated,
    user: auth.user,
    
    // User info
    getUserRole,
    isAdmin,
    isEmployee,
    getUserEmail,
    getUserName,
    
    // Auth actions
    signIn: auth.signinRedirect,
    signOut,
    removeUser: auth.removeUser,
  };
}
