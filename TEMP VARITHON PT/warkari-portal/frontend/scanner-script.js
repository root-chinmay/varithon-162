// ============================================
// WARKARI QR SCANNER SCRIPT
// ============================================

const scannerState = {
    scanning: false,
    videoStream: null,
    currentUser: null,
    currentUserRole: sessionStorage.getItem('userRole') || 'vendor',
    pinAttempts: 0,
    maxAttempts: 3,
    pinVerified: false,
    registeredUsers: JSON.parse(localStorage.getItem('warkariUsers')) || []
};

// ============ INITIALIZATION ============

document.addEventListener('DOMContentLoaded', function() {
    // Load all user data across roles for cross-role access
    loadCrossRoleUserData();
    setupCamera();
    setupEventListeners();
});

function loadCrossRoleUserData() {
    /**
     * Pre-load user data from all accessible roles
     * This enables vendors to lookup warkaris, families to lookup linked warkaris, etc.
     */
    const warkariUsers = JSON.parse(localStorage.getItem('warkariUsers') || '[]');
    const vendorUsers = JSON.parse(localStorage.getItem('vendorUsers') || '[]');
    const familyUsers = JSON.parse(localStorage.getItem('familyUsers') || '[]');
    const volunteerUsers = JSON.parse(localStorage.getItem('volunteerUsers') || '[]');
    const policeUsers = JSON.parse(localStorage.getItem('policeUsers') || '[]');
    
    // Store in global state for quick access\n    scannerState.allUsersByRole = {\n        warkari: warkariUsers,\n        vendor: vendorUsers,\n        family: familyUsers,\n        volunteer: volunteerUsers,\n        police: policeUsers\n    };\n    \n    // For backward compatibility, also populate registeredUsers\n    scannerState.registeredUsers = warkariUsers;\n}

function setupEventListeners() {
    document.getElementById('pinInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') verifyPin();
    });

    document.getElementById('transactionAmount').addEventListener('change', validateAmount);
}

// ============ CAMERA & SCANNER ============

async function startScanner() {
    let cameraError = null;
    
    // Try environment camera first
    const constraints = [
        {
            video: { 
                facingMode: 'environment',
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }
        },
        // Fallback: Try without facingMode preference
        {
            video: {
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }
        },
        // Last resort: Any camera
        {
            video: true
        }
    ];
    
    for (const constraint of constraints) {
        try {
            scannerState.videoStream = await navigator.mediaDevices.getUserMedia(constraint);
            const video = document.getElementById('video');
            video.srcObject = scannerState.videoStream;
            
            scannerState.scanning = true;
            scanQRCode();
            const btn = document.querySelector('[onclick="startScanner()"]');
            if (btn) {
                btn.disabled = true;
                btn.textContent = '🎥 Scanning...';
            }
            return; // Success
        } catch (error) {
            cameraError = error;
            console.log('Camera access attempt failed:', error.name, error.message);
        }
    }
    
    // All camera attempts failed - show fallback UI
    handleCameraError(cameraError);
}

