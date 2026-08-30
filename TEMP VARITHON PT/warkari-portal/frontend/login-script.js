/* ============================================
   LOGIN AUTHENTICATION LOGIC
   Warkari Safety Portal
   ============================================ */

// Array to hold all users for login verification
// This will be populated when users register
const appUsers = {
    family: [],
    warkari: [],
    vendor: [],
    admin: [],
    volunteer: [],
    police: []
};

const ROLE_STORAGE_KEYS = {
    family: 'familyUsers',
    warkari: 'warkariUsers',
    vendor: 'vendorUsers',
    admin: 'adminUsers',
    volunteer: 'volunteerUsers',
    police: 'policeUsers'
};

function getRoleStorageKey(role) {
    return ROLE_STORAGE_KEYS[role] || `${role}Users`;
}

// Application state
let loginAppState = {
    selectedRole: null,
    loginAttempts: 0,
    maxAttempts: 3,
    userData: null
};

// ============ INITIALIZATION ============

document.addEventListener('DOMContentLoaded', function() {
    loadUsersFromStorage();
    attachEventListeners();
    checkExistingSession();
});

// ============ SESSION MANAGEMENT ============

function checkExistingSession() {
    const sessionRole = sessionStorage.getItem('userRole');
    const sessionUserId = sessionStorage.getItem('userId');
    
    if (sessionRole && sessionUserId) {
        // User already logged in, redirect to appropriate dashboard
        redirectToDashboard(sessionRole);
    }
}

function createSession(role, userId, userName, userPhone = '') {
    sessionStorage.setItem('userRole', role);
    sessionStorage.setItem('userId', userId);
    sessionStorage.setItem('userName', userName || '');
    sessionStorage.setItem('userPhone', userPhone || '');
    sessionStorage.setItem('loginTime', new Date().toISOString());
}

function destroySession() {
    sessionStorage.removeItem('userRole');
    sessionStorage.removeItem('userId');
    sessionStorage.removeItem('userName');
    sessionStorage.removeItem('loginTime');
}

function redirectToDashboard(role) {
    const dashboards = {
        'family': 'family-dashboard.html',
        'warkari': 'warkari-dashboard.html',
        'vendor': 'vendor-dashboard.html',
        'admin': 'admin.html',
        'volunteer': 'volunteer-dashboard.html',
        'police': 'police-dashboard.html'
    };
    
    window.location.href = dashboards[role] || 'index.html';
}

// ============ ROLE SELECTION ============

function selectRole(role) {
    loginAppState.selectedRole = role;
    loginAppState.loginAttempts = 0;
    sessionStorage.setItem('selectedRegistrationRole', role);
    
    // Update UI to show selected role
    document.querySelectorAll('.role-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-role="${role}"]`).classList.add('active');
    
    // Show login form
    const roleSelectionContainer = document.getElementById('roleSelectionContainer');
    const loginFormContainer = document.getElementById('loginFormContainer');
    
    roleSelectionContainer.style.display = 'none';
    loginFormContainer.style.display = 'block';
    
    // Update role info
    const roleInfo = document.getElementById('roleInfo');
    updateRoleInfo(role, roleInfo);
    
    // Clear form fields
    document.getElementById('loginId').value = '';
    document.getElementById('loginPin').value = '';
    document.getElementById('loginId').focus();
}

function goBackToRoles() {
    // Hide login form
    const roleSelectionContainer = document.getElementById('roleSelectionContainer');
    const loginFormContainer = document.getElementById('loginFormContainer');
    
    roleSelectionContainer.style.display = 'block';
    loginFormContainer.style.display = 'none';
    
    // Deselect roles
    document.querySelectorAll('.role-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    loginAppState.selectedRole = null;
    loginAppState.loginAttempts = 0;
    
    // Clear error messages
    const errorContainer = document.getElementById('loginError');
    if (errorContainer) {
        errorContainer.innerHTML = '';
    }
}

function updateRoleInfo(role, container) {
    const roleInfoMap = {
        'family': {
            title: 'Family Member Access',
            description: 'Manage and monitor your registered Warkaris, view transaction alerts, and set spending limits.'
        },
        'warkari': {
            title: 'Warkari/Pilgrim Access',
            description: 'Access your documents, make payments at vendors, and view your transaction history.'
        },
        'vendor': {
            title: 'Vendor Access',
            description: 'Scan QR codes to request payments and verify pilgrim information during transactions.'
        },
        'admin': {
            title: 'Administrator Access',
            description: 'Full system control - manage users, view all transactions, and configure system settings.'
        },
        'volunteer': {
            title: 'Volunteer Access',
            description: 'Process lost QR codes, manage face verification, and coordinate field operations.'
        },
        'police': {
            title: 'Police/Emergency Access',
            description: 'Emergency access to view alerts, locate pilgrims, and contact family members when needed.'
        }
    };
    
    const info = roleInfoMap[role];
    if (info && container) {
        container.innerHTML = `
            <h3>${info.title}</h3>
            <p>${info.description}</p>
        `;
    }
}

// ============ LOGIN FORM SUBMISSION ============

function attachEventListeners() {
    // Login form submission
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            submitLogin();
        });
    }
    
    // Forgot PIN modal
    const forgotPinLink = document.getElementById('forgotPinLink');
    if (forgotPinLink) {
        forgotPinLink.addEventListener('click', function(e) {
            e.preventDefault();
            showForgotPinModal();
        });
    }
    
    // Back button
    const backBtn = document.getElementById('backBtn');
    if (backBtn) {
        backBtn.addEventListener('click', goBackToRoles);
    }
}

