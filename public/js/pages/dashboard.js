// Dashboard Page
const DashboardPage = {
    init() {
        this.loadShopInfo();
        this.loadStats();
        this.loadLowStockAlerts();
        this.initChart();
        this.setupRealTimeUpdates();
    },
    
    setupRealTimeUpdates() {
        // Listen for any data changes to refresh dashboard
        Storage.on('change', () => {
            this.loadStats();
            this.loadLowStockAlerts();
        });
        
        // Specific listeners for better performance
        Storage.on('sale_added', () => {
            this.loadStats();
        });
        
        Storage.on('product_updated', () => {
            this.loadLowStockAlerts();
        });
        
        Storage.on('products_changed', () => {
            this.loadStats();
            this.loadLowStockAlerts();
        });
    },
    
    loadShopInfo() {
        const settings = Storage.getSettings();
        const user = Auth.getCurrentUser();
        
        if (settings.shopName) {
            document.getElementById('shopName').textContent = settings.shopName;
        }
        if (user) {
            document.getElementById('userName').textContent = user.name;
        }
        
        // Update logo if available in settings, otherwise use default
        const headerLogo = document.getElementById('headerLogo');
        if (headerLogo) {
            if (settings.logoUrl) {
                headerLogo.src = settings.logoUrl;
            } else {
                headerLogo.src = '/ablogo.png';
            }
            // Ensure logo is visible
            headerLogo.style.display = 'block';
            headerLogo.onerror = function() {
                this.src = '/ablogo.png';
                this.style.display = 'block';
            };
        }
    },
    
    loadStats() {
        const today = new Date().toISOString().split('T')[0];
        const sales = Storage.getSales();
        const products = Storage.getProducts();
        
        // Today's sales
        const todaySales = sales.filter(sale => sale.createdAt.startsWith(today));
        const todaySalesTotal = todaySales.reduce((sum, sale) => sum + (sale.total || 0), 0);
        
        // Today's profit
        let todayProfit = 0;
        todaySales.forEach(sale => {
            sale.items.forEach(item => {
                const product = products.find(p => p.id === item.productId);
                if (product) {
                    const profit = (item.sellingPrice - product.costPrice) * item.quantity;
                    todayProfit += profit;
                }
            });
        });
        
        // Total products
        const totalProducts = products.length;
        
        // Low stock count
        const lowStockCount = products.filter(p => p.quantity <= (p.lowStockLevel || 0)).length;
        
        // Animate counters
        const todaySalesEl = document.getElementById('todaySales');
        const todayProfitEl = document.getElementById('todayProfit');
        const totalProductsEl = document.getElementById('totalProducts');
        const lowStockCountEl = document.getElementById('lowStockCount');
        
        if (todaySalesEl) {
            Utils.animateCounter(todaySalesEl, 0, todaySalesTotal, 1000);
        }
        if (todayProfitEl) {
            Utils.animateCounter(todayProfitEl, 0, todayProfit, 1000);
        }
        if (totalProductsEl) {
            totalProductsEl.textContent = totalProducts;
        }
        if (lowStockCountEl) {
            lowStockCountEl.textContent = lowStockCount;
        }
    },
    
    loadLowStockAlerts() {
        const products = Storage.getProducts();
        const lowStock = products.filter(p => p.quantity <= (p.lowStockLevel || 0));
        const container = document.getElementById('lowStockAlerts');
        
        if (!container) return;
        
        if (lowStock.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-center py-4">No low stock items</p>';
            return;
        }
        
        container.innerHTML = lowStock.slice(0, 5).map(product => `
            <div class="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200">
                <div>
                    <p class="font-semibold text-gray-800">${product.name}</p>
                    <p class="text-sm text-gray-600">Stock: ${product.quantity} (Low: ${product.lowStockLevel})</p>
                </div>
                <span class="px-3 py-1 bg-red-500 text-white rounded-full text-sm font-semibold">Low</span>
            </div>
        `).join('');
    },
    
    initChart() {
        const canvas = document.getElementById('salesChart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const sales = Storage.getSales();
        
        // Get last 7 days
        const days = [];
        const salesData = [];
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            days.push(date.toLocaleDateString('en-US', { weekday: 'short' }));
            
            const daySales = sales.filter(s => s.createdAt.startsWith(dateStr));
            const total = daySales.reduce((sum, s) => sum + (s.total || 0), 0);
            salesData.push(total);
        }
        
        // Simple bar chart
        const max = Math.max(...salesData, 1);
        const width = canvas.width = canvas.offsetWidth;
        const height = canvas.height = 200;
        const barWidth = width / 7 - 10;
        const maxHeight = height - 40;
        
        ctx.clearRect(0, 0, width, height);
        
        // Draw bars
        salesData.forEach((value, index) => {
            const barHeight = (value / max) * maxHeight;
            const x = (index * (barWidth + 10)) + 5;
            const y = height - barHeight - 20;
            
            // Gradient
            const gradient = ctx.createLinearGradient(0, y, 0, height - 20);
            gradient.addColorStop(0, '#667eea');
            gradient.addColorStop(1, '#764ba2');
            
            ctx.fillStyle = gradient;
            ctx.fillRect(x, y, barWidth, barHeight);
            
            // Label
            ctx.fillStyle = '#666';
            ctx.font = '12px Inter';
            ctx.textAlign = 'center';
            ctx.fillText(Utils.formatCurrency(value), x + barWidth / 2, y - 5);
            
            // Day label
            ctx.fillText(days[index], x + barWidth / 2, height - 5);
        });
    }
};