function handleCameraError(error) {
    let errorMessage = '📷 Camera not available - Please enter QR ID manually';
    let helpText = '';
    
    if (error?.name === 'NotAllowedError') {
        errorMessage = '❌ Camera access denied - Please allow camera permission';
        helpText = 'Go to browser settings and enable camera access for this site';
    } else if (error?.name === 'NotFoundError') {
        errorMessage = '❌ No camera found on this device';
        helpText = 'Please use manual QR entry below';
    } else if (error?.name === 'NotReadableError') {
        errorMessage = '❌ Camera is in use by another application';
        helpText = 'Close other camera apps and try again';
    } else if (error?.name === 'SecurityError') {
        errorMessage = '⚠️ Camera requires secure connection (HTTPS)';
        helpText = 'This app must be served over HTTPS to access camera';
    }
    
    // Update UI to encourage manual entry
    document.getElementById('scannerSection').style.display = 'block';
    const btn = document.querySelector('[onclick="startScanner()"]');
    if (btn) {
        btn.disabled = true;
        btn.textContent = errorMessage;
        btn.style.background = '#f8d7da';
        btn.style.color = '#721c24';
        btn.title = helpText;
    }
    
    // Show message and focus manual entry
    const manualInput = document.getElementById('manualQRCode');
    if (manualInput) {
        manualInput.focus();
        const warningDiv = document.createElement('div');
        warningDiv.style.cssText = 'background:#fff3cd;border:1px solid #ffc107;color:#856404;padding:10px;margin:10px 0;border-radius:4px;font-size:13px;';
        warningDiv.innerHTML = `<strong>📝 Manual Entry:</strong> ${helpText || 'Enter the warkari QR ID above'}`;
        manualInput.parentElement.insertBefore(warningDiv, manualInput.nextSibling);
    }
    
    console.error('Camera Error:', error);
}
}

function stopScanner() {
    scannerState.scanning = false;
    if (scannerState.videoStream) {
        scannerState.videoStream.getTracks().forEach(track => track.stop());
    }
    document.querySelector('[onclick="startScanner()"]').disabled = false;
    document.querySelector('[onclick="startScanner()"]').textContent = '📷 Start Camera';
}

function scanQRCode() {
    if (!scannerState.scanning) return;

    const video = document.getElementById('video');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imageData.data, imageData.width, imageData.height);

    if (code) {
        // QR code found
        const qrValue = code.data;
        processQRCode(qrValue);
    } else {
        // Continue scanning
        setTimeout(scanQRCode, 100);
    }
}

function processQRCode(qrData) {
    // Extract registration ID from QR
    const registrationId = qrData.split('|')[0];
    stopScanner();
    handleManualEntry(registrationId);
}

// ============ USER LOOKUP ============

function findUserAcrossRoles(searchId) {
    /**
     * Search for user across roles based on current user's role
     * Vendor can access warkari data
     * Family can access linked warkari data
     * Admin can access all
     * Warkari can access own data
     */
    const userRole = scannerState.currentUserRole;
    const allUsersByRole = scannerState.allUsersByRole || {};
    
    let searchableRoles = [];
    
    // Determine which roles current user can access
    if (userRole === 'vendor') {
        searchableRoles = ['warkari']; // Vendor scans warkari QRs
    } else if (userRole === 'family') {
        searchableRoles = ['warkari']; // Family views linked warkaris
    } else if (userRole === 'volunteer' || userRole === 'police') {
        searchableRoles = ['warkari', 'family', 'vendor'];
    } else if (userRole === 'warkari') {
        searchableRoles = ['warkari']; // Warkari views own data
    } else if (userRole === 'admin') {
        searchableRoles = ['warkari', 'family', 'vendor', 'volunteer', 'police'];
    }
    
    // Search in applicable roles
    for (const role of searchableRoles) {
        const users = allUsersByRole[role] || [];
        const user = users.find(u => {
            const searchFields = [
                u.id,
                u.registrationId,
                u.qrCode,
                u.email,
                u.phone,
                u.mobile,
                u.userId
            ];
            return searchFields.some(field => String(field || '').trim() === String(searchId || '').trim());
        });
        
        if (user) {
            return { ...user, sourceRole: role };
        }
    }
    
    return null;
}