function submitLogin() {
    const loginId = document.getElementById('loginId').value.trim();
    const loginPin = document.getElementById('loginPin').value.trim();
    const errorContainer = document.getElementById('loginError');
    
    // Clear previous error
    if (errorContainer) {
        errorContainer.innerHTML = '';
    }
    
    // Validate inputs
    if (!loginId || !loginPin) {
        showError(errorContainer, 'Please enter both ID and PIN');
        return;
    }
    
    if (loginPin.length < 4 || loginPin.length > 6) {
        showError(errorContainer, 'PIN must be between 4-6 digits');
        return;
    }
    
    if (!/^\d+$/.test(loginPin)) {
        showError(errorContainer, 'PIN must contain only numbers');
        return;
    }
    
    // Verify credentials
    const user = findUserByIdAndPin(loginAppState.selectedRole, loginId, loginPin);
    
    if (user) {
        // Successful login
        const effectiveId = user.id || user.registrationId || user.phone || user.familyPhone || user.email;
        const effectiveName = user.name || user.fullName || user.warkariName || user.familyName || user.shopName || user.email || 'User';
        createSession(loginAppState.selectedRole, effectiveId, effectiveName);
        
        // Show success message
        showSuccessMessage(errorContainer, 'Login successful! Redirecting...');
        
        // Redirect after short delay
        setTimeout(() => {
            redirectToDashboard(loginAppState.selectedRole);
        }, 1000);
    } else {
        // Failed login
        loginAppState.loginAttempts++;
        
        if (loginAppState.loginAttempts >= loginAppState.maxAttempts) {
            showError(errorContainer, `Maximum login attempts (${loginAppState.maxAttempts}) exceeded. Please try again later or reset your PIN.`);
            // Disable form temporarily
            disableLoginForm();
            
            // Enable reset after 5 minutes
            setTimeout(() => {
                enableLoginForm();
                loginAppState.loginAttempts = 0;
            }, 5 * 60 * 1000);
        } else {
            const remainingAttempts = loginAppState.maxAttempts - loginAppState.loginAttempts;
            showError(errorContainer, `Invalid ID or PIN. ${remainingAttempts} attempt${remainingAttempts !== 1 ? 's' : ''} remaining.`);
        }
    }
}

