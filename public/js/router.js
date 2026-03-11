// Simple Router
const Router = {
    currentRoute: '/login',
    
    routes: {
        '/login': '/pages/login.html',
        '/dashboard': '/pages/dashboard.html',
        '/products': '/pages/products.html',
        '/pos': '/pages/pos.html',
        '/receipt': '/pages/receipt.html',
        '/invoices': '/pages/invoices.html',
        '/customers': '/pages/customers.html',
        '/reports': '/pages/reports.html',
        '/settings': '/pages/settings.html'
    },
    
    init() {
        // Handle browser back/forward
        window.addEventListener('popstate', () => {
            this.loadRoute(window.location.pathname);
        });
        
        // Handle initial load
        const path = window.location.pathname;
        if (path === '/' || path === '') {
            this.navigate('/login');
        } else {
            this.loadRoute(path);
        }
    },
    
    navigate(path) {
        window.history.pushState({}, '', path);
        this.loadRoute(path);
    },
    
    async loadRoute(path) {
        this.currentRoute = path;
        
        // Handle root path
        if (path === '/' || path === '') {
            this.navigate('/login');
            return;
        }
        
        // Check authentication for protected routes
        if (path !== '/login' && !Auth.isAuthenticated()) {
            this.navigate('/login');
            return;
        }
        
        // Redirect to dashboard if logged in and on login page
        if (path === '/login' && Auth.isAuthenticated()) {
            this.navigate('/dashboard');
            return;
        }
        
        const route = this.routes[path] || this.routes['/dashboard'];
        
        try {
            const appElement = document.getElementById('app');
            if (!appElement) {
                console.error('App element not found');
                return;
            }
            
            const response = await fetch(route);
            if (!response.ok) {
                throw new Error(`Failed to load page: ${response.status} ${response.statusText}`);
            }
            const html = await response.text();
            appElement.innerHTML = html;
            
            // Initialize page-specific scripts
            this.initPage(path);
            
            // Initialize scroll animations
            if (typeof Utils !== 'undefined' && Utils.initScrollAnimations) {
                setTimeout(() => Utils.initScrollAnimations(), 100);
            }
        } catch (error) {
            console.error('Error loading route:', error);
            const appElement = document.getElementById('app');
            if (appElement) {
                appElement.innerHTML = `
                    <div class="p-8 text-center">
                        <h1 class="text-2xl font-bold text-red-500 mb-2">Error Loading Page</h1>
                        <p class="text-gray-600">${error.message}</p>
                        <button onclick="location.reload()" class="mt-4 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">
                            Reload Page
                        </button>
                    </div>
                `;
            }
        }
    },
    
    initPage(path) {
        // Load page-specific JavaScript
        const pageScripts = {
            '/login': () => LoginPage.init(),
            '/dashboard': () => DashboardPage.init(),
            '/products': () => ProductsPage.init(),
            '/pos': () => POSPage.init(),
            '/receipt': () => ReceiptPage.init(),
            '/invoices': () => InvoicesPage.init(),
            '/customers': () => CustomersPage.init(),
            '/reports': () => ReportsPage.init(),
            '/settings': () => SettingsPage.init()
        };
        
        if (pageScripts[path]) {
            pageScripts[path]();
        }
    }
};