function handleManualEntry(regId = null) {
    const registrationId = regId || document.getElementById('manualQRCode').value;

    if (!registrationId) {
        alert('Please enter a Registration ID or Scan QR Code');
        return;
    }

    // Find user across roles based on current user's permissions
    const user = findUserAcrossRoles(registrationId);

    if (!user) {
        alert('Registration ID not found. Please check and try again.');
        return;
    }

    // Check if band/account is disabled (lost/security issue)
    if (user.bandDisabled) {
        showAlert('❌ This QR code has been disabled for security reasons. Please contact the volunteer team.', true);
        return;
    }

    // Store current user
    scannerState.currentUser = user;
    scannerState.pinAttempts = 0;
    scannerState.pinVerified = false;

    // Show transaction panel
    displayUserInfo(user);
    document.getElementById('scannerSection').style.display = 'none';
    document.getElementById('transactionPanel').style.display = 'block';
    document.getElementById('pinVerification').style.display = 'block';
    document.getElementById('actionButtons').style.display = 'none';
    document.getElementById('documentsView').style.display = 'none';
    document.getElementById('paymentForm').style.display = 'none';
    document.getElementById('successView').style.display = 'none';

    // Clear PIN input
    document.getElementById('pinInput').value = '';
    document.getElementById('pinAttempts').textContent = '';

    // Load security alerts if any
    loadSecurityAlerts(user);
}

function displayUserInfo(user) {
    document.getElementById('warkariNameDisplay').textContent = user.warkariName || 'N/A';
    document.getElementById('registrationIdDisplay').textContent = user.registrationId;
    
    // Calculate remaining balance
    const transactions = user.transactions || [];
    const totalSpent = transactions.reduce((sum, t) => sum + t.amount, 0);
    const balance = (user.totalAmount || 0) - totalSpent;
    
    document.getElementById('balanceDisplay').textContent = '₹' + balance;
    document.getElementById('statusDisplay').innerHTML = '<span class="status-badge status-active">Active</span>';
}

// ============ PIN VERIFICATION ============

function verifyPin() {
    const pin = document.getElementById('pinInput').value;
    const user = scannerState.currentUser;

    if (!pin) {
        alert('Please enter PIN');
        return;
    }

    // Verify PIN
    if (pin === user.transactionPin) {
        scannerState.pinVerified = true;
        document.getElementById('pinVerification').style.display = 'none';
        document.getElementById('actionButtons').style.display = 'block';
        
        // Log successful verification
        logActivity(user.registrationId, 'PIN_VERIFIED', { timestamp: new Date() });
    } else {
        // Failed attempt
        scannerState.pinAttempts++;
        const remaining = scannerState.maxAttempts - scannerState.pinAttempts;

        if (remaining <= 0) {
            // Disable the QR code
            const userIndex = scannerState.registeredUsers.findIndex(u => u.registrationId === user.registrationId);
            if (userIndex !== -1) {
                scannerState.registeredUsers[userIndex].bandDisabled = true;
                scannerState.registeredUsers[userIndex].disableReason = 'Failed PIN attempts';
                localStorage.setItem('warkariUsers', JSON.stringify(scannerState.registeredUsers));
            }

            // Send alert to family
            sendSecurityAlert(user, 'SUSPICIOUS_ACTIVITY', '3 failed PIN verification attempts');

            showAlert('⚠️ QR code disabled due to repeated failed attempts. Family has been notified. Please contact volunteers.', true);
            document.getElementById('pinInput').value = '';
            return;
        }

        document.getElementById('pinInput').value = '';
        document.getElementById('pinAttempts').textContent = `❌ Incorrect PIN. ${remaining} attempt(s) remaining.`;
        document.getElementById('pinAttempts').style.color = remaining === 1 ? '#e74c3c' : '#ff9800';
        
        // Log failed attempt
        logActivity(user.registrationId, 'PIN_FAILED', { attempt: scannerState.pinAttempts });
    }
}

// ============ DOCUMENTS VIEW ============