function findUserByIdAndPin(role, userId, pin) {
    const cleanId = String(userId || '').trim().toLowerCase();
    const cleanPin = String(pin || '').trim();

    // 1. Gather users from app state and localStorage
    let users = [...(appUsers[role] || [])];
    const storageKey = getRoleStorageKey(role);
    const stored = JSON.parse(localStorage.getItem(storageKey) || localStorage.getItem(`users_${role}`) || '[]');
    if (Array.isArray(stored)) {
        users = [...users, ...stored];
    }

    // 2. If role is 'family', also search warkariUsers for linked family contact details
    if (role === 'family') {
        const warkariUsers = JSON.parse(localStorage.getItem('warkariUsers') || localStorage.getItem('users_warkari') || '[]');
        warkariUsers.forEach(w => {
            if (w.familyPhone || w.familyEmail) {
                users.push({
                    id: w.familyId || `FAM-${w.registrationId || w.id}`,
                    name: w.familyName || w.familyMember || 'Family Member',
                    fullName: w.familyName || w.familyMember || 'Family Member',
                    email: w.familyEmail || '',
                    phone: w.familyPhone || '',
                    mobile: w.familyPhone || '',
                    pin: w.pin || w.transactionPin || '0000',
                    transactionPin: w.transactionPin || w.pin || '0000',
                    role: 'family'
                });
            }
        });
    }

    // 3. If role is 'warkari', load from warkariUsers directly
    if (role === 'warkari') {
        const warkariUsers = JSON.parse(localStorage.getItem('warkariUsers') || localStorage.getItem('users_warkari') || '[]');
        if (Array.isArray(warkariUsers)) {
            users = [...users, ...warkariUsers];
        }
    }

    return users.find(user => {
        const matchingFields = [
            user.id,
            user.email,
            user.phone,
            user.mobile,
            user.mobileNumber,
            user.warkariPhone,
            user.familyPhone,
            user.registrationId,
            user.userId,
            user.badgeNumber,
            user.volunteerId,
            user.policeId
        ];
        
        const idMatch = matchingFields.some(field => {
            if (!field) return false;
            return String(field).trim().toLowerCase() === cleanId;
        });

        const pinMatch = String(user.pin || '').trim() === cleanPin ||
                         String(user.transactionPin || '').trim() === cleanPin ||
                         String(user.securityPin || '').trim() === cleanPin;

        return idMatch && pinMatch;
    });
}

// ============ FORGOT PIN FUNCTIONALITY ============

function showForgotPinModal() {
    const modal = document.getElementById('forgotPinModal');
    if (modal) {
        modal.style.display = 'flex';
    }
}

