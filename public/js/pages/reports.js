// Reports Page
const ReportsPage = {
    filteredSales: [],
    
    init() {
        this.setDefaultDateRange();
        this.filterReports();
        this.setupRealTimeUpdates();
        // Reports are view-only for staff (no restrictions needed as it's already read-only)
    },
    
    setupRealTimeUpdates() {
        // Listen for sales changes
        Storage.on('sales_changed', () => {
            this.filterReports();
        });
    },
    
    setDefaultDateRange() {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 30); // Last 30 days
        
        document.getElementById('endDate').value = endDate.toISOString().split('T')[0];
        document.getElementById('startDate').value = startDate.toISOString().split('T')[0];
    },
    
    filterReports() {
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;
        
        let sales = Storage.getSales();
        
        if (startDate && endDate) {
            sales = sales.filter(sale => {
                const saleDate = sale.createdAt.split('T')[0];
                return saleDate >= startDate && saleDate <= endDate;
            });
        }
        
        this.filteredSales = sales;
        this.updateSummary();
        this.updateCharts();
        this.updateSalesList();
    },
    
    updateSummary() {
        const totalSales = this.filteredSales.reduce((sum, sale) => sum + (sale.total || 0), 0);
        const totalTransactions = this.filteredSales.length;
        const averageSale = totalTransactions > 0 ? totalSales / totalTransactions : 0;
        
        // Calculate profit
        const products = Storage.getProducts();
        let totalProfit = 0;
        this.filteredSales.forEach(sale => {
            sale.items.forEach(item => {
                const product = products.find(p => p.id === item.productId);
                if (product) {
                    const profit = (item.sellingPrice - product.costPrice) * item.quantity;
                    totalProfit += profit;
                }
            });
        });
        
        document.getElementById('totalSales').textContent = Utils.formatCurrency(totalSales);
        document.getElementById('totalProfit').textContent = Utils.formatCurrency(totalProfit);
        document.getElementById('totalTransactions').textContent = totalTransactions;
        document.getElementById('averageSale').textContent = Utils.formatCurrency(averageSale);
    },
    
    updateCharts() {
        this.updatePaymentMethodChart();
        this.updateBestSellingProducts();
        this.updateDailySalesChart();
    },
    
    updatePaymentMethodChart() {
        const canvas = document.getElementById('paymentMethodChart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const methods = {};
        
        this.filteredSales.forEach(sale => {
            const method = sale.paymentMethod || 'cash';
            methods[method] = (methods[method] || 0) + sale.total;
        });
        
        const labels = Object.keys(methods);
        const values = Object.values(methods);
        const total = values.reduce((sum, v) => sum + v, 0);
        
        const width = canvas.width = canvas.offsetWidth;
        const height = canvas.height = 200;
        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) / 2 - 20;
        
        ctx.clearRect(0, 0, width, height);
        
        if (labels.length === 0) {
            ctx.fillStyle = '#666';
            ctx.font = '14px Inter';
            ctx.textAlign = 'center';
            ctx.fillText('No data available', centerX, centerY);
            return;
        }
        
        let currentAngle = -Math.PI / 2;
        const colors = ['#667eea', '#f5576c', '#4facfe', '#43e97b'];
        
        labels.forEach((label, index) => {
            const sliceAngle = (values[index] / total) * 2 * Math.PI;
            
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
            ctx.closePath();
            ctx.fillStyle = colors[index % colors.length];
            ctx.fill();
            
            // Label
            const labelAngle = currentAngle + sliceAngle / 2;
            const labelX = centerX + Math.cos(labelAngle) * (radius * 0.7);
            const labelY = centerY + Math.sin(labelAngle) * (radius * 0.7);
            
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 12px Inter';
            ctx.textAlign = 'center';
            ctx.fillText(label.toUpperCase(), labelX, labelY);
            
            currentAngle += sliceAngle;
        });
        
        // Legend
        let y = 20;
        labels.forEach((label, index) => {
            ctx.fillStyle = colors[index % colors.length];
            ctx.fillRect(width - 100, y, 15, 15);
            ctx.fillStyle = '#333';
            ctx.font = '12px Inter';
            ctx.textAlign = 'left';
            ctx.fillText(`${label}: ${Utils.formatCurrency(values[index])}`, width - 80, y + 12);
            y += 20;
        });
    },
    
    updateBestSellingProducts() {
        const container = document.getElementById('bestSellingProducts');
        if (!container) return;
        
        const productSales = {};
        
        this.filteredSales.forEach(sale => {
            sale.items.forEach(item => {
                if (!productSales[item.productId]) {
                    productSales[item.productId] = {
                        name: item.name,
                        quantity: 0,
                        revenue: 0
                    };
                }
                productSales[item.productId].quantity += item.quantity;
                productSales[item.productId].revenue += item.total;
            });
        });
        
        const sorted = Object.values(productSales)
            .sort((a, b) => b.quantity - a.quantity)
            .slice(0, 5);
        
        if (sorted.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-center py-4">No sales data</p>';
            return;
        }
        
        container.innerHTML = sorted.map((product, index) => {
            const maxQty = sorted[0].quantity;
            const width = (product.quantity / maxQty) * 100;
            
            return `
                <div class="mb-4">
                    <div class="flex justify-between mb-1">
                        <span class="font-semibold">${index + 1}. ${product.name}</span>
                        <span class="text-sm text-gray-600">${product.quantity} sold</span>
                    </div>
                    <div class="w-full bg-gray-200 rounded-full h-2">
                        <div class="bg-purple-600 h-2 rounded-full" style="width: ${width}%"></div>
                    </div>
                    <p class="text-xs text-gray-500 mt-1">Revenue: ${Utils.formatCurrency(product.revenue)}</p>
                </div>
            `;
        }).join('');
    },
    
    updateDailySalesChart() {
        const canvas = document.getElementById('dailySalesChart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;
        
        if (!startDate || !endDate) return;
        
        const days = [];
        const salesData = [];
        const currentDate = new Date(startDate);
        const end = new Date(endDate);
        
        while (currentDate <= end) {
            const dateStr = currentDate.toISOString().split('T')[0];
            days.push(dateStr);
            
            const daySales = this.filteredSales.filter(s => s.createdAt.startsWith(dateStr));
            const total = daySales.reduce((sum, s) => sum + (s.total || 0), 0);
            salesData.push(total);
            
            currentDate.setDate(currentDate.getDate() + 1);
        }
        
        const max = Math.max(...salesData, 1);
        const width = canvas.width = canvas.offsetWidth;
        const height = canvas.height = 300;
        const barWidth = width / days.length - 2;
        const maxHeight = height - 60;
        
        ctx.clearRect(0, 0, width, height);
        
        salesData.forEach((value, index) => {
            const barHeight = (value / max) * maxHeight;
            const x = index * (barWidth + 2);
            const y = height - barHeight - 40;
            
            const gradient = ctx.createLinearGradient(0, y, 0, height - 40);
            gradient.addColorStop(0, '#667eea');
            gradient.addColorStop(1, '#764ba2');
            
            ctx.fillStyle = gradient;
            ctx.fillRect(x, y, barWidth, barHeight);
            
            ctx.fillStyle = '#666';
            ctx.font = '10px Inter';
            ctx.textAlign = 'center';
            if (value > 0) {
                ctx.fillText(Utils.formatCurrency(value), x + barWidth / 2, y - 5);
            }
            
            const date = new Date(days[index]);
            ctx.fillText(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), x + barWidth / 2, height - 20);
        });
    },
    
    updateSalesList() {
        const container = document.getElementById('salesList');
        if (!container) return;
        
        const recentSales = this.filteredSales.slice(-10).reverse();
        
        if (recentSales.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-center py-4">No sales found</p>';
            return;
        }
        
        container.innerHTML = recentSales.map(sale => {
            return `
                <div class="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                        <p class="font-semibold">${sale.receiptNumber || 'N/A'}</p>
                        <p class="text-sm text-gray-600">${Utils.formatDate(sale.createdAt)}</p>
                        <p class="text-xs text-gray-500">${sale.items.length} item(s)</p>
                    </div>
                    <div class="text-right">
                        <p class="font-bold text-lg">${Utils.formatCurrency(sale.total)}</p>
                        <p class="text-xs text-gray-500 uppercase">${sale.paymentMethod || 'Cash'}</p>
                    </div>
                </div>
            `;
        }).join('');
    }
};

