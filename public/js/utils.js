// Utility Functions
const Utils = {
    // Format currency
    formatCurrency(amount) {
        const settings = Storage.getSettings();
        const currency = settings.currency || '₦';
        return `${currency}${parseFloat(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    },
    
    // Format date
    formatDate(date) {
        if (!date) return '';
        const d = new Date(date);
        return d.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    },
    
    // Generate unique ID
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },
    
    // Show toast notification
    showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-lg fade-in ${
            type === 'success' ? 'bg-green-500' : 
            type === 'error' ? 'bg-red-500' : 
            'bg-blue-500'
        } text-white`;
        toast.textContent = message;
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.3s';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },
    
    // Animate counter
    animateCounter(element, start, end, duration = 1000) {
        const range = end - start;
        const increment = range / (duration / 16);
        let current = start;
        
        const timer = setInterval(() => {
            current += increment;
            if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
                current = end;
                clearInterval(timer);
            }
            element.textContent = this.formatCurrency(current);
        }, 16);
    },
    
    // Initialize scroll animations
    initScrollAnimations() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                }
            });
        }, { threshold: 0.1 });
        
        document.querySelectorAll('.observe-fade').forEach(el => observer.observe(el));
    },
    
    // Validate email
    validateEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    },
    
    // Debounce function
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },
    
    // Print element
    printElement(elementId) {
        const element = document.getElementById(elementId);
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <html>
                <head>
                    <title>Print</title>
                    <style>
                        body { font-family: Arial, sans-serif; padding: 20px; }
                        @media print { body { margin: 0; } }
                    </style>
                </head>
                <body>
                    ${element.innerHTML}
                </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.print();
    },
    
    // Download as PDF (simple HTML to PDF)
    downloadPDF(elementId, filename) {
        const element = document.getElementById(elementId);
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <html>
                <head>
                    <title>${filename}</title>
                    <style>
                        body { font-family: Arial, sans-serif; padding: 20px; }
                    </style>
                </head>
                <body>
                    ${element.innerHTML}
                </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.print();
    },
    
    // Share via WhatsApp
    shareWhatsApp(text) {
        const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
        window.open(url, '_blank');
    },
    
    // Show professional dialog
    showDialog(title, content, options = {}) {
        // Remove existing dialog if any
        const existingDialog = document.getElementById('professionalDialog');
        if (existingDialog) {
            existingDialog.remove();
        }
        
        const dialog = document.createElement('div');
        dialog.id = 'professionalDialog';
        dialog.className = 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm';
        dialog.style.display = 'flex';
        
        const dialogContent = document.createElement('div');
        dialogContent.className = 'bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col slide-up';
        dialogContent.style.maxWidth = options.maxWidth || '800px';
        
        // Header
        const header = document.createElement('div');
        header.className = 'px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gradient-to-r from-purple-600 to-purple-700';
        header.innerHTML = `
            <h2 class="text-xl font-bold text-white">${title}</h2>
            <button onclick="Utils.closeDialog()" class="text-white hover:text-gray-200 transition-colors">
                <i class="fas fa-times text-xl"></i>
            </button>
        `;
        
        // Body
        const body = document.createElement('div');
        body.className = 'px-6 py-4 overflow-y-auto flex-1';
        if (typeof content === 'string') {
            body.innerHTML = content;
        } else {
            body.appendChild(content);
        }
        
        // Footer
        const footer = document.createElement('div');
        footer.className = 'px-6 py-4 border-t border-gray-200 flex justify-end space-x-3 bg-gray-50';
        if (options.showClose !== false) {
            footer.innerHTML = `
                ${options.buttons || ''}
                <button onclick="Utils.closeDialog()" class="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-semibold">
                    ${options.closeText || 'Close'}
                </button>
            `;
        } else {
            footer.innerHTML = options.buttons || '';
        }
        
        dialogContent.appendChild(header);
        dialogContent.appendChild(body);
        dialogContent.appendChild(footer);
        dialog.appendChild(dialogContent);
        
        // Close on backdrop click
        dialog.addEventListener('click', (e) => {
            if (e.target === dialog) {
                this.closeDialog();
            }
        });
        
        // Close on Escape key
        const escapeHandler = (e) => {
            if (e.key === 'Escape') {
                this.closeDialog();
                document.removeEventListener('keydown', escapeHandler);
            }
        };
        document.addEventListener('keydown', escapeHandler);
        
        document.body.appendChild(dialog);
        
        // Animate in
        setTimeout(() => {
            dialogContent.style.transform = 'scale(1)';
            dialogContent.style.opacity = '1';
        }, 10);
        
        return dialog;
    },
    
    // Close dialog
    closeDialog() {
        const dialog = document.getElementById('professionalDialog');
        if (dialog) {
            const content = dialog.querySelector('div > div');
            if (content) {
                content.style.transform = 'scale(0.95)';
                content.style.opacity = '0';
                content.style.transition = 'all 0.2s ease';
            }
            setTimeout(() => {
                dialog.remove();
            }, 200);
        }
    }
};

