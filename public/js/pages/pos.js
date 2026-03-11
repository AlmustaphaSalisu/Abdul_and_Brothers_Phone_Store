// POS Page
const POSPage = {
    cart: [],
    selectedPaymentMethod: 'cash',
    allProducts: [],
    
    init() {
        this.loadProducts();
        this.setupEventListeners();
        this.updateCartDisplay();
        this.setupRealTimeUpdates();
    },
    
    setupRealTimeUpdates() {
        // Listen for product changes
        Storage.on('products_changed', () => {
            this.loadProducts();
        });
        
        // Listen for customer changes
        Storage.on('customers_changed', () => {
            this.loadCustomers();
        });
    },
    
    setupEventListeners() {
        const searchInput = document.getElementById('posSearch');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce(() => {
                this.filterProducts();
            }, 300));
        }
        
        const discountInput = document.getElementById('discount');
        const discountType = document.getElementById('discountType');
        
        if (discountInput) {
            discountInput.addEventListener('input', () => this.calculateTotal());
        }
        if (discountType) {
            discountType.addEventListener('change', () => this.calculateTotal());
        }
        
        this.loadCustomers();
    },
    
    loadProducts() {
        this.allProducts = Storage.getProducts().filter(p => p.quantity > 0);
        this.renderProducts();
    },
    
    filterProducts() {
        const searchTerm = document.getElementById('posSearch').value.toLowerCase();
        let filtered = this.allProducts;
        
        if (searchTerm) {
            filtered = filtered.filter(p => 
                p.name.toLowerCase().includes(searchTerm) ||
                p.category.toLowerCase().includes(searchTerm)
            );
        }
        
        this.renderProducts(filtered);
    },
    
    renderProducts(products = this.allProducts) {
        const container = document.getElementById('posProductsGrid');
        if (!container) return;
        
        if (products.length === 0) {
            container.innerHTML = '<div class="col-span-full text-center py-12"><p class="text-gray-500">No products available</p></div>';
            return;
        }
        
        container.innerHTML = products.map(product => {
            const isLowStock = product.quantity <= (product.lowStockLevel || 0);
            return `
                <div class="bg-white rounded-xl p-4 smooth-shadow scale-hover cursor-pointer observe-fade" 
                    onclick="POSPage.addToCart('${product.id}')">
                    <div class="relative mb-2">
                        <img src="${product.imageUrl || 'https://via.placeholder.com/200/667eea/ffffff?text=Product'}" 
                            alt="${product.name}" 
                            class="w-full h-32 object-cover rounded-lg">
                        ${isLowStock ? '<span class="absolute top-1 right-1 px-2 py-1 bg-red-500 text-white rounded text-xs">Low</span>' : ''}
                    </div>
                    <h3 class="font-semibold text-sm mb-1 truncate">${product.name}</h3>
                    <p class="text-xs text-gray-600 mb-2">${product.category}</p>
                    <p class="font-bold text-purple-600">${Utils.formatCurrency(product.sellingPrice)}</p>
                    <p class="text-xs text-gray-500">Stock: ${product.quantity}</p>
                </div>
            `;
        }).join('');
    },
    
    addToCart(productId) {
        const product = this.allProducts.find(p => p.id === productId);
        if (!product) return;
        
        const existingItem = this.cart.find(item => item.productId === productId);
        
        if (existingItem) {
            if (existingItem.quantity >= product.quantity) {
                Utils.showToast('Insufficient stock', 'error');
                return;
            }
            existingItem.quantity++;
        } else {
            this.cart.push({
                productId: product.id,
                name: product.name,
                sellingPrice: product.sellingPrice,
                quantity: 1
            });
        }
        
        this.updateCartDisplay();
        Utils.showToast(`${product.name} added to cart`, 'success');
    },
    
    removeFromCart(productId) {
        this.cart = this.cart.filter(item => item.productId !== productId);
        this.updateCartDisplay();
    },
    
    updateQuantity(productId, change) {
        const item = this.cart.find(item => item.productId === productId);
        if (!item) return;
        
        const product = this.allProducts.find(p => p.id === productId);
        if (!product) return;
        
        const newQuantity = item.quantity + change;
        
        if (newQuantity <= 0) {
            this.removeFromCart(productId);
            return;
        }
        
        if (newQuantity > product.quantity) {
            Utils.showToast('Insufficient stock', 'error');
            return;
        }
        
        item.quantity = newQuantity;
        this.updateCartDisplay();
    },
    
    updateCartDisplay() {
        const container = document.getElementById('cartItems');
        if (!container) return;
        
        if (this.cart.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-center py-8">Cart is empty</p>';
            this.calculateTotal();
            return;
        }
        
        container.innerHTML = this.cart.map(item => {
            const product = this.allProducts.find(p => p.id === item.productId);
            return `
                <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div class="flex-1">
                        <p class="font-semibold text-sm">${item.name}</p>
                        <p class="text-xs text-gray-600">${Utils.formatCurrency(item.sellingPrice)} each</p>
                    </div>
                    <div class="flex items-center space-x-2">
                        <button onclick="POSPage.updateQuantity('${item.productId}', -1)" 
                            class="w-8 h-8 rounded-full bg-red-100 text-red-600 hover:bg-red-200">
                            <i class="fas fa-minus text-xs"></i>
                        </button>
                        <span class="w-8 text-center font-semibold">${item.quantity}</span>
                        <button onclick="POSPage.updateQuantity('${item.productId}', 1)" 
                            class="w-8 h-8 rounded-full bg-green-100 text-green-600 hover:bg-green-200">
                            <i class="fas fa-plus text-xs"></i>
                        </button>
                        <button onclick="POSPage.removeFromCart('${item.productId}')" 
                            class="ml-2 text-red-500 hover:text-red-700">
                            <i class="fas fa-trash text-sm"></i>
                        </button>
                    </div>
                    <div class="ml-4 text-right">
                        <p class="font-bold">${Utils.formatCurrency(item.sellingPrice * item.quantity)}</p>
                    </div>
                </div>
            `;
        }).join('');
        
        this.calculateTotal();
    },
    
    calculateTotal() {
        const subtotal = this.cart.reduce((sum, item) => sum + (item.sellingPrice * item.quantity), 0);
        const discountInput = document.getElementById('discount');
        const discountType = document.getElementById('discountType');
        
        if (!discountInput || !discountType) return;
        
        const discountValue = parseFloat(discountInput.value) || 0;
        let discount = 0;
        
        if (discountType.value === 'percent') {
            discount = (subtotal * discountValue) / 100;
        } else {
            discount = discountValue;
        }
        
        const total = Math.max(0, subtotal - discount);
        
        document.getElementById('subtotal').textContent = Utils.formatCurrency(subtotal);
        document.getElementById('discountAmount').textContent = `-${Utils.formatCurrency(discount)}`;
        document.getElementById('total').textContent = Utils.formatCurrency(total);
    },
    
    selectPaymentMethod(method) {
        this.selectedPaymentMethod = method;
        document.querySelectorAll('.payment-method').forEach(btn => {
            btn.classList.remove('bg-purple-100', 'border-purple-500');
            btn.classList.add('border-gray-300');
        });
        
        const selectedBtn = document.querySelector(`[data-method="${method}"]`);
        if (selectedBtn) {
            selectedBtn.classList.add('bg-purple-100', 'border-purple-500');
            selectedBtn.classList.remove('border-gray-300');
        }
    },
    
    loadCustomers() {
        const customers = Storage.getCustomers();
        const select = document.getElementById('customerSelect');
        if (!select) return;
        
        customers.forEach(customer => {
            const option = document.createElement('option');
            option.value = customer.id;
            option.textContent = `${customer.name} (${customer.phone || 'N/A'})`;
            select.appendChild(option);
        });
    },
    
    completeSale() {
        if (this.cart.length === 0) {
            Utils.showToast('Cart is empty', 'error');
            return;
        }
        
        const discountInput = document.getElementById('discount');
        const discountType = document.getElementById('discountType');
        const customerSelect = document.getElementById('customerSelect');
        
        const subtotal = this.cart.reduce((sum, item) => sum + (item.sellingPrice * item.quantity), 0);
        const discountValue = parseFloat(discountInput.value) || 0;
        let discount = 0;
        
        if (discountType.value === 'percent') {
            discount = (subtotal * discountValue) / 100;
        } else {
            discount = discountValue;
        }
        
        const total = Math.max(0, subtotal - discount);
        
        const sale = {
            items: this.cart.map(item => ({
                productId: item.productId,
                name: item.name,
                quantity: item.quantity,
                sellingPrice: item.sellingPrice,
                total: item.sellingPrice * item.quantity
            })),
            subtotal,
            discount,
            total,
            paymentMethod: this.selectedPaymentMethod,
            customerId: customerSelect.value || null,
            createdAt: new Date().toISOString()
        };
        
        const newSale = Storage.addSale(sale);
        
        // Store sale ID for receipt
        sessionStorage.setItem('lastSaleId', newSale.id);
        
        Utils.showToast('Sale completed successfully!', 'success');
        
        // Clear cart
        this.cart = [];
        this.updateCartDisplay();
        document.getElementById('posSearch').value = '';
        // loadProducts will be called automatically via real-time update
        
        // Navigate to receipt
        setTimeout(() => {
            Router.navigate('/receipt');
        }, 1000);
    },
    
    clearCart() {
        if (this.cart.length === 0) return;
        if (!confirm('Clear cart?')) return;
        
        this.cart = [];
        this.updateCartDisplay();
        Utils.showToast('Cart cleared', 'success');
    }
};