function viewDocuments() {
    const user = scannerState.currentUser;
    document.getElementById('actionButtons').style.display = 'none';
    document.getElementById('documentsView').style.display = 'block';

    let documentsHTML = '';
    if (user.uploadedFiles) {
        if (user.uploadedFiles.idProof) {
            documentsHTML += `
                <div class="alert-item">
                    <strong>📋 ID Proof:</strong> ${user.uploadedFiles.idProof}
                    <button class="btn btn-secondary" style="float: right; padding: 4px 12px; font-size: 12px; margin-top: -5px;" onclick="alert('Document access - Implement actual file serving in production')">View</button>
                </div>
            `;
        }
        if (user.uploadedFiles.medicalDetails) {
            documentsHTML += `
                <div class="alert-item">
                    <strong>🏥 Medical Details:</strong> ${user.uploadedFiles.medicalDetails}
                    <button class="btn btn-secondary" style="float: right; padding: 4px 12px; font-size: 12px; margin-top: -5px;" onclick="alert('Document access - Implement actual file serving in production')">View</button>
                </div>
            `;
        }
        if (user.uploadedFiles.additionalDoc) {
            documentsHTML += `
                <div class="alert-item">
                    <strong>📄 Additional:</strong> ${user.uploadedFiles.additionalDoc}
                    <button class="btn btn-secondary" style="float: right; padding: 4px 12px; font-size: 12px; margin-top: -5px;" onclick="alert('Document access - Implement actual file serving in production')">View</button>
                </div>
            `;
        }
    }

    document.getElementById('documentsList').innerHTML = documentsHTML || '<p style="color: #999;">No documents found</p>';
    document.getElementById('medicalInfo').textContent = user.medicalConditions || 'No medical information provided';

    logActivity(user.registrationId, 'DOCUMENTS_VIEWED', { timestamp: new Date() });
}

// ============ PAYMENT PROCESSING ============

function initiatPayment() {
    const user = scannerState.currentUser;
    document.getElementById('actionButtons').style.display = 'none';
    document.getElementById('paymentForm').style.display = 'block';

    // Calculate balance
    const transactions = user.transactions || [];
    const totalSpent = transactions.reduce((sum, t) => sum + t.amount, 0);
    const balance = (user.totalAmount || 0) - totalSpent;

    document.getElementById('dailyLimitDisplay').textContent = '₹' + (user.dailyLimit || 0);
    document.getElementById('confirmAmount').value = '';
    document.getElementById('transactionAmount').value = '';
    document.getElementById('amountWarning').style.display = 'none';

    logActivity(user.registrationId, 'PAYMENT_INITIATED', { timestamp: new Date() });
}

function validateAmount() {
    const amount = parseFloat(document.getElementById('transactionAmount').value);
    const user = scannerState.currentUser;

    // Calculate current balance and daily spent
    const transactions = user.transactions || [];
    const totalBalance = (user.totalAmount || 0) - transactions.reduce((sum, t) => sum + t.amount, 0);
    const todaySpent = calculateTodaySpent(user);

    const amountWarning = document.getElementById('amountWarning');

    if (amount > totalBalance) {
        amountWarning.textContent = '⚠️ Amount exceeds available balance';
        amountWarning.style.display = 'block';
        return false;
    }

    if (todaySpent + amount > user.dailyLimit) {
        amountWarning.textContent = `⚠️ Daily limit reached. You can spend ₹${user.dailyLimit - todaySpent} more today`;
        amountWarning.style.display = 'block';
        return false;
    }

    amountWarning.style.display = 'none';
    return true;
}

function calculateTodaySpent(user) {
    const today = new Date().toDateString();
    const transactions = user.transactions || [];
    return transactions
        .filter(t => new Date(t.timestamp).toDateString() === today)
        .reduce((sum, t) => sum + t.amount, 0);
}

function completePayment() {
    const amount = parseFloat(document.getElementById('transactionAmount').value || 0);
    const user = scannerState.currentUser;

    if (!amount || amount <= 0) {
        alert('Please enter a valid amount');
        return;
    }

    if (!validateAmount()) {
        alert('Transaction amount exceeds limits');
        return;
    }

    scannerState.pendingPayment = {
        amount,
        vendor: document.getElementById('vendorName').value || 'Unknown',
        description: document.getElementById('description').value,
        user
    };

    showPaymentConfirmationModal(amount, scannerState.pendingPayment.vendor);
}

