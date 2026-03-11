// Customers Page
const CustomersPage = {
    customers: [],
    
    init() {
        this.loadCustomers();
        this.setupEventListeners();
        this.setupRealTimeUpdates();
    },
    
    setupRealTimeUpdates() {
        // Listen for customer changes
        Storage.on('customers_changed', () => {
            this.loadCustomers();
        });
        
        // Listen for sales changes (affects customer spending)
        Storage.on('sales_changed', () => {
            this.loadCustomers();
        });
        
        // Listen for invoice changes (affects customer history)
        Storage.on('invoices_changed', () => {
            this.loadCustomers();
        });
    },
    
    setupEventListeners() {
        const searchInput = document.getElementById('customerSearch');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce(() => {
                this.filterCustomers();
            }, 300));
        }
        
        const form = document.getElementById('customerForm');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveCustomer();
            });
        }
    },
    
    loadCustomers() {
        this.customers = Storage.getCustomers();
        this.renderCustomers();
    },
    
    filterCustomers() {
        const searchTerm = document.getElementById('customerSearch').value.toLowerCase();
        let filtered = this.customers;
        
        if (searchTerm) {
            filtered = filtered.filter(c => 
                c.name.toLowerCase().includes(searchTerm) ||
                (c.phone && c.phone.toLowerCase().includes(searchTerm)) ||
                (c.email && c.email.toLowerCase().includes(searchTerm))
            );
        }
        
        this.renderCustomers(filtered);
    },
    
    renderCustomers(customers = this.customers) {
        const container = document.getElementById('customersGrid');
        if (!container) return;
        
        if (customers.length === 0) {
            container.innerHTML = '<div class="col-span-full text-center py-12"><p class="text-gray-500">No customers found</p></div>';
            return;
        }
        
        container.innerHTML = customers.map(customer => {
            const sales = Storage.getSales().filter(s => s.customerId === customer.id);
            return `
                <div class="bg-white rounded-xl p-6 smooth-shadow observe-fade scale-hover">
                    <div class="flex items-center mb-4">
                        <div class="w-12 h-12 rounded-full gradient-bg flex items-center justify-center text-white text-xl font-bold">
                            ${customer.name.charAt(0).toUpperCase()}
                        </div>
                        <div class="ml-4 flex-1">
                            <h3 class="font-bold text-lg">${customer.name}</h3>
                            <p class="text-sm text-gray-600">${customer.phone || 'No phone'}</p>
                        </div>
                    </div>
                    
                    <div class="space-y-2 mb-4">
                        ${customer.email ? `<p class="text-sm text-gray-600"><i class="fas fa-envelope mr-2"></i>${customer.email}</p>` : ''}
                        ${customer.address ? `<p class="text-sm text-gray-600"><i class="fas fa-map-marker-alt mr-2"></i>${customer.address}</p>` : ''}
                    </div>
                    
                    <div class="border-t pt-4 space-y-2">
                        <div class="flex justify-between">
                            <span class="text-gray-600">Total Spending:</span>
                            <span class="font-bold text-purple-600">${Utils.formatCurrency(customer.totalSpending || 0)}</span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-gray-600">Purchases:</span>
                            <span class="font-semibold">${customer.purchaseCount || 0}</span>
                        </div>
                        ${customer.lastPurchase ? `
                            <div class="flex justify-between">
                                <span class="text-gray-600">Last Purchase:</span>
                                <span class="text-sm">${Utils.formatDate(customer.lastPurchase)}</span>
                            </div>
                        ` : ''}
                    </div>
                    
                    <button onclick="CustomersPage.viewHistory('${customer.id}')" 
                        class="w-full mt-4 px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition">
                        <i class="fas fa-history mr-2"></i>View History
                    </button>
                </div>
            `;
        }).join('');
    },
    
    showAddModal() {
        const modal = document.getElementById('customerModal');
        const form = document.getElementById('customerForm');
        
        if (modal && form) {
            form.reset();
            modal.classList.remove('hidden');
            modal.classList.add('flex');
        }
    },
    
    closeModal() {
        const modal = document.getElementById('customerModal');
        if (modal) {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }
    },
    
    saveCustomer() {
        const customer = {
            name: document.getElementById('customerName').value,
            phone: document.getElementById('customerPhone').value || undefined,
            email: document.getElementById('customerEmail').value || undefined,
            address: document.getElementById('customerAddress').value || undefined
        };
        
        Storage.addCustomer(customer);
        Utils.showToast('Customer added successfully', 'success');
        this.closeModal();
        // loadCustomers will be called automatically via real-time update
    },
    
    viewHistory(customerId) {
        const customer = this.customers.find(c => c.id === customerId);
        if (!customer) return;
        
        const sales = Storage.getSales().filter(s => s.customerId === customerId);
        const invoices = Storage.getInvoices().filter(i => i.customerId === customerId);
        
        // Sort by date (newest first)
        const allTransactions = [
            ...sales.map(s => ({ ...s, type: 'Sale', receiptNumber: s.receiptNumber })),
            ...invoices.map(i => ({ ...i, type: 'Invoice', receiptNumber: i.invoiceNumber }))
        ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        
        const content = `
            <div class="space-y-6">
                <!-- Customer Info -->
                <div class="bg-gradient-to-r from-purple-50 to-purple-100 rounded-xl p-6">
                    <div class="flex items-center mb-4">
                        <div class="w-16 h-16 rounded-full gradient-bg flex items-center justify-center text-white text-2xl font-bold">
                            ${customer.name.charAt(0).toUpperCase()}
                        </div>
                        <div class="ml-4">
                            <h3 class="text-2xl font-bold text-gray-800">${customer.name}</h3>
                            <p class="text-gray-600">${customer.phone || 'No phone'}</p>
                            ${customer.email ? `<p class="text-gray-600">${customer.email}</p>` : ''}
                        </div>
                    </div>
                    <div class="grid grid-cols-3 gap-4 mt-4">
                        <div class="bg-white rounded-lg p-3 text-center">
                            <p class="text-sm text-gray-600">Total Spending</p>
                            <p class="text-xl font-bold text-purple-600">${Utils.formatCurrency(customer.totalSpending || 0)}</p>
                        </div>
                        <div class="bg-white rounded-lg p-3 text-center">
                            <p class="text-sm text-gray-600">Total Purchases</p>
                            <p class="text-xl font-bold text-purple-600">${customer.purchaseCount || 0}</p>
                        </div>
                        <div class="bg-white rounded-lg p-3 text-center">
                            <p class="text-sm text-gray-600">Transactions</p>
                            <p class="text-xl font-bold text-purple-600">${allTransactions.length}</p>
                        </div>
                    </div>
                </div>
                
                <!-- Transaction History -->
                <div>
                    <h4 class="text-lg font-bold mb-4 text-gray-800">Transaction History</h4>
                    ${allTransactions.length === 0 ? `
                        <div class="text-center py-8 text-gray-500">
                            <i class="fas fa-history text-4xl mb-4"></i>
                            <p>No transactions found</p>
                        </div>
                    ` : `
                        <div class="space-y-3 max-h-96 overflow-y-auto">
                            ${allTransactions.map(transaction => {
                                const statusColor = transaction.status === 'paid' || transaction.type === 'Sale' 
                                    ? 'bg-green-100 text-green-700' 
                                    : 'bg-red-100 text-red-700';
                                return `
                                    <div class="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                                        <div class="flex items-center justify-between">
                                            <div class="flex-1">
                                                <div class="flex items-center space-x-3 mb-2">
                                                    <span class="px-3 py-1 rounded-full text-xs font-semibold ${
                                                        transaction.type === 'Sale' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                                                    }">
                                                        ${transaction.type}
                                                    </span>
                                                    <span class="font-semibold text-gray-800">${transaction.receiptNumber}</span>
                                                    ${transaction.status ? `
                                                        <span class="px-2 py-1 rounded-full text-xs font-semibold ${statusColor}">
                                                            ${transaction.status.toUpperCase()}
                                                        </span>
                                                    ` : ''}
                                                </div>
                                                <p class="text-sm text-gray-600">
                                                    <i class="fas fa-calendar mr-2"></i>${Utils.formatDate(transaction.createdAt)}
                                                </p>
                                                ${transaction.items ? `
                                                    <p class="text-sm text-gray-600 mt-1">
                                                        <i class="fas fa-box mr-2"></i>${transaction.items.length} item(s)
                                                    </p>
                                                ` : ''}
                                            </div>
                                            <div class="text-right">
                                                <p class="text-xl font-bold text-purple-600">${Utils.formatCurrency(transaction.total)}</p>
                                                ${transaction.type === 'Invoice' ? `
                                                    <button onclick="InvoicesPage.viewInvoice('${transaction.id}')" 
                                                        class="mt-2 text-sm text-purple-600 hover:text-purple-800">
                                                        <i class="fas fa-eye mr-1"></i>View Details
                                                    </button>
                                                ` : ''}
                                            </div>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    `}
                </div>
            </div>
        `;
        
        Utils.showDialog(`Purchase History - ${customer.name}`, content, {
            maxWidth: '900px'
        });
    }
};

