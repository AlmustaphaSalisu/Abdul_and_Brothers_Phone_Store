// Products Page
const ProductsPage = {
    currentProducts: [],
    
    init() {
        this.loadProducts();
        this.setupEventListeners();
        this.setupRealTimeUpdates();
    },
    
    setupRealTimeUpdates() {
        // Listen for product changes
        Storage.on('products_changed', () => {
            this.loadProducts();
        });
    },
    
    setupEventListeners() {
        const searchInput = document.getElementById('productSearch');
        const categoryFilter = document.getElementById('categoryFilter');
        
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce(() => {
                this.filterProducts();
            }, 300));
        }
        
        if (categoryFilter) {
            categoryFilter.addEventListener('change', () => {
                this.filterProducts();
            });
        }
        
        const form = document.getElementById('productForm');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveProduct();
            });
        }
        
        const imageUrlInput = document.getElementById('imageUrl');
        if (imageUrlInput) {
            imageUrlInput.addEventListener('input', () => {
                this.updateImagePreview();
            });
        }
    },
    
    loadProducts() {
        this.currentProducts = Storage.getProducts();
        this.renderProducts();
        this.loadCategories();
    },
    
    loadCategories() {
        const categories = [...new Set(this.currentProducts.map(p => p.category))];
        const select = document.getElementById('categoryFilter');
        const datalist = document.getElementById('categories');
        
        if (select) {
            categories.forEach(cat => {
                const option = document.createElement('option');
                option.value = cat;
                select.appendChild(option);
            });
        }
        
        if (datalist) {
            categories.forEach(cat => {
                const option = document.createElement('option');
                option.value = cat;
                datalist.appendChild(option);
            });
        }
    },
    
    filterProducts() {
        const searchTerm = document.getElementById('productSearch').value.toLowerCase();
        const category = document.getElementById('categoryFilter').value;
        
        let filtered = this.currentProducts;
        
        if (searchTerm) {
            filtered = filtered.filter(p => 
                p.name.toLowerCase().includes(searchTerm) ||
                p.category.toLowerCase().includes(searchTerm)
            );
        }
        
        if (category) {
            filtered = filtered.filter(p => p.category === category);
        }
        
        this.renderProducts(filtered);
    },
    
    renderProducts(products = this.currentProducts) {
        const container = document.getElementById('productsGrid');
        if (!container) return;
        
        if (products.length === 0) {
            container.innerHTML = '<div class="col-span-full text-center py-12"><p class="text-gray-500">No products found</p></div>';
            return;
        }
        
        container.innerHTML = products.map(product => {
            const isLowStock = product.quantity <= (product.lowStockLevel || 0);
            const isOwner = Auth.isOwner();
            return `
                <div class="bg-white rounded-xl p-6 smooth-shadow observe-fade scale-hover">
                    <div class="relative mb-4">
                        <img src="${product.imageUrl || 'https://via.placeholder.com/300/667eea/ffffff?text=Product'}" 
                            alt="${product.name}" 
                            class="w-full h-48 object-cover rounded-lg">
                        ${isLowStock ? '<span class="absolute top-2 right-2 px-3 py-1 bg-red-500 text-white rounded-full text-xs font-semibold">Low Stock</span>' : ''}
                    </div>
                    
                    <h3 class="font-bold text-lg mb-2">${product.name}</h3>
                    <p class="text-sm text-gray-600 mb-2">${product.category}</p>
                    
                    <div class="space-y-2 mb-4">
                        <div class="flex justify-between">
                            <span class="text-gray-600">Cost:</span>
                            <span class="font-semibold">${Utils.formatCurrency(product.costPrice)}</span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-gray-600">Price:</span>
                            <span class="font-semibold text-purple-600">${Utils.formatCurrency(product.sellingPrice)}</span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-gray-600">Stock:</span>
                            <span class="font-semibold ${isLowStock ? 'text-red-600' : 'text-green-600'}">${product.quantity}</span>
                        </div>
                    </div>
                    
                    <div class="flex space-x-2">
                        <button onclick="ProductsPage.editProduct('${product.id}')" 
                            class="flex-1 px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition">
                            <i class="fas fa-edit mr-2"></i>Edit
                        </button>
                        ${isOwner ? `
                            <button onclick="ProductsPage.deleteProduct('${product.id}')" 
                                class="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition">
                                <i class="fas fa-trash"></i>
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');
    },
    
    showAddModal() {
        const modal = document.getElementById('productModal');
        const form = document.getElementById('productForm');
        const title = document.getElementById('modalTitle');
        
        if (modal && form && title) {
            form.reset();
            document.getElementById('productId').value = '';
            title.textContent = 'Add Product';
            modal.classList.remove('hidden');
            modal.classList.add('flex');
            this.updateImagePreview();
        }
    },
    
    closeModal() {
        const modal = document.getElementById('productModal');
        if (modal) {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }
    },
    
    editProduct(id) {
        const product = this.currentProducts.find(p => p.id === id);
        if (!product) return;
        
        const modal = document.getElementById('productModal');
        const form = document.getElementById('productForm');
        const title = document.getElementById('modalTitle');
        
        if (modal && form && title) {
            document.getElementById('productId').value = product.id;
            document.getElementById('productName').value = product.name;
            document.getElementById('productCategory').value = product.category;
            document.getElementById('costPrice').value = product.costPrice;
            document.getElementById('sellingPrice').value = product.sellingPrice;
            document.getElementById('quantity').value = product.quantity;
            document.getElementById('lowStockLevel').value = product.lowStockLevel;
            document.getElementById('imageUrl').value = product.imageUrl || '';
            
            title.textContent = 'Edit Product';
            modal.classList.remove('hidden');
            modal.classList.add('flex');
            this.updateImagePreview();
        }
    },
    
    deleteProduct(id) {
        if (!Auth.isOwner()) {
            Utils.showToast('Only owner can delete products', 'error');
            return;
        }
        
        if (!confirm('Are you sure you want to delete this product?')) return;
        
        Storage.deleteProduct(id);
        Utils.showToast('Product deleted successfully', 'success');
        // loadProducts will be called automatically via real-time update
    },
    
    saveProduct() {
        const id = document.getElementById('productId').value;
        const product = {
            name: document.getElementById('productName').value,
            category: document.getElementById('productCategory').value,
            costPrice: parseFloat(document.getElementById('costPrice').value),
            sellingPrice: parseFloat(document.getElementById('sellingPrice').value),
            quantity: parseInt(document.getElementById('quantity').value),
            lowStockLevel: parseInt(document.getElementById('lowStockLevel').value),
            imageUrl: document.getElementById('imageUrl').value || undefined
        };
        
        if (id) {
            Storage.updateProduct(id, product);
            Utils.showToast('Product updated successfully', 'success');
        } else {
            Storage.addProduct(product);
            Utils.showToast('Product added successfully', 'success');
        }
        
        this.closeModal();
        // loadProducts will be called automatically via real-time update
    },
    
    updateImagePreview() {
        const url = document.getElementById('imageUrl').value;
        const preview = document.getElementById('imagePreview');
        
        if (!preview) return;
        
        if (url) {
            preview.innerHTML = `
                <img src="${url}" alt="Preview" 
                    class="w-32 h-32 object-cover rounded-lg border" 
                    onerror="this.style.display='none'">
            `;
        } else {
            preview.innerHTML = '';
        }
    }
};

