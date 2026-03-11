// Main Application Entry Point
document.addEventListener('DOMContentLoaded', () => {
    try {
        // Initialize storage
        if (typeof Storage !== 'undefined') {
            Storage.init();
        } else {
            console.error('Storage is not defined');
            document.getElementById('app').innerHTML = '<div class="p-8 text-center"><h1 class="text-2xl font-bold text-red-500">Error: Storage module not loaded</h1></div>';
            return;
        }
        
        // Initialize router
        if (typeof Router !== 'undefined') {
            Router.init();
        } else {
            console.error('Router is not defined');
            document.getElementById('app').innerHTML = '<div class="p-8 text-center"><h1 class="text-2xl font-bold text-red-500">Error: Router module not loaded</h1></div>';
            return;
        }
        
        // Handle navigation clicks
        document.addEventListener('click', (e) => {
            if (e.target.matches('[data-nav]') || e.target.closest('[data-nav]')) {
                e.preventDefault();
                const navElement = e.target.closest('[data-nav]') || e.target;
                const path = navElement.getAttribute('data-nav');
                if (path && Router) {
                    Router.navigate(path);
                }
            }
        });
    } catch (error) {
        console.error('Error initializing app:', error);
        document.getElementById('app').innerHTML = `
            <div class="p-8 text-center">
                <h1 class="text-2xl font-bold text-red-500 mb-4">Error Loading Application</h1>
                <p class="text-gray-600">${error.message}</p>
                <p class="text-sm text-gray-500 mt-4">Please check the browser console for more details.</p>
            </div>
        `;
    }
});

