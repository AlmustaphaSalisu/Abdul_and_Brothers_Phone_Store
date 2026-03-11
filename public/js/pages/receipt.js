// Receipt Page
const ReceiptPage = {
    sale: null,
    
    init() {
        const saleId = sessionStorage.getItem('lastSaleId');
        if (saleId) {
            const sales = Storage.getSales();
            this.sale = sales.find(s => s.id === saleId);
        }
        
        if (!this.sale) {
            // Try to get the last sale
            const sales = Storage.getSales();
            if (sales.length > 0) {
                this.sale = sales[sales.length - 1];
            }
        }
        
        if (this.sale) {
            this.renderReceipt();
        } else {
            document.getElementById('receiptContent').innerHTML = '<p class="text-center text-gray-500 py-8">No receipt found</p>';
        }
    },
    
    renderReceipt() {
        const settings = Storage.getSettings();
        const container = document.getElementById('receiptContent');
        if (!container) return;
        
        const customer = this.sale.customerId ? 
            Storage.getCustomers().find(c => c.id === this.sale.customerId) : null;
        
        container.innerHTML = `
            <div class="text-center mb-6">
                <img src="${settings.logoUrl || '/ablogo.png'}" 
                    alt="Logo" class="mx-auto mb-4 w-24 h-24 rounded-full">
                <h1 class="text-2xl font-bold mb-2">${settings.shopName || 'Abdul And Brothers'}</h1>
                <p class="text-gray-600">${settings.address || ''}</p>
                <p class="text-gray-600">${settings.phone || ''}</p>
            </div>
            
            <div class="border-t border-b py-4 mb-4">
                <div class="flex justify-between mb-2">
                    <span class="text-gray-600">Receipt #:</span>
                    <span class="font-semibold">${this.sale.receiptNumber || 'N/A'}</span>
                </div>
                <div class="flex justify-between mb-2">
                    <span class="text-gray-600">Date:</span>
                    <span class="font-semibold">${Utils.formatDate(this.sale.createdAt)}</span>
                </div>
                ${customer ? `
                    <div class="flex justify-between">
                        <span class="text-gray-600">Customer:</span>
                        <span class="font-semibold">${customer.name}</span>
                    </div>
                ` : ''}
            </div>
            
            <div class="mb-4">
                <h3 class="font-bold mb-3">Items</h3>
                <table class="w-full">
                    <thead>
                        <tr class="border-b">
                            <th class="text-left py-2">Item</th>
                            <th class="text-center py-2">Qty</th>
                            <th class="text-right py-2">Price</th>
                            <th class="text-right py-2">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${this.sale.items.map(item => `
                            <tr class="border-b">
                                <td class="py-2">${item.name}</td>
                                <td class="text-center py-2">${item.quantity}</td>
                                <td class="text-right py-2">${Utils.formatCurrency(item.sellingPrice)}</td>
                                <td class="text-right py-2 font-semibold">${Utils.formatCurrency(item.total)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            
            <div class="border-t pt-4 space-y-2">
                <div class="flex justify-between">
                    <span>Subtotal:</span>
                    <span>${Utils.formatCurrency(this.sale.subtotal || 0)}</span>
                </div>
                ${this.sale.discount > 0 ? `
                    <div class="flex justify-between text-red-600">
                        <span>Discount:</span>
                        <span>-${Utils.formatCurrency(this.sale.discount)}</span>
                    </div>
                ` : ''}
                <div class="flex justify-between text-xl font-bold border-t pt-2">
                    <span>Total:</span>
                    <span>${Utils.formatCurrency(this.sale.total)}</span>
                </div>
                <div class="flex justify-between text-sm text-gray-600 mt-2">
                    <span>Payment Method:</span>
                    <span class="uppercase">${this.sale.paymentMethod || 'Cash'}</span>
                </div>
            </div>
            
            ${settings.receiptFooter ? `
                <div class="mt-6 pt-4 border-t text-center text-gray-600 text-sm">
                    ${settings.receiptFooter}
                </div>
            ` : ''}
            
            <div class="mt-6 text-center text-xs text-gray-500">
                Thank you for your business!
            </div>
        `;
    },
    
    printReceipt() {
        Utils.printElement('receiptContent');
    },
    
    downloadPDF() {
        const settings = Storage.getSettings();
        const filename = `Receipt_${this.sale.receiptNumber || 'N/A'}_${new Date().toISOString().split('T')[0]}`;
        Utils.downloadPDF('receiptContent', filename);
    },
    
    shareWhatsApp() {
        const settings = Storage.getSettings();
        const items = this.sale.items.map(item => 
            `${item.name} x${item.quantity} = ${Utils.formatCurrency(item.total)}`
        ).join('\n');
        
        const text = `*${settings.shopName || 'Abdul And Brothers'}*\n\n` +
            `Receipt #: ${this.sale.receiptNumber}\n` +
            `Date: ${Utils.formatDate(this.sale.createdAt)}\n\n` +
            `*Items:*\n${items}\n\n` +
            `*Total: ${Utils.formatCurrency(this.sale.total)}*\n` +
            `Payment: ${this.sale.paymentMethod.toUpperCase()}\n\n` +
            `Thank you for your business!`;
        
        Utils.shareWhatsApp(text);
    },
    
    goBack() {
        Router.navigate('/pos');
    }
};