function closeForgotPinModal() {
    const modal = document.getElementById('forgotPinModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function submitPinReset() {
    const resetEmail = document.getElementById('resetEmail').value.trim();
    const resetPhone = document.getElementById('resetPhone').value.trim();
    const errorContainer = document.getElementById('resetError');
    
    if (errorContainer) {
        errorContainer.innerHTML = '';
    }
    
    if (!resetEmail && !resetPhone) {
        showError(errorContainer, 'Please enter email or phone number');
        return;
    }
    
    // Find user by email or phone
    const user = appUsers[loginAppState.selectedRole].find(u => 
        u.email === resetEmail || u.phone === resetPhone
    );
    
    if (!user) {
        showError(errorContainer, 'No account found with this email or phone number');
        return;
    }
    
    // In production, you would send an SMS or email with reset link
    // For now, show a mock reset dialog
    showPinResetDialog(user);
}

function showPinResetDialog(user) {
    const resetModal = document.getElementById('forgotPinModal');
    const content = resetModal.querySelector('.modal-body');
    
    // Simulate reset code sent
    const resetCode = generateRandomCode();
    
    content.innerHTML = `
        <p>A verification code has been sent to ${maskEmail(user.email)}</p>
        <div class="form-group">
            <label>Verification Code</label>
            <input type="text" id="resetCode" placeholder="Enter 6-digit code" maxlength="6">
        </div>
        <div class="form-group">
            <label>New PIN (4-6 digits)</label>
            <input type="password" id="newPin" placeholder="Enter new PIN" maxlength="6">
        </div>
        <div class="form-group">
            <label>Confirm PIN</label>
            <input type="password" id="confirmPin" placeholder="Confirm new PIN" maxlength="6">
        </div>
    `;
    
    const footer = resetModal.querySelector('.modal-footer');
    footer.innerHTML = `
        <button class="btn-secondary" onclick="closeForgotPinModal()">Cancel</button>
        <button class="btn-primary" onclick="completeResetPin('${user.id}', '${resetCode}')">Reset PIN</button>
    `;
}

function completeResetPin(userId, expectedCode) {
    const resetCode = document.getElementById('resetCode').value.trim();
    const newPin = document.getElementById('newPin').value.trim();
    const confirmPin = document.getElementById('confirmPin').value.trim();
    
    // Validate inputs
    if (!resetCode || !newPin || !confirmPin) {
        alert('Please fill all fields');
        return;
    }
    
    if (newPin !== confirmPin) {
        alert('PINs do not match');
        return;
    }
    
    if (newPin.length < 4 || newPin.length > 6) {
        alert('PIN must be between 4-6 digits');
        return;
    }
    
    if (!/^\d+$/.test(newPin)) {
        alert('PIN must contain only numbers');
        return;
    }
    
    // Verify reset code (in production, match with sent code)
    if (resetCode.length !== 6 || !/^\d+$/.test(resetCode)) {
        alert('Invalid verification code');
        return;
    }
    
    // Update user PIN in storage
    const userIndex = appUsers[loginAppState.selectedRole].findIndex(u => u.id === userId);
    if (userIndex !== -1) {
        appUsers[loginAppState.selectedRole][userIndex].pin = newPin;
        saveUsersToStorage(loginAppState.selectedRole);
        
        alert('PIN reset successful! Please login with your new PIN.');
        closeForgotPinModal();
        
        // Clear form
        document.getElementById('loginId').value = '';
        document.getElementById('loginPin').value = '';
    }
}

// ============ USER MANAGEMENT ============

function loadUsersFromStorage() {
    Object.keys(appUsers).forEach(role => {
        const storageKey = getRoleStorageKey(role);
        const legacyKey = `users_${role}`;
        const storedValue = localStorage.getItem(legacyKey) || localStorage.getItem(storageKey);

        if (storedValue) {
            try {
                appUsers[role] = JSON.parse(storedValue);
                if (Array.isArray(appUsers[role])) {
                    localStorage.setItem(legacyKey, JSON.stringify(appUsers[role]));
                    localStorage.setItem(storageKey, JSON.stringify(appUsers[role]));
                }
            } catch (e) {
                console.error(`Error loading users for role: ${role}`, e);
                appUsers[role] = [];
            }
        } else {
            appUsers[role] = [];
        }
    });
}

function saveUsersToStorage(role) {
    const storageKey = getRoleStorageKey(role);
    localStorage.setItem(`users_${role}`, JSON.stringify(appUsers[role]));
    localStorage.setItem(storageKey, JSON.stringify(appUsers[role]));
}

// ============ UNIFIED USER LOOKUP ACROSS ROLES ============

function getUserByIdAcrossRoles(searchId, searchRole = null) {
    /**
     * Search for a user across roles based on permissions
     * Vendor can search warkari users
     * Family can search warkari users
     * Volunteer/Police can search all users
     */
    const searchRoles = [];
    
    if (searchRole === 'vendor') {
        searchRoles.push('warkari'); // Vendor can access warkari data
    } else if (searchRole === 'family') {
        searchRoles.push('warkari'); // Family can access linked warkari data
    } else if (searchRole === 'volunteer' || searchRole === 'police') {
        searchRoles.push('warkari', 'family', 'vendor'); // Volunteers/Police can access multiple roles
    } else if (searchRole === 'warkari') {
        searchRoles.push('warkari'); // Warkari accesses own data
    } else if (searchRole === 'admin') {
        // Admin can search all roles
        searchRoles.push('warkari', 'family', 'vendor', 'volunteer', 'police');
    }
    
    // Search in applicable roles
    for (const role of searchRoles) {
        const users = appUsers[role] || [];
        const user = users.find(u => {
            const matchingFields = [
                u.id,
                u.registrationId,
                u.qrCode,
                u.email,
                u.phone,
                u.mobile,
                u.userId
            ];
            return matchingFields.some(field => String(field || '').trim() === String(searchId || '').trim());
        });
        
        if (user) {
            return { ...user, sourceRole: role };
        }
    }
    
    return null;
}

function linkFamilyToWarkari(familyId, warkariId, familyPhone = null) {
    /**
     * Create bidirectional link between family and warkari
     */
    const warkariUsers = appUsers['warkari'] || [];
    const familyUsers = appUsers['family'] || [];
    
    // Find warkari and family records
    const warkari = warkariUsers.find(u => u.id === warkariId || u.registrationId === warkariId);
    const family = familyUsers.find(u => u.id === familyId || u.registrationId === familyId);
    
    if (warkari && family) {
        // Link family to warkari
        if (!family.linkedWarkaris) family.linkedWarkaris = [];
        if (!family.linkedWarkaris.includes(warkariId)) {
            family.linkedWarkaris.push(warkariId);
        }
        
        // Link warkari to family
        if (!warkari.familyId) warkari.familyId = familyId;
        if (!warkari.familyPhone && familyPhone) warkari.familyPhone = familyPhone;
        
        // Save updates
        saveUsersToStorage('family');
        saveUsersToStorage('warkari');
        
        return true;
    }
    return false;
}

// Add a new user (called during registration)
function registerUser(role, userData) {
    const normalizedRole = role || 'warkari';
    
    // Generate unique identifiers
    const userId = generateUserId();
    const registrationId = userData.registrationId || `${normalizedRole.substring(0, 3).toUpperCase()}-${Date.now()}`;
    const qrCode = `${registrationId}|${userId}|${normalizedRole}`;
    
    const user = {
        id: userData.id || userId,
        name: userData.name || userData.fullName || '',
        email: userData.email || '',
        phone: userData.phone || userData.mobileNumber || '',
        mobile: userData.mobile || userData.mobileNumber || '',
        pin: userData.pin || '0000',
        transactionPin: userData.transactionPin || userData.pin || '0000',
        registrationId: registrationId,
        qrCode: qrCode, // Unique QR code for this user
        registrationDate: new Date().toISOString(),
        role: normalizedRole,
        ...userData
    };
    
    // Role-specific data initialization
    if (normalizedRole === 'warkari') {
        user.totalAmount = userData.totalAmount || 0;
        user.amountSpent = userData.amountSpent || 0;
        user.transactions = userData.transactions || [];
        user.warkariName = userData.warkariName || userData.name;
    } else if (normalizedRole === 'family') {
        user.linkedWarkaris = userData.linkedWarkaris || [];
        user.familyHead = userData.familyHead || user.name;
    } else if (normalizedRole === 'vendor') {
        user.shopName = userData.shopName || '';
        user.vendorType = userData.vendorType || 'general';
        user.totalSales = userData.totalSales || 0;
        user.transactions = userData.transactions || [];
    } else if (normalizedRole === 'volunteer') {
        user.volunteerId = userData.volunteerId || userId;
        user.area = userData.area || '';
        user.assignedWarkaris = userData.assignedWarkaris || [];
    } else if (normalizedRole === 'police') {
        user.policeId = userData.policeId || userId;
        user.precinct = userData.precinct || '';
        user.assignedAreas = userData.assignedAreas || [];
    } else if (normalizedRole === 'admin') {
        user.adminLevel = userData.adminLevel || 'moderator';
        user.permissions = userData.permissions || [];
    }
    
    if (!appUsers[normalizedRole]) {
        appUsers[normalizedRole] = [];
    }
    
    appUsers[normalizedRole].push(user);
    saveUsersToStorage(normalizedRole);
    
    // If warkari registering and family phone provided, create link
    if (normalizedRole === 'warkari' && userData.familyPhone) {
        const familyUsers = appUsers['family'] || [];
        const linkedFamily = familyUsers.find(f => f.phone === userData.familyPhone || f.mobile === userData.familyPhone);
        if (linkedFamily) {
            linkFamilyToWarkari(linkedFamily.id, user.id, userData.familyPhone);
        }
    }
    
    return user;
}

// ============ UI ERROR/SUCCESS HANDLING ============

function showError(container, message) {
    if (!container) return;
    
    container.innerHTML = `
        <div class="error-message">
            <span>${message}</span>
        </div>
    `;
}

function showSuccessMessage(container, message) {
    if (!container) return;
    
    container.innerHTML = `
        <div style="background: #d4edda; border: 1px solid #28a745; color: #155724; padding: 12px 15px; border-radius: 6px; font-size: 13px; display: flex; align-items: center; gap: 10px;">
            <span>✓</span>
            <span>${message}</span>
        </div>
    `;
}

function disableLoginForm() {
    const form = document.getElementById('loginForm');
    if (form) {
        const inputs = form.querySelectorAll('input, button');
        inputs.forEach(input => input.disabled = true);
    }
}

function enableLoginForm() {
    const form = document.getElementById('loginForm');
    if (form) {
        const inputs = form.querySelectorAll('input, button');
        inputs.forEach(input => input.disabled = false);
    }
}

// ============ UTILITY FUNCTIONS ============

function generateUserId() {
    return 'USR_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function generateRandomCode() {
    return Math.random().toString().substr(2, 6);
}

function maskEmail(email) {
    if (!email) return '';
    const [name, domain] = email.split('@');
    const masked = name.charAt(0) + '*'.repeat(name.length - 2) + name.charAt(name.length - 1);
    return `${masked}@${domain}`;
}

// ============ LOGOUT FUNCTIONALITY ============

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        destroySession();
        window.location.href = 'login.html';
    }
}

// Export for other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        registerUser,
        createSession,
        destroySession,
        logout,
        selectRole,
        submitLogin,
        appUsers
    };
}
