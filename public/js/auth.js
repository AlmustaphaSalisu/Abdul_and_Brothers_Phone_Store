// Authentication Management
const Auth = {
    // Check if user is logged in
    isAuthenticated() {
        const user = Storage.getCurrentUser();
        return user !== null;
    },
    
    // Get current user
    getCurrentUser() {
        return Storage.getCurrentUser();
    },
    
    // Login
    login(username, password, rememberMe = false) {
        const users = Storage.getUsers();
        const user = users.find(u => u.username === username && u.password === password);
        
        if (user) {
            const userData = { ...user };
            delete userData.password; // Don't store password
            Storage.setCurrentUser(userData);
            Storage.logActivity('user_login', `User "${user.name}" logged in`);
            
            if (rememberMe) {
                localStorage.setItem('abdulAndBrothers_rememberMe', 'true');
            }
            
            return { success: true, user: userData };
        }
        
        return { success: false, message: 'Invalid username or password' };
    },
    
    // Logout
    logout() {
        const user = Storage.getCurrentUser();
        if (user) {
            Storage.logActivity('user_logout', `User "${user.name}" logged out`);
        }
        Storage.setCurrentUser(null);
        localStorage.removeItem('abdulAndBrothers_rememberMe');
        Router.navigate('/login');
    },
    
    // Check role
    hasRole(role) {
        const user = this.getCurrentUser();
        return user && user.role === role;
    },
    
    // Check if owner
    isOwner() {
        return this.hasRole('owner');
    },
    
    // Require authentication
    requireAuth() {
        if (!this.isAuthenticated()) {
            Router.navigate('/login');
            return false;
        }
        return true;
    }
};

