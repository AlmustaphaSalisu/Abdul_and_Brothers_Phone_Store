// LocalStorage Management
const Storage = {
    // Event system for real-time updates
    _listeners: {},
    
    // Subscribe to storage events
    on(event, callback) {
        if (!this._listeners[event]) {
            this._listeners[event] = [];
        }
        this._listeners[event].push(callback);
    },
    
    // Unsubscribe from storage events
    off(event, callback) {
        if (this._listeners[event]) {
            this._listeners[event] = this._listeners[event].filter(cb => cb !== callback);
        }
    },
    
    // Emit storage events
    emit(event, data) {
        if (this._listeners[event]) {
            this._listeners[event].forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error('Error in storage event listener:', error);
                }
            });
        }
        // Also emit a general 'change' event
        if (event !== 'change' && this._listeners['change']) {
            this._listeners['change'].forEach(callback => {
                try {
                    callback({ type: event, data });
                } catch (error) {
                    console.error('Error in storage change listener:', error);
                }
            });
        }
    },
    
    // Initialize default data
    init() {
        if (!localStorage.getItem('abdulAndBrothers_initialized')) {
            // Default settings
            this.setSettings({
                shopName: 'Abdul And Brothers',
                logoUrl: '/ablogo.png',
                address: '123 Main Street, City',
                phone: '+234 123 456 7890',
                currency: '₦',
                receiptFooter: 'Thank you for your business!'
            });
            
            // Default users
            this.setUsers([
                {
                    id: this.generateId(),
                    username: 'owner',
                    password: 'owner123',
                    role: 'owner',
                    name: 'Owner',
                    createdAt: new Date().toISOString()
                },
                {
                    id: this.generateId(),
                    username: 'staff',
                    password: 'staff123',
                    role: 'staff',
                    name: 'Staff Member',
                    createdAt: new Date().toISOString()
                }
            ]);
            
            // Initialize empty arrays
            this.setProducts([]);
            this.setSales([]);
            this.setInvoices([]);
            this.setCustomers([]);
            // Activity logs are initialized automatically when first used
            
            // Add some sample products
            this.addSampleData();
            
            localStorage.setItem('abdulAndBrothers_initialized', 'true');
        }
    },
    
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },
    
    // Settings
    getSettings() {
        return JSON.parse(localStorage.getItem('abdulAndBrothers_settings') || '{}');
    },
    
    setSettings(settings) {
        localStorage.setItem('abdulAndBrothers_settings', JSON.stringify(settings));
    },
    
    // Users
    getUsers() {
        return JSON.parse(localStorage.getItem('abdulAndBrothers_users') || '[]');
    },
    
    setUsers(users) {
        localStorage.setItem('abdulAndBrothers_users', JSON.stringify(users));
    },
    
    addUser(user) {
        const users = this.getUsers();
        users.push({
            ...user,
            id: this.generateId(),
            createdAt: new Date().toISOString()
        });
        this.setUsers(users);
    },
    
    // Products
    getProducts() {
        return JSON.parse(localStorage.getItem('abdulAndBrothers_products') || '[]');
    },
    
    setProducts(products) {
        localStorage.setItem('abdulAndBrothers_products', JSON.stringify(products));
    },
    
    addProduct(product) {
        const products = this.getProducts();
        const newProduct = {
            ...product,
            id: this.generateId(),
            createdAt: new Date().toISOString()
        };
        products.push(newProduct);
        this.setProducts(products);
        this.logActivity('product_added', `Product "${product.name}" added`);
        this.emit('product_added', newProduct);
        this.emit('products_changed', products);
        return newProduct;
    },
    
    updateProduct(id, updates) {
        const products = this.getProducts();
        const index = products.findIndex(p => p.id === id);
        if (index !== -1) {
            products[index] = { ...products[index], ...updates, updatedAt: new Date().toISOString() };
            this.setProducts(products);
            this.logActivity('product_updated', `Product "${products[index].name}" updated`);
            this.emit('product_updated', products[index]);
            this.emit('products_changed', products);
            return products[index];
        }
        return null;
    },
    
    deleteProduct(id) {
        const products = this.getProducts();
        const product = products.find(p => p.id === id);
        const filtered = products.filter(p => p.id !== id);
        this.setProducts(filtered);
        if (product) {
            this.logActivity('product_deleted', `Product "${product.name}" deleted`);
            this.emit('product_deleted', product);
            this.emit('products_changed', filtered);
        }
    },
    
    // Sales
    getSales() {
        return JSON.parse(localStorage.getItem('abdulAndBrothers_sales') || '[]');
    },
    
    setSales(sales) {
        localStorage.setItem('abdulAndBrothers_sales', JSON.stringify(sales));
    },
    
    addSale(sale) {
        const sales = this.getSales();
        const newSale = {
            ...sale,
            id: this.generateId(),
            receiptNumber: `RCP-${Date.now()}`,
            createdAt: new Date().toISOString()
        };
        sales.push(newSale);
        this.setSales(sales);
        
        // Update product quantities
        sale.items.forEach(item => {
            const products = this.getProducts();
            const product = products.find(p => p.id === item.productId);
            if (product) {
                product.quantity -= item.quantity;
                this.updateProduct(product.id, { quantity: product.quantity });
            }
        });
        
        // Update customer
        if (sale.customerId) {
            this.updateCustomerSpending(sale.customerId, sale.total);
        }
        
        this.logActivity('sale_completed', `Sale completed: ${Utils.formatCurrency(sale.total)}`);
        this.emit('sale_added', newSale);
        this.emit('sales_changed', sales);
        return newSale;
    },
    
    // Invoices
    getInvoices() {
        return JSON.parse(localStorage.getItem('abdulAndBrothers_invoices') || '[]');
    },
    
    setInvoices(invoices) {
        localStorage.setItem('abdulAndBrothers_invoices', JSON.stringify(invoices));
    },
    
    addInvoice(invoice) {
        const invoices = this.getInvoices();
        const newInvoice = {
            ...invoice,
            id: this.generateId(),
            invoiceNumber: `INV-${Date.now()}`,
            status: invoice.status || 'unpaid',
            createdAt: new Date().toISOString()
        };
        invoices.push(newInvoice);
        this.setInvoices(invoices);
        this.logActivity('invoice_created', `Invoice ${newInvoice.invoiceNumber} created`);
        this.emit('invoice_added', newInvoice);
        this.emit('invoices_changed', invoices);
        return newInvoice;
    },
    
    updateInvoice(id, updates) {
        const invoices = this.getInvoices();
        const index = invoices.findIndex(i => i.id === id);
        if (index !== -1) {
            invoices[index] = { ...invoices[index], ...updates, updatedAt: new Date().toISOString() };
            this.setInvoices(invoices);
            this.logActivity('invoice_updated', `Invoice ${invoices[index].invoiceNumber} updated`);
            this.emit('invoice_updated', invoices[index]);
            this.emit('invoices_changed', invoices);
            return invoices[index];
        }
        return null;
    },
    
    // Customers
    getCustomers() {
        return JSON.parse(localStorage.getItem('abdulAndBrothers_customers') || '[]');
    },
    
    setCustomers(customers) {
        localStorage.setItem('abdulAndBrothers_customers', JSON.stringify(customers));
    },
    
    addCustomer(customer) {
        const customers = this.getCustomers();
        const existing = customers.find(c => c.phone === customer.phone || c.email === customer.email);
        if (existing) {
            return existing;
        }
        const newCustomer = {
            ...customer,
            id: this.generateId(),
            totalSpending: 0,
            lastPurchase: null,
            purchaseCount: 0,
            createdAt: new Date().toISOString()
        };
        customers.push(newCustomer);
        this.setCustomers(customers);
        this.logActivity('customer_added', `Customer "${customer.name}" added`);
        this.emit('customer_added', newCustomer);
        this.emit('customers_changed', customers);
        return newCustomer;
    },
    
    updateCustomerSpending(customerId, amount) {
        const customers = this.getCustomers();
        const customer = customers.find(c => c.id === customerId);
        if (customer) {
            customer.totalSpending = (customer.totalSpending || 0) + amount;
            customer.lastPurchase = new Date().toISOString();
            customer.purchaseCount = (customer.purchaseCount || 0) + 1;
            this.setCustomers(customers);
            this.emit('customer_updated', customer);
            this.emit('customers_changed', customers);
        }
    },
    
    // Activity Logs
    getActivityLogs() {
        return JSON.parse(localStorage.getItem('abdulAndBrothers_activityLogs') || '[]');
    },
    
    logActivity(type, description) {
        const logs = this.getActivityLogs();
        const user = this.getCurrentUser();
        logs.unshift({
            id: this.generateId(),
            type,
            description,
            user: user ? user.name : 'System',
            timestamp: new Date().toISOString()
        });
        // Keep only last 1000 logs
        if (logs.length > 1000) {
            logs.splice(1000);
        }
        localStorage.setItem('abdulAndBrothers_activityLogs', JSON.stringify(logs));
    },
    
    // Current User
    getCurrentUser() {
        return JSON.parse(localStorage.getItem('abdulAndBrothers_currentUser') || 'null');
    },
    
    setCurrentUser(user) {
        localStorage.setItem('abdulAndBrothers_currentUser', JSON.stringify(user));
    },
    
    // Export data
    exportData() {
        return {
            settings: this.getSettings(),
            users: this.getUsers(),
            products: this.getProducts(),
            sales: this.getSales(),
            invoices: this.getInvoices(),
            customers: this.getCustomers(),
            activityLogs: this.getActivityLogs(),
            exportDate: new Date().toISOString()
        };
    },
    
    // Import data
    importData(data) {
        if (data.settings) this.setSettings(data.settings);
        if (data.users) this.setUsers(data.users);
        if (data.products) this.setProducts(data.products);
        if (data.sales) this.setSales(data.sales);
        if (data.invoices) this.setInvoices(data.invoices);
        if (data.customers) this.setCustomers(data.customers);
        if (data.activityLogs) localStorage.setItem('abdulAndBrothers_activityLogs', JSON.stringify(data.activityLogs));
        this.logActivity('data_imported', 'Data imported from backup');
    },
    
    // Add sample data
    addSampleData() {
        const sampleProducts = [
            {
                name: 'iPhone 14 Pro Case',
                category: 'Cases',
                costPrice: 500,
                sellingPrice: 1200,
                quantity: 50,
                lowStockLevel: 10,
                imageUrl: 'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=400'
            },
            {
                name: 'Samsung S23 Screen Protector',
                category: 'Screen Protectors',
                costPrice: 200,
                sellingPrice: 500,
                quantity: 100,
                lowStockLevel: 20,
                imageUrl: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400'
            },
            {
                name: 'Wireless Charger',
                category: 'Chargers',
                costPrice: 800,
                sellingPrice: 2000,
                quantity: 30,
                lowStockLevel: 5,
                imageUrl: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=400'
            },
            {
                name: 'USB-C Cable',
                category: 'Cables',
                costPrice: 150,
                sellingPrice: 400,
                quantity: 200,
                lowStockLevel: 50,
                imageUrl: 'https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?w=400'
            },
            {
                name: 'AirPods Pro Case',
                category: 'Cases',
                costPrice: 300,
                sellingPrice: 800,
                quantity: 25,
                lowStockLevel: 5,
                imageUrl: 'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?w=400'
            }
        ];
        
        sampleProducts.forEach(product => {
            this.addProduct(product);
        });
    }
};

