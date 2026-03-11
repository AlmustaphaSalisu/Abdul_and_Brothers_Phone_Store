// Invoices Page
const InvoicesPage = {
    invoices: [],
    invoiceItems: [],
    
    init() {
        this.loadInvoices();
        this.setupEventListeners();
        this.setupRealTimeUpdates();
    },
    
    setupRealTimeUpdates() {
        // Listen for invoice changes
        Storage.on('invoices_changed', () => {
            this.loadInvoices();
        });
        
        // Listen for customer changes (affects invoice display and modal dropdown)
        Storage.on('customers_changed', () => {
            this.loadInvoices();
            // Update customer dropdown if modal is open
            const modal = document.getElementById('invoiceModal');
            if (modal && !modal.classList.contains('hidden')) {
                this.loadCustomersForInvoice();
            }
        });
    },
    
    setupEventListeners() {
        const statusFilter = document.getElementById('statusFilter');
        const searchInput = document.getElementById('invoiceSearch');
        
        if (statusFilter) {
            statusFilter.addEventListener('change', () => this.filterInvoices());
        }
        
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce(() => {
                this.filterInvoices();
            }, 300));
        }
        
        const form = document.getElementById('invoiceForm');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveInvoice();
            });
        }
    },
    
    loadInvoices() {
        this.invoices = Storage.getInvoices();
        this.renderInvoices();
    },
    
    filterInvoices() {
        const status = document.getElementById('statusFilter').value;
        const search = document.getElementById('invoiceSearch').value.toLowerCase();
        
        let filtered = this.invoices;
        
        if (status) {
            filtered = filtered.filter(i => i.status === status);
        }
        
        if (search) {
            filtered = filtered.filter(i => 
                i.invoiceNumber.toLowerCase().includes(search) ||
                (i.customerName && i.customerName.toLowerCase().includes(search))
            );
        }
        
        this.renderInvoices(filtered);
    },
    
    renderInvoices(invoices = this.invoices) {
        const container = document.getElementById('invoicesList');
        if (!container) return;
        
        if (invoices.length === 0) {
            container.innerHTML = '<div class="text-center py-12"><p class="text-gray-500">No invoices found</p></div>';
            return;
        }
        
        container.innerHTML = invoices.map(invoice => {
            const statusColor = invoice.status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700';
            return `
                <div class="bg-white rounded-xl p-6 smooth-shadow observe-fade">
                    <div class="flex justify-between items-start mb-4">
                        <div>
                            <h3 class="font-bold text-lg">${invoice.invoiceNumber}</h3>
                            <p class="text-gray-600">${invoice.customerName || 'N/A'}</p>
                            <p class="text-sm text-gray-500">${Utils.formatDate(invoice.createdAt)}</p>
                        </div>
                        <div class="text-right">
                            <span class="px-3 py-1 rounded-full text-sm font-semibold ${statusColor}">
                                ${invoice.status.toUpperCase()}
                            </span>
                            <p class="text-xl font-bold mt-2">${Utils.formatCurrency(invoice.total)}</p>
                        </div>
                    </div>
                    
                    <div class="flex space-x-2">
                        <button onclick="InvoicesPage.viewInvoice('${invoice.id}')" 
                            class="flex-1 px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200">
                            <i class="fas fa-eye mr-2"></i>View
                        </button>
                        ${invoice.status === 'unpaid' ? `
                            <button onclick="InvoicesPage.markAsPaid('${invoice.id}')" 
                                class="px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200">
                                <i class="fas fa-check mr-2"></i>Mark Paid
                            </button>
                        ` : ''}
                        <button onclick="InvoicesPage.downloadInvoice('${invoice.id}')" 
                            class="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200">
                            <i class="fas fa-download"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    },
    
    showAddModal() {
        const modal = document.getElementById('invoiceModal');
        if (!modal) return;
        
        this.invoiceItems = [];
        this.updateInvoiceItemsDisplay();
        this.loadCustomersForInvoice();
        this.loadProductsForInvoice();
        
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    },
    
    closeModal() {
        const modal = document.getElementById('invoiceModal');
        if (modal) {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }
    },
    
    loadCustomersForInvoice() {
        const customers = Storage.getCustomers();
        const select = document.getElementById('invoiceCustomer');
        if (!select) return;
        
        select.innerHTML = '<option value="">Select Customer</option>';
        customers.forEach(customer => {
            const option = document.createElement('option');
            option.value = customer.id;
            option.textContent = `${customer.name} (${customer.phone || 'N/A'})`;
            select.appendChild(option);
        });
    },
    
    loadProductsForInvoice() {
        const products = Storage.getProducts();
        const select = document.getElementById('invoiceProduct');
        if (!select) return;
        
        select.innerHTML = '<option value="">Select Product</option>';
        products.forEach(product => {
            const option = document.createElement('option');
            option.value = product.id;
            option.textContent = `${product.name} - ${Utils.formatCurrency(product.sellingPrice)} (Stock: ${product.quantity})`;
            option.dataset.price = product.sellingPrice;
            option.dataset.name = product.name;
            select.appendChild(option);
        });
    },
    
    addProductToInvoice() {
        const productSelect = document.getElementById('invoiceProduct');
        const quantityInput = document.getElementById('invoiceQuantity');
        
        if (!productSelect || !quantityInput) return;
        
        const productId = productSelect.value;
        if (!productId) {
            Utils.showToast('Please select a product', 'error');
            return;
        }
        
        const quantity = parseInt(quantityInput.value) || 1;
        const option = productSelect.options[productSelect.selectedIndex];
        const price = parseFloat(option.dataset.price);
        const name = option.dataset.name;
        
        const existingItem = this.invoiceItems.find(item => item.productId === productId);
        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            this.invoiceItems.push({
                productId,
                name,
                quantity,
                price,
                total: price * quantity
            });
        }
        
        this.updateInvoiceItemsDisplay();
        productSelect.value = '';
        quantityInput.value = 1;
    },
    
    removeInvoiceItem(index) {
        this.invoiceItems.splice(index, 1);
        this.updateInvoiceItemsDisplay();
    },
    
    updateInvoiceItemsDisplay() {
        const container = document.getElementById('invoiceItems');
        const totalEl = document.getElementById('invoiceTotal');
        
        if (!container) return;
        
        if (this.invoiceItems.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-center py-4">No items added</p>';
            if (totalEl) totalEl.textContent = Utils.formatCurrency(0);
            return;
        }
        
        container.innerHTML = this.invoiceItems.map((item, index) => {
            item.total = item.price * item.quantity;
            return `
                <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div class="flex-1">
                        <p class="font-semibold">${item.name}</p>
                        <p class="text-sm text-gray-600">${Utils.formatCurrency(item.price)} x ${item.quantity}</p>
                    </div>
                    <div class="flex items-center space-x-4">
                        <span class="font-bold">${Utils.formatCurrency(item.total)}</span>
                        <button type="button" onclick="InvoicesPage.removeInvoiceItem(${index})" 
                            class="text-red-500 hover:text-red-700">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
        
        const total = this.invoiceItems.reduce((sum, item) => sum + item.total, 0);
        if (totalEl) totalEl.textContent = Utils.formatCurrency(total);
    },
    
    saveInvoice() {
        const customerId = document.getElementById('invoiceCustomer').value;
        if (!customerId) {
            Utils.showToast('Please select a customer', 'error');
            return;
        }
        
        if (this.invoiceItems.length === 0) {
            Utils.showToast('Please add at least one item', 'error');
            return;
        }
        
        const customer = Storage.getCustomers().find(c => c.id === customerId);
        const total = this.invoiceItems.reduce((sum, item) => sum + item.total, 0);
        
        const invoice = {
            customerId,
            customerName: customer ? customer.name : 'N/A',
            items: this.invoiceItems.map(item => ({
                productId: item.productId,
                name: item.name,
                quantity: item.quantity,
                price: item.price,
                total: item.total
            })),
            total,
            status: 'unpaid'
        };
        
        Storage.addInvoice(invoice);
        Utils.showToast('Invoice created successfully', 'success');
        this.closeModal();
        // loadInvoices will be called automatically via real-time update
    },
    
    markAsPaid(id) {
        Storage.updateInvoice(id, { status: 'paid' });
        Utils.showToast('Invoice marked as paid', 'success');
        // loadInvoices will be called automatically via real-time update
    },
    
    viewInvoice(id) {
        const invoice = this.invoices.find(i => i.id === id);
        if (!invoice) return;
        
        const customer = Storage.getCustomers().find(c => c.id === invoice.customerId);
        const settings = Storage.getSettings();
        const statusColor = invoice.status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700';
        
        const content = `
            <div class="space-y-6">
                <!-- Invoice Header -->
                <div class="bg-gradient-to-r from-purple-50 to-purple-100 rounded-xl p-6">
                    <div class="flex justify-between items-start mb-4">
                        <div>
                            <h3 class="text-2xl font-bold text-gray-800 mb-2">${invoice.invoiceNumber}</h3>
                            <p class="text-gray-600">
                                <i class="fas fa-calendar mr-2"></i>${Utils.formatDate(invoice.createdAt)}
                            </p>
                            ${invoice.updatedAt ? `
                                <p class="text-gray-600 text-sm mt-1">
                                    <i class="fas fa-edit mr-2"></i>Updated: ${Utils.formatDate(invoice.updatedAt)}
                                </p>
                            ` : ''}
                        </div>
                        <div class="text-right">
                            <span class="px-4 py-2 rounded-full text-sm font-semibold ${statusColor}">
                                ${invoice.status.toUpperCase()}
                            </span>
                            <p class="text-3xl font-bold text-purple-600 mt-2">${Utils.formatCurrency(invoice.total)}</p>
                        </div>
                    </div>
                </div>
                
                <!-- Customer Info -->
                <div class="bg-white border border-gray-200 rounded-xl p-6">
                    <h4 class="text-lg font-bold mb-4 text-gray-800">
                        <i class="fas fa-user mr-2 text-purple-600"></i>Customer Information
                    </h4>
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <p class="text-sm text-gray-600">Name</p>
                            <p class="font-semibold text-gray-800">${invoice.customerName || 'N/A'}</p>
                        </div>
                        ${customer ? `
                            ${customer.phone ? `
                                <div>
                                    <p class="text-sm text-gray-600">Phone</p>
                                    <p class="font-semibold text-gray-800">${customer.phone}</p>
                                </div>
                            ` : ''}
                            ${customer.email ? `
                                <div>
                                    <p class="text-sm text-gray-600">Email</p>
                                    <p class="font-semibold text-gray-800">${customer.email}</p>
                                </div>
                            ` : ''}
                            ${customer.address ? `
                                <div class="col-span-2">
                                    <p class="text-sm text-gray-600">Address</p>
                                    <p class="font-semibold text-gray-800">${customer.address}</p>
                                </div>
                            ` : ''}
                        ` : ''}
                    </div>
                </div>
                
                <!-- Invoice Items -->
                <div class="bg-white border border-gray-200 rounded-xl p-6">
                    <h4 class="text-lg font-bold mb-4 text-gray-800">
                        <i class="fas fa-list mr-2 text-purple-600"></i>Invoice Items
                    </h4>
                    ${invoice.items && invoice.items.length > 0 ? `
                        <div class="overflow-x-auto">
                            <table class="w-full">
                                <thead>
                                    <tr class="border-b-2 border-gray-200">
                                        <th class="text-left py-3 px-4 text-gray-700 font-semibold">Item</th>
                                        <th class="text-center py-3 px-4 text-gray-700 font-semibold">Quantity</th>
                                        <th class="text-right py-3 px-4 text-gray-700 font-semibold">Unit Price</th>
                                        <th class="text-right py-3 px-4 text-gray-700 font-semibold">Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${invoice.items.map((item, index) => `
                                        <tr class="border-b border-gray-100 ${index % 2 === 0 ? 'bg-gray-50' : ''}">
                                            <td class="py-3 px-4">
                                                <p class="font-semibold text-gray-800">${item.name}</p>
                                            </td>
                                            <td class="py-3 px-4 text-center text-gray-600">${item.quantity}</td>
                                            <td class="py-3 px-4 text-right text-gray-600">${Utils.formatCurrency(item.price)}</td>
                                            <td class="py-3 px-4 text-right font-semibold text-gray-800">${Utils.formatCurrency(item.total)}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                                <tfoot>
                                    <tr class="border-t-2 border-gray-300">
                                        <td colspan="3" class="py-4 px-4 text-right font-bold text-lg text-gray-800">Total:</td>
                                        <td class="py-4 px-4 text-right font-bold text-xl text-purple-600">${Utils.formatCurrency(invoice.total)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    ` : `
                        <p class="text-center py-8 text-gray-500">No items in this invoice</p>
                    `}
                </div>
                
                <!-- Shop Info -->
                <div class="bg-gray-50 rounded-xl p-4 text-center text-sm text-gray-600">
                    <p class="font-semibold">${settings.shopName || 'Abdul And Brothers'}</p>
                    ${settings.address ? `<p>${settings.address}</p>` : ''}
                    ${settings.phone ? `<p>${settings.phone}</p>` : ''}
                </div>
            </div>
        `;
        
        const buttons = `
            ${invoice.status === 'unpaid' ? `
                <button onclick="InvoicesPage.markAsPaid('${invoice.id}'); Utils.closeDialog();" 
                    class="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold">
                    <i class="fas fa-check mr-2"></i>Mark as Paid
                </button>
            ` : ''}
            <button onclick="InvoicesPage.downloadInvoice('${invoice.id}')" 
                class="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold">
                <i class="fas fa-download mr-2"></i>Download/Print
            </button>
        `;
        
        Utils.showDialog(`Invoice Details - ${invoice.invoiceNumber}`, content, {
            maxWidth: '900px',
            buttons: buttons
        });
    },
    
    downloadInvoice(id) {
        const invoice = this.invoices.find(i => i.id === id);
        if (!invoice) return;
        
        // Simple PDF download
        const settings = Storage.getSettings();
        const content = `
            <div style="padding: 40px; font-family: Arial, sans-serif;">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="font-size: 24px; font-weight: bold;">${settings.shopName || 'Abdul And Brothers'}</h1>
                    <p>${settings.address || ''}</p>
                    <p>${settings.phone || ''}</p>
                </div>
                <h2 style="font-size: 20px; margin-bottom: 20px;">Invoice ${invoice.invoiceNumber}</h2>
                <p><strong>Customer:</strong> ${invoice.customerName}</p>
                <p><strong>Date:</strong> ${Utils.formatDate(invoice.createdAt)}</p>
                <p><strong>Status:</strong> ${invoice.status.toUpperCase()}</p>
                <table style="width: 100%; margin-top: 20px; border-collapse: collapse;">
                    <thead>
                        <tr style="border-bottom: 2px solid #000;">
                            <th style="text-align: left; padding: 10px;">Item</th>
                            <th style="text-align: center; padding: 10px;">Qty</th>
                            <th style="text-align: right; padding: 10px;">Price</th>
                            <th style="text-align: right; padding: 10px;">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${invoice.items.map(item => `
                            <tr style="border-bottom: 1px solid #ddd;">
                                <td style="padding: 10px;">${item.name}</td>
                                <td style="text-align: center; padding: 10px;">${item.quantity}</td>
                                <td style="text-align: right; padding: 10px;">${Utils.formatCurrency(item.price)}</td>
                                <td style="text-align: right; padding: 10px;">${Utils.formatCurrency(item.total)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                <div style="margin-top: 20px; text-align: right;">
                    <p style="font-size: 18px; font-weight: bold;">Total: ${Utils.formatCurrency(invoice.total)}</p>
                </div>
            </div>
        `;
        
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`<html><head><title>Invoice ${invoice.invoiceNumber}</title></head><body>${content}</body></html>`);
        printWindow.document.close();
        printWindow.print();
    }
};