function showPaymentConfirmationModal(amount, vendor) {
    document.getElementById('confirmPaymentAmount').textContent = amount.toFixed(2);
    document.getElementById('confirmPaymentVendor').textContent = vendor || 'Unknown Vendor';
    document.getElementById('paymentConfirmPin').value = '';
    document.getElementById('paymentConfirmError').style.display = 'none';
    document.getElementById('paymentConfirmationModal').style.display = 'flex';
    document.body.classList.add('modal-open'); // Lock body scroll
    document.getElementById('paymentConfirmPin').focus();
}

function closePaymentModal() {
    document.getElementById('paymentConfirmationModal').style.display = 'none';
    document.getElementById('paymentConfirmPin').value = '';
    document.getElementById('paymentConfirmError').style.display = 'none';
    document.body.classList.remove('modal-open'); // Unlock body scroll
    scannerState.pendingPayment = null;
}

function confirmPaymentWithPin() {
    const pin = document.getElementById('paymentConfirmPin').value.trim();
    const errorContainer = document.getElementById('paymentConfirmError');
    const payment = scannerState.pendingPayment;
    const user = payment && payment.user;

    if (!payment || !user) {
        errorContainer.textContent = 'No payment to confirm.';
        errorContainer.style.display = 'block';
        return;
    }

    if (!pin) {
        errorContainer.textContent = 'Please enter your PIN';
        errorContainer.style.display = 'block';
        return;
    }

    if (pin.length < 4 || pin.length > 6 || !/^\d+$/.test(pin)) {
        errorContainer.textContent = 'PIN must be 4-6 digits';
        errorContainer.style.display = 'block';
        return;
    }

    const expectedPin = user.transactionPin || user.pin;
    if (String(pin) !== String(expectedPin)) {
        errorContainer.textContent = 'Incorrect PIN. Please try again.';
        errorContainer.style.display = 'block';
        return;
    }

    processPaymentTransaction(payment);
}

function processPaymentTransaction(payment) {
    const amount = payment.amount;
    const user = payment.user;
    const transaction = {
        id: 'TXN-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
        amount,
        vendor: payment.vendor,
        description: payment.description,
        timestamp: new Date().toISOString(),
        status: 'completed'
    };

    const userIndex = scannerState.registeredUsers.findIndex(u => u.registrationId === user.registrationId);
    if (userIndex !== -1) {
        if (!scannerState.registeredUsers[userIndex].transactions) {
            scannerState.registeredUsers[userIndex].transactions = [];
        }
        scannerState.registeredUsers[userIndex].transactions.push(transaction);
        localStorage.setItem('warkariUsers', JSON.stringify(scannerState.registeredUsers));
    }

    const transactions = user.transactions || [];
    const newBalance = (Number(user.totalAmount) || 0) - (transactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0) + amount);

    closePaymentModal();
    showPaymentSuccessModal(amount, transaction.id);
    sendTransactionAlert(user, amount, transaction.id);
    logActivity(user.registrationId, 'PAYMENT_COMPLETED', transaction);

    document.getElementById('paymentForm').style.display = 'none';
    document.getElementById('successView').style.display = 'block';
    document.getElementById('successAmount').textContent = amount;
    document.getElementById('remainingBalance').textContent = newBalance;
}

function loadSecurityAlerts(user) {
    const alertsSection = document.getElementById('alertsSection');
    const alertsList = document.getElementById('alertsList');

    if (user.securityAlerts && user.securityAlerts.length > 0) {
        alertsSection.style.display = 'block';
        alertsList.innerHTML = '';

        user.securityAlerts.forEach(alert => {
            alertsList.innerHTML += `
                <div class="alert-item alert-danger">
                    <strong>⚠️ ${alert.type}:</strong> ${alert.message}
                    <br><small>${new Date(alert.timestamp).toLocaleString()}</small>
                </div>
            `;
        });
    } else {
        alertsSection.style.display = 'none';
        alertsList.innerHTML = '';
    }
}

