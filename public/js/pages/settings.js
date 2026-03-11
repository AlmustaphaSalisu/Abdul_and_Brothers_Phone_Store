// Settings Page
const SettingsPage = {
    init() {
        this.loadSettings();
        this.setupEventListeners();
        if (Auth.isOwner()) {
            const userSection = document.getElementById('userManagementSection');
            const passwordSection = document.getElementById('passwordChangeSection');
            const backupSection = document.getElementById('backupSection');
            if (userSection) userSection.style.display = 'block';
            if (passwordSection) passwordSection.style.display = 'block';
            if (backupSection) backupSection.style.display = 'block';
            this.loadUsers();
        } else {
            // Staff: Make shop settings read-only
            this.makeShopSettingsReadOnly();
        }
        this.loadActivityLogs();
    },
    
    setupEventListeners() {
        const shopForm = document.getElementById('shopSettingsForm');
        if (shopForm) {
            shopForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveShopSettings();
            });
        }
        
        const userForm = document.getElementById('userForm');
        if (userForm) {
            userForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveUser();
            });
        }
        
        const logoUrlInput = document.getElementById('logoUrl');
        if (logoUrlInput) {
            logoUrlInput.addEventListener('input', () => {
                this.updateLogoPreview();
            });
        }
        
        const passwordForm = document.getElementById('passwordChangeForm');
        if (passwordForm) {
            passwordForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.changePassword();
            });
        }
    },
    
    loadSettings() {
        const settings = Storage.getSettings();
        
        if (document.getElementById('shopName')) document.getElementById('shopName').value = settings.shopName || '';
        if (document.getElementById('logoUrl')) document.getElementById('logoUrl').value = settings.logoUrl || '';
        if (document.getElementById('address')) document.getElementById('address').value = settings.address || '';
        if (document.getElementById('phone')) document.getElementById('phone').value = settings.phone || '';
        if (document.getElementById('currency')) document.getElementById('currency').value = settings.currency || '₦';
        if (document.getElementById('receiptFooter')) document.getElementById('receiptFooter').value = settings.receiptFooter || '';
        
        this.updateLogoPreview();
    },
    
    saveShopSettings() {
        if (!Auth.isOwner()) {
            Utils.showToast('Only owner can modify shop settings', 'error');
            return;
        }
        
        const settings = {
            shopName: document.getElementById('shopName').value,
            logoUrl: document.getElementById('logoUrl').value || undefined,
            address: document.getElementById('address').value || undefined,
            phone: document.getElementById('phone').value || undefined,
            currency: document.getElementById('currency').value || '₦',
            receiptFooter: document.getElementById('receiptFooter').value || undefined
        };
        
        Storage.setSettings(settings);
        Utils.showToast('Settings saved successfully', 'success');
    },
    
    makeShopSettingsReadOnly() {
        const form = document.getElementById('shopSettingsForm');
        if (!form) return;
        
        // Disable all inputs
        const inputs = form.querySelectorAll('input, textarea, select');
        inputs.forEach(input => {
            input.disabled = true;
            input.classList.add('bg-gray-50', 'cursor-not-allowed');
            input.classList.remove('focus:ring-2', 'focus:ring-purple-500', 'focus:border-purple-500');
        });
        
        // Hide save button, show read-only message
        const buttonContainer = document.getElementById('shopSettingsButton');
        const readOnlyMessage = document.getElementById('shopSettingsReadOnly');
        if (buttonContainer) buttonContainer.style.display = 'none';
        if (readOnlyMessage) readOnlyMessage.style.display = 'block';
        
        // Update description
        const description = document.getElementById('shopSettingsDescription');
        if (description) {
            description.textContent = 'View shop details (read-only)';
        }
    },
    
    updateLogoPreview() {
        const url = document.getElementById('logoUrl').value;
        const preview = document.getElementById('logoPreview');
        
        if (!preview) return;
        
        if (url) {
            preview.innerHTML = `
                <div class="inline-block p-3 bg-gray-50 rounded-xl border-2 border-gray-200">
                    <img src="${url}" alt="Logo Preview" 
                        class="w-20 h-20 object-contain rounded-lg" 
                        onerror="this.parentElement.innerHTML='<p class=\\'text-red-500 text-sm\\'>Invalid image URL</p>'">
                </div>
            `;
        } else {
            preview.innerHTML = '';
        }
    },
    
    loadUsers() {
        if (!Auth.isOwner()) return;
        
        const users = Storage.getUsers();
        const container = document.getElementById('usersList');
        if (!container) return;
        
        const staffUsers = users.filter(u => u.role === 'staff');
        
        if (staffUsers.length === 0) {
            container.innerHTML = `
                <div class="text-center py-8 border-2 border-dashed border-gray-200 rounded-xl">
                    <i class="fas fa-users text-4xl text-gray-300 mb-3"></i>
                    <p class="text-gray-500 font-medium">No staff members yet</p>
                    <p class="text-sm text-gray-400 mt-1">Click "Add Staff" to create one</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = staffUsers.map(user => {
            return `
                <div class="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl border border-gray-200 hover:shadow-md transition-all">
                    <div class="flex items-center space-x-4">
                        <div class="w-12 h-12 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center">
                            <i class="fas fa-user text-white"></i>
                        </div>
                        <div>
                            <p class="font-bold text-gray-800">${user.name}</p>
                            <p class="text-sm text-gray-600">
                                <i class="fas fa-at text-xs mr-1"></i>${user.username}
                                <span class="ml-2 px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-semibold">Staff</span>
                            </p>
                        </div>
                    </div>
                    <button onclick="SettingsPage.deleteUser('${user.id}')" 
                        class="px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 hover:text-red-700 transition-all smooth-shadow">
                        <i class="fas fa-trash mr-1"></i>Remove
                    </button>
                </div>
            `;
        }).join('');
    },
    
    showAddUserModal() {
        if (!Auth.isOwner()) return;
        
        const modal = document.getElementById('userModal');
        const form = document.getElementById('userForm');
        
        if (modal && form) {
            form.reset();
            modal.classList.remove('hidden');
            modal.classList.add('flex');
        }
    },
    
    closeUserModal() {
        const modal = document.getElementById('userModal');
        if (modal) {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }
    },
    
    saveUser() {
        if (!Auth.isOwner()) return;
        
        const user = {
            name: document.getElementById('userName').value,
            username: document.getElementById('userUsername').value,
            password: document.getElementById('userPassword').value,
            role: 'staff'
        };
        
        // Check if username exists
        const users = Storage.getUsers();
        if (users.find(u => u.username === user.username)) {
            Utils.showToast('Username already exists', 'error');
            return;
        }
        
        Storage.addUser(user);
        Utils.showToast('Staff added successfully', 'success');
        this.closeUserModal();
        this.loadUsers();
    },
    
    deleteUser(id) {
        if (!Auth.isOwner()) return;
        if (!confirm('Are you sure you want to delete this user?')) return;
        
        const users = Storage.getUsers();
        const filtered = users.filter(u => u.id !== id);
        Storage.setUsers(filtered);
        Utils.showToast('User deleted successfully', 'success');
        this.loadUsers();
    },
    
    exportData() {
        if (!Auth.isOwner()) {
            Utils.showToast('Only owner can export data', 'error');
            return;
        }
        
        const data = Storage.exportData();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `abdul-and-brothers-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        Utils.showToast('Data exported successfully', 'success');
    },
    
    importData() {
        if (!Auth.isOwner()) {
            Utils.showToast('Only owner can import data', 'error');
            return;
        }
        
        const fileInput = document.getElementById('importFile');
        if (!fileInput || !fileInput.files[0]) {
            Utils.showToast('Please select a file', 'error');
            return;
        }
        
        const file = fileInput.files[0];
        const reader = new FileReader();
        
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (confirm('This will replace all current data. Are you sure?')) {
                    Storage.importData(data);
                    Utils.showToast('Data imported successfully', 'success');
                    setTimeout(() => {
                        window.location.reload();
                    }, 1000);
                }
            } catch (error) {
                Utils.showToast('Invalid file format', 'error');
            }
        };
        
        reader.readAsText(file);
    },
    
    changePassword() {
        if (!Auth.isOwner()) return;
        
        const currentPassword = document.getElementById('currentPassword').value;
        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        
        // Validate
        if (newPassword.length < 6) {
            Utils.showToast('Password must be at least 6 characters', 'error');
            return;
        }
        
        if (newPassword !== confirmPassword) {
            Utils.showToast('New passwords do not match', 'error');
            return;
        }
        
        // Verify current password
        const currentUser = Auth.getCurrentUser();
        const users = Storage.getUsers();
        const user = users.find(u => u.id === currentUser.id);
        
        if (!user || user.password !== currentPassword) {
            Utils.showToast('Current password is incorrect', 'error');
            return;
        }
        
        // Update password
        user.password = newPassword;
        Storage.setUsers(users);
        Storage.logActivity('password_changed', 'Owner password changed');
        
        Utils.showToast('Password changed successfully', 'success');
        
        // Clear form
        document.getElementById('passwordChangeForm').reset();
    },
    
    loadActivityLogs() {
        const logs = Storage.getActivityLogs().slice(0, 20); // Last 20 logs
        const container = document.getElementById('activityLogs');
        if (!container) return;
        
        if (logs.length === 0) {
            container.innerHTML = `
                <div class="text-center py-6">
                    <i class="fas fa-history text-3xl text-gray-300 mb-2"></i>
                    <p class="text-gray-500 text-sm">No activity logs</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = logs.map(log => {
            const iconMap = {
                'user_login': 'fa-sign-in-alt',
                'user_logout': 'fa-sign-out-alt',
                'product_added': 'fa-plus-circle',
                'product_updated': 'fa-edit',
                'product_deleted': 'fa-trash',
                'sale_completed': 'fa-check-circle',
                'invoice_created': 'fa-file-invoice',
                'customer_added': 'fa-user-plus',
                'password_changed': 'fa-key',
                'data_imported': 'fa-upload'
            };
            
            const icon = iconMap[log.type] || 'fa-circle';
            const colorMap = {
                'user_login': 'text-green-600',
                'sale_completed': 'text-blue-600',
                'product_added': 'text-purple-600',
                'password_changed': 'text-orange-600'
            };
            const color = colorMap[log.type] || 'text-gray-600';
            
            return `
                <div class="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition border border-gray-100">
                    <div class="w-8 h-8 rounded-lg bg-white flex items-center justify-center flex-shrink-0">
                        <i class="fas ${icon} ${color} text-sm"></i>
                    </div>
                    <div class="flex-1 min-w-0">
                        <p class="text-sm font-semibold text-gray-800 truncate">${log.description}</p>
                        <p class="text-xs text-gray-500 mt-1">
                            <span class="font-medium">${log.user}</span> • ${Utils.formatDate(log.timestamp)}
                        </p>
                    </div>
                </div>
            `;
        }).join('');
    }
};

