// Login Page
const LoginPage = {
    init() {
        const form = document.getElementById('loginForm');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleLogin();
            });
        }
    },
    
    handleLogin() {
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const rememberMe = document.getElementById('rememberMe').checked;
        
        const result = Auth.login(username, password, rememberMe);
        
        if (result.success) {
            Utils.showToast('Login successful!', 'success');
            setTimeout(() => {
                Router.navigate('/dashboard');
            }, 500);
        } else {
            Utils.showToast(result.message || 'Invalid credentials', 'error');
        }
    }
};