function sendSecurityAlert(user, alertType, message) {
    if (!user) return;

    const existing = user.securityAlerts || [];
    const newAlert = {
        type: alertType,
        message,
        timestamp: new Date().toISOString()
    };

    user.securityAlerts = [...existing, newAlert];

    const idx = scannerState.registeredUsers.findIndex(u => u.registrationId === user.registrationId);
    if (idx !== -1) {
        scannerState.registeredUsers[idx].securityAlerts = user.securityAlerts;
        localStorage.setItem('warkariUsers', JSON.stringify(scannerState.registeredUsers));
    }

    console.log(`SECURITY ALERT: ${user.familyPhone || 'N/A'} - ${alertType}: ${message}`);
}

function sendTransactionAlert(user, amount, transactionId) {
    console.log(`TRANSACTION: ${user.familyPhone || 'N/A'} - Amount: ₹${amount}, ID: ${transactionId}`);
    showAlert(`✅ Payment of ₹${amount} confirmed. Alert sent to ${user.familyPhone || 'registered family'}`, false);
}

function showAlert(message, isError = false) {
    const alertBox = document.createElement('div');
    alertBox.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${isError ? '#e74c3c' : '#27ae60'};
        color: white;
        padding: 15px 20px;
        border-radius: 6px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        font-size: 14px;
        z-index: 10000;
    `;
    alertBox.textContent = message;
    document.body.appendChild(alertBox);

    setTimeout(() => {
        alertBox.remove();
    }, 5000);
}

function logActivity(registrationId, activityType, details) {
    console.log('Activity:', {
        registrationId,
        activityType,
        details,
        timestamp: new Date().toISOString()
    });
}

function showPaymentSuccessModal(amount, transactionId) {
    document.getElementById('successPaymentAmount').textContent = amount.toFixed(2);
    document.getElementById('transactionId').textContent = transactionId;
    document.getElementById('transactionTime').textContent = new Date().toLocaleString();
    document.getElementById('paymentSuccessModal').style.display = 'flex';
}

function closePaymentSuccessModal() {
    document.getElementById('paymentSuccessModal').style.display = 'none';
    scannerState.pendingPayment = null;
}

function backToActions() {
    document.getElementById('documentsView').style.display = 'none';
    document.getElementById('paymentForm').style.display = 'none';
    document.getElementById('actionButtons').style.display = 'block';
}

function cancelTransaction() {
    newTransaction();
}

function newTransaction() {
    scannerState.currentUser = null;
    scannerState.pinVerified = false;
    scannerState.pendingPayment = null;
    document.getElementById('scannerSection').style.display = 'block';
    document.getElementById('transactionPanel').style.display = 'none';
    document.getElementById('manualQRCode').value = '';
    document.getElementById('paymentConfirmationModal').style.display = 'none';
    document.getElementById('paymentSuccessModal').style.display = 'none';
    stopScanner();
    setupCamera();
}

window.startScanner = startScanner;
window.stopScanner = stopScanner;
window.handleManualEntry = handleManualEntry;
window.verifyPin = verifyPin;
window.viewDocuments = viewDocuments;
window.initiatPayment = initiatPayment;
window.completePayment = completePayment;
window.confirmPaymentWithPin = confirmPaymentWithPin;
window.closePaymentModal = closePaymentModal;
window.showPaymentConfirmationModal = showPaymentConfirmationModal;
window.showPaymentSuccessModal = showPaymentSuccessModal;
window.closePaymentSuccessModal = closePaymentSuccessModal;
window.backToActions = backToActions;
window.cancelTransaction = cancelTransaction;
window.newTransaction = newTransaction;
window.validateAmount = validateAmount;

function setupCamera() {
    setTimeout(startScanner, 500);
}
