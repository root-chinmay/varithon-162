// ============================================
// ADMIN DASHBOARD SCRIPT
// ============================================

const adminState = {
    allUsers: JSON.parse(localStorage.getItem('warkariUsers')) || [],
    allAlerts: JSON.parse(localStorage.getItem('securityAlerts')) || JSON.parse(localStorage.getItem('incidents') || '[]'),
};

function getAdminIncidentAlerts() {
    const directAlerts = JSON.parse(localStorage.getItem('securityAlerts') || '[]');
    const incidents = JSON.parse(localStorage.getItem('incidents') || '[]');

    const allAlerts = directAlerts.map(alert => ({
        ...alert,
        source: alert.source || 'volunteer',
        status: alert.status || 'pending'
    }));

    incidents.forEach(item => {
        allAlerts.push({
            type: item.type ? item.type.toUpperCase().replace(/\s+/g, '_') : 'INCIDENT',
            message: item.description || 'Police incident logged',
            timestamp: item.timestamp || new Date().toISOString(),
            warkariName: item.pilgrim || 'Unknown Pilgrim',
            registrationId: item.pilgrim || 'N/A',
            source: 'police',
            status: item.status || 'pending',
            reportedBy: 'police'
        });
    });

    return allAlerts;
}

// ============ INITIALIZATION ============

document.addEventListener('DOMContentLoaded', function() {
    loadDashboardData();
    loadRegistrations();
});

// ============ TAB SWITCHING ============

function switchTab(tabName) {
    // Hide all sections
    document.querySelectorAll('.admin-section').forEach(section => {
        section.classList.remove('active');
    });

    // Remove active from all sidebar items
    document.querySelectorAll('.sidebar-item').forEach(item => {
        item.classList.remove('active');
    });

    // Show selected section
    document.getElementById(tabName).classList.add('active');

    // Mark sidebar item as active
    event.target.classList.add('active');

    // Load data if needed
    if (tabName === 'registrations') loadRegistrations();
    if (tabName === 'transactions') loadTransactions();
    if (tabName === 'alerts') loadAlerts();
}

// ============ DASHBOARD ============

function loadDashboardData() {
    const users = adminState.allUsers || [];
    adminState.allAlerts = getAdminIncidentAlerts();
    
    // Calculate stats with proper numeric parsing
    const totalReg = users.length;
    
    // Ensure proper numeric calculation for total money
    let totalMoney = 0;
    users.forEach(u => {
        const amount = u.totalAmount;
        // Parse amount - handle both string and number types
        const numAmount = typeof amount === 'string' ? parseFloat(amount) || 0 : (amount || 0);
        totalMoney += numAmount;
    });
    
    // Calculate total transactions
    let totalTxns = 0;
    users.forEach(u => {
        totalTxns += (u.transactions?.length || 0);
    });
    
    const totalAlerts = adminState.allAlerts.length;

    // Update stat cards with proper formatting
    document.getElementById('totalReg').textContent = totalReg;
    
    // Format money as Indian Rupees with proper number formatting
    const formattedMoney = isNaN(totalMoney) ? 0 : Math.round(totalMoney);
    document.getElementById('totalMoney').textContent = '₹' + formattedMoney.toLocaleString('en-IN');
    
    document.getElementById('totalTxns').textContent = totalTxns;
    document.getElementById('totalAlerts').textContent = totalAlerts;

    // Generate recent activity
    const activities = [];
    users.forEach(user => {
        if (user.timestamp) {
            activities.push(`📝 ${user.warkariName || 'User'} registered on ${new Date(user.timestamp).toLocaleDateString()}`);
        }
        if (user.transactions && Array.isArray(user.transactions)) {
            user.transactions.forEach(txn => {
                const txnAmount = typeof txn.amount === 'string' ? parseFloat(txn.amount) : txn.amount;
                activities.push(`💳 Transaction: ₹${txnAmount.toFixed(2)} to ${txn.vendor || 'Unknown'} on ${new Date(txn.timestamp).toLocaleDateString()}`);
            });
        }
    });

    const activityList = document.getElementById('recentActivityList');
    if (activityList) {
        if (activities.length === 0) {
            activityList.innerHTML = '<div style="padding: 15px; text-align: center; color: #999;">No recent activity</div>';
        } else {
            activityList.innerHTML = activities.slice(0, 10).map(a => `<div style="padding: 10px 0; border-bottom: 1px solid #e0e0e0; font-size: 13px;">${a}</div>`).join('');
        }
    }
}

// ============ REGISTRATIONS ============

function renderRegistrationRow(user) {
    const isDisabled = !!user.bandDisabled;
    const actionButtons = isDisabled
        ? `
            <button class="action-btn btn-small-view" onclick="viewRegistration('${user.registrationId}')">View</button>
            <button class="action-btn btn-small-disable" onclick="enableQR('${user.registrationId}')">Enable</button>
            <button class="action-btn btn-small-replace" onclick="generateNewQR('${user.registrationId}')">Generate New QR</button>
        `
        : `
            <button class="action-btn btn-small-view" onclick="viewRegistration('${user.registrationId}')">View</button>
            <button class="action-btn btn-small-disable" onclick="disableQR('${user.registrationId}')">Disable</button>
        `;

    return `
        <tr>
            <td><strong>${user.registrationId}</strong></td>
            <td>${user.warkariName}</td>
            <td>${user.familyName}<br><small>${user.familyPhone}</small></td>
            <td>₹${user.totalAmount}</td>
            <td><span class="status-badge ${isDisabled ? 'badge-disabled' : 'badge-active'}">${isDisabled ? 'Disabled' : 'Active'}</span></td>
            <td>${new Date(user.timestamp).toLocaleDateString()}</td>
            <td>${actionButtons}</td>
        </tr>
    `;
}

function loadRegistrations() {
    const users = adminState.allUsers;
    const tbody = document.getElementById('regTableBody');
    
    if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: #999;">No registrations yet</td></tr>';
        return;
    }

    tbody.innerHTML = users.map(renderRegistrationRow).join('');
}

function filterRegistrations() {
    const search = document.getElementById('searchReg').value.toLowerCase();
    const status = document.getElementById('statusFilter').value;
    let filtered = adminState.allUsers;

    if (search) {
        filtered = filtered.filter(u => 
            (u.warkariName || '').toLowerCase().includes(search) || 
            (u.registrationId || '').toLowerCase().includes(search)
        );
    }

    if (status === 'active') {
        filtered = filtered.filter(u => !u.bandDisabled);
    } else if (status === 'disabled') {
        filtered = filtered.filter(u => u.bandDisabled);
    }

    const tbody = document.getElementById('regTableBody');
    tbody.innerHTML = filtered.map(renderRegistrationRow).join('');
}

function viewRegistration(regId) {
    const user = adminState.allUsers.find(u => u.registrationId === regId);
    if (!user) return;

    const details = `
        <strong>Warkari Details:</strong><br>
        Name: ${user.warkariName}<br>
        Age: ${user.warkariAge}<br>
        Phone: ${user.warkariPhone}<br><br>
        <strong>Family Details:</strong><br>
        Name: ${user.familyName}<br>
        Phone: ${user.familyPhone}<br>
        Email: ${user.familyEmail}<br><br>
        <strong>Fund Details:</strong><br>
        Total Amount: ₹${user.totalAmount}<br>
        Daily Limit: ₹${user.dailyLimit}<br>
        Spent: ₹${user.transactions?.reduce((s, t) => s + t.amount, 0) || 0}<br>
        Balance: ₹${(user.totalAmount || 0) - (user.transactions?.reduce((s, t) => s + t.amount, 0) || 0)}<br><br>
        <strong>Status:</strong> ${user.bandDisabled ? 'Disabled' : 'Active'}
    `;

    alert(details);
}

function enableQR(regId) {
    const userIndex = adminState.allUsers.findIndex(u => u.registrationId === regId);
    if (userIndex === -1) return;

    adminState.allUsers[userIndex].bandDisabled = false;
    adminState.allUsers[userIndex].disableReason = '';
    localStorage.setItem('warkariUsers', JSON.stringify(adminState.allUsers));
    loadRegistrations();
    alert('QR code has been enabled successfully.');
}

function disableQR(regId) {
    if (!confirm('Are you sure you want to disable this QR code? The Warkari will need to get a replacement.')) {
        return;
    }

    const userIndex = adminState.allUsers.findIndex(u => u.registrationId === regId);
    if (userIndex !== -1) {
        adminState.allUsers[userIndex].bandDisabled = true;
        adminState.allUsers[userIndex].disableReason = 'Manually disabled by admin';
        localStorage.setItem('warkariUsers', JSON.stringify(adminState.allUsers));
        loadRegistrations();
        alert('QR code has been disabled. Family will be notified.');
    }
}

function generateNewQR(regId) {
    const userIndex = adminState.allUsers.findIndex(u => u.registrationId === regId);
    if (userIndex === -1) return;

    const user = adminState.allUsers[userIndex];
    const oldQRId = user.registrationId;
    const newQRId = 'WRI-' + Date.now().toString().slice(-8) + '-' + Math.random().toString(36).substr(2, 5).toUpperCase();

    user.previousQRIds = user.previousQRIds || [];
    user.previousQRIds.push({ id: oldQRId, disabledDate: new Date().toISOString(), reason: 'Reissued by admin' });
    user.registrationId = newQRId;
    user.bandDisabled = false;
    user.disableReason = '';
    localStorage.setItem('warkariUsers', JSON.stringify(adminState.allUsers));
    loadRegistrations();
    alert(`New QR code generated successfully for ${user.warkariName}.\nOld QR: ${oldQRId}\nNew QR: ${newQRId}`);
}

function exportRegistrations() {
    let csv = 'Registration ID,Warkari Name,Age,Family Name,Phone,Email,Amount,Daily Limit,Status,Date\n';
    
    adminState.allUsers.forEach(user => {
        csv += `"${user.registrationId}","${user.warkariName}","${user.warkariAge}","${user.familyName}","${user.familyPhone}","${user.familyEmail}","${user.totalAmount}","${user.dailyLimit}","${user.bandDisabled ? 'Disabled' : 'Active'}","${new Date(user.timestamp).toLocaleDateString()}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `warkari-registrations-${Date.now()}.csv`;
    a.click();
}

// ============ TRANSACTIONS ============

function loadTransactions() {
    const tbody = document.getElementById('txnTableBody');
    const allTxns = [];

    adminState.allUsers.forEach(user => {
        if (user.transactions) {
            user.transactions.forEach(txn => {
                allTxns.push({
                    ...txn,
                    warkariName: user.warkariName,
                    registrationId: user.registrationId
                });
            });
        }
    });

    if (allTxns.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: #999;">No transactions</td></tr>';
        return;
    }

    tbody.innerHTML = allTxns.reverse().map(txn => `
        <tr>
            <td><strong>${txn.id}</strong></td>
            <td>${txn.warkariName}</td>
            <td>₹${txn.amount}</td>
            <td>${txn.vendor || 'Unknown'}</td>
            <td><span class="status-badge badge-active">Completed</span></td>
            <td>${new Date(txn.timestamp).toLocaleString()}</td>
            <td>
                <button class="action-btn btn-small-view" onclick="viewTransaction('${txn.id}')">View</button>
            </td>
        </tr>
    `).join('');
}

function filterTransactions() {
    // Implement filter logic similar to registrations
    loadTransactions();
}

function viewTransaction(txnId) {
    const allTxns = [];
    adminState.allUsers.forEach(user => {
        if (user.transactions) {
            user.transactions.forEach(txn => {
                allTxns.push({ ...txn, warkariName: user.warkariName });
            });
        }
    });

    const txn = allTxns.find(t => t.id === txnId);
    if (!txn) return;

    alert(`
        Transaction ID: ${txn.id}
        Warkari: ${txn.warkariName}
        Amount: ₹${txn.amount}
        Vendor: ${txn.vendor || 'Unknown'}
        Description: ${txn.description || 'N/A'}
        Time: ${new Date(txn.timestamp).toLocaleString()}
        Status: Completed
    `);
}

// ============ SECURITY ALERTS ============

function loadAlerts() {
    const alertsList = document.getElementById('alertsList');
    const alerts = [];

    adminState.allUsers.forEach(user => {
        if (user.securityAlerts) {
            user.securityAlerts.forEach(alert => {
                alerts.push({
                    ...alert,
                    warkariName: user.warkariName,
                    registrationId: user.registrationId,
                    source: alert.source || 'volunteer',
                    status: alert.status || 'pending'
                });
            });
        }
    });

    const incidentAlerts = getAdminIncidentAlerts();
    incidentAlerts.forEach(alert => {
        alerts.push({
            ...alert,
            warkariName: alert.warkariName || 'Police Logged Incident',
            registrationId: alert.registrationId || 'N/A',
            type: alert.type || 'INCIDENT',
            message: alert.message || 'Incident logged by police',
            source: alert.source || 'police',
            status: alert.status || 'pending'
        });
    });

    const selectedFilter = document.querySelector('.filter-chip.active')?.dataset.filter || 'all';
    const filteredAlerts = alerts.filter(alert => {
        const source = String(alert.source || 'volunteer').toLowerCase();
        const status = String(alert.status || 'pending').toLowerCase();
        const type = String(alert.type || '').toLowerCase();

        if (selectedFilter === 'all') return true;
        if (selectedFilter === 'pending') return status === 'pending' || status === 'reported' || status === 'open';
        if (selectedFilter === 'resolved') return status === 'resolved' || status === 'completed';
        if (selectedFilter === 'police') return source === 'police' || type.includes('incident') || alert.reportedBy === 'police';
        if (selectedFilter === 'volunteer') return source === 'volunteer' || source === 'system';
        return true;
    });

    if (filteredAlerts.length === 0) {
        alertsList.innerHTML = '<p style="text-align: center; color: #999; padding: 20px;">No security alerts for this filter</p>';
        return;
    }

    alertsList.innerHTML = filteredAlerts.slice().reverse().map(alert => `
        <div class="alert-log ${String(alert.type).includes('FAILED') || String(alert.type).includes('SUSPICIOUS') || String(alert.type).includes('INCIDENT') ? 'danger' : ''}">
            <strong>${alert.warkariName} (${alert.registrationId})</strong><br>
            <strong>Alert:</strong> ${alert.type}<br>
            <strong>Source:</strong> ${String(alert.source || 'Volunteer').charAt(0).toUpperCase() + String(alert.source || 'Volunteer').slice(1)}<br>
            <strong>Status:</strong> ${String(alert.status || 'Pending').toUpperCase()}<br>
            <strong>Message:</strong> ${alert.message}<br>
            <small>⏰ ${new Date(alert.timestamp).toLocaleString()}</small>
        </div>
    `).join('');
}

function setAlertFilter(filter) {
    document.querySelectorAll('.filter-chip').forEach(chip => {
        chip.classList.toggle('active', chip.dataset.filter === filter);
    });
    filterAlerts();
}

function filterAlerts() {
    loadAlerts();
}

// ============ LOST QR HANDLER ============

function processLostQR() {
    const regId = document.getElementById('lostQRId').value;
    const reason = document.getElementById('lossReason').value;
    const notes = document.getElementById('lossNotes').value;

    if (!regId || !reason) {
        alert('Please fill in all required fields');
        return;
    }

    const userIndex = adminState.allUsers.findIndex(u => u.registrationId === regId);
    if (userIndex === -1) {
        alert('Registration ID not found');
        return;
    }

    // Generate new QR ID
    const newQRId = 'WRI-' + Date.now().toString().slice(-8) + '-' + Math.random().toString(36).substr(2, 5).toUpperCase();

    // Update user
    const user = adminState.allUsers[userIndex];
    const oldQRId = user.registrationId;
    user.registrationId = newQRId;
    user.previousQRIds = user.previousQRIds || [];
    user.previousQRIds.push({ id: oldQRId, disabledDate: new Date().toISOString(), reason: reason });
    user.bandDisabled = false;

    // Save
    localStorage.setItem('warkariUsers', JSON.stringify(adminState.allUsers));

    // Generate new QR code
    const qrContainer = document.createElement('div');
    qrContainer.innerHTML = '';

    // Show result
    const resultDiv = document.getElementById('lostQRResult');
    resultDiv.innerHTML = `
        <div style="background: #d4edda; border: 1px solid #c3e6cb; padding: 20px; border-radius: 8px;">
            <h3 style="color: #155724; margin-bottom: 15px;">✅ Lost QR Processed Successfully</h3>
            <p><strong>Old QR (Disabled):</strong> ${oldQRId}</p>
            <p><strong>New QR (Active):</strong> ${newQRId}</p>
            <p><strong>Reason:</strong> ${reason}</p>
            <p><strong>Notes:</strong> ${notes || 'None'}</p>
            <p style="margin-top: 15px; color: #666;">
                The new QR code will be printed on the replacement wristband. 
                A notification has been sent to the family.
            </p>
            <button class="btn btn-primary" onclick="printNewQRCode('${newQRId}');" style="margin-top: 10px;">🖨️ Print New QR Code</button>
        </div>
    `;

    // Clear form
    document.getElementById('lostQRId').value = '';
    document.getElementById('lossReason').value = '';
    document.getElementById('lossNotes').value = '';
}

function printNewQRCode(qrId) {
    const printWindow = window.open('', '', 'height=400,width=600');
    printWindow.document.write(`
        <html>
        <head>
            <title>Replacement Wistband QR - ${qrId}</title>
            <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script>
        </head>
        <body style="text-align: center; font-family: Arial; padding: 40px;">
            <h2>REPLACEMENT WRISTBAND</h2>
            <p>New QR Code: <strong>${qrId}</strong></p>
            <div id="qrcode" style="margin: 20px auto;"></div>
            <p style="margin-top: 30px; color: #666;">Scan this QR to access documents and payment services</p>
            <script>
                new QRCode(document.getElementById('qrcode'), {
                    text: '${qrId}',
                    width: 250,
                    height: 250
                });
            <\/script>
        </body>
        </html>
    `);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 250);
}

// ============ FACE VERIFICATION ============

function searchForFaceVerification() {
    const regId = document.getElementById('searchFace').value;
    const user = adminState.allUsers.find(u => u.registrationId === regId);

    if (!user) {
        alert('Registration ID not found');
        return;
    }

    // Display user info
    const infoDiv = document.getElementById('faceVerifyInfo');
    infoDiv.innerHTML = `
        <div><strong>Name:</strong> ${user.warkariName}</div>
        <div><strong>Age:</strong> ${user.warkariAge}</div>
        <div><strong>Registration ID:</strong> ${user.registrationId}</div>
        <div><strong>Family Contact:</strong> ${user.familyName}</div>
    `;

    // Display face photo
    if (user.facePhotoData) {
        document.getElementById('facePhotoDisplay').innerHTML = `<img src="${user.facePhotoData}" style="max-width: 300px; border-radius: 8px;">`;
    }

    // Store current user for verification
    window.verifyingUser = user;
    document.getElementById('faceVerifySection').style.display = 'block';
}

function confirmFaceMatch() {
    if (!window.verifyingUser) return;

    const userIndex = adminState.allUsers.findIndex(u => u.registrationId === window.verifyingUser.registrationId);
    if (userIndex !== -1) {
        adminState.allUsers[userIndex].faceVerified = true;
        adminState.allUsers[userIndex].faceVerifiedDate = new Date().toISOString();
        localStorage.setItem('warkariUsers', JSON.stringify(adminState.allUsers));
    }

    alert('✅ Face verification approved. Wristband can be issued.');
    document.getElementById('faceVerifySection').style.display = 'none';
    document.getElementById('searchFace').value = '';
    window.verifyingUser = null;
}

function rejectFaceMatch() {
    alert('⚠️ Face verification rejected. Please contact the family for re-verification.');
    document.getElementById('faceVerifySection').style.display = 'none';
    document.getElementById('searchFace').value = '';
    window.verifyingUser = null;
}

// ============ REPORTS ============

function generateDailyReport() {
    const today = new Date().toDateString();
    const todayTxns = [];

    adminState.allUsers.forEach(user => {
        if (user.transactions) {
            user.transactions.forEach(txn => {
                if (new Date(txn.timestamp).toDateString() === today) {
                    todayTxns.push({
                        ...txn,
                        warkariName: user.warkariName
                    });
                }
            });
        }
    });

    const totalAmount = todayTxns.reduce((sum, t) => sum + t.amount, 0);

    const output = document.getElementById('reportsOutput');
    output.innerHTML = `
        <div style="background: #f0f0f0; padding: 20px; border-radius: 8px;">
            <h3 style="color: #8b6f47;">Daily Transaction Report - ${today}</h3>
            <p><strong>Total Transactions:</strong> ${todayTxns.length}</p>
            <p><strong>Total Amount Transferred:</strong> ₹${totalAmount}</p>
            <p><strong>Average Transaction:</strong> ₹${todayTxns.length > 0 ? (totalAmount/todayTxns.length).toFixed(2) : '0'}</p>
            <pre style="background: white; padding: 15px; border-radius: 4px; overflow-x: auto; margin-top: 15px;">${JSON.stringify(todayTxns, null, 2)}</pre>
            <button class="export-btn" onclick="downloadReport('daily')">Download Report</button>
        </div>
    `;
}

function generateSecurityReport() {
    const output = document.getElementById('reportsOutput');
    const allAlerts = [];

    adminState.allUsers.forEach(user => {
        if (user.securityAlerts) {
            user.securityAlerts.forEach(alert => {
                allAlerts.push({ ...alert, warkariName: user.warkariName });
            });
        }
    });

    output.innerHTML = `
        <div style="background: #f0f0f0; padding: 20px; border-radius: 8px;">
            <h3 style="color: #8b6f47;">Security Incidents Report</h3>
            <p><strong>Total Alerts:</strong> ${allAlerts.length}</p>
            <p><strong>Failed PIN Attempts:</strong> ${allAlerts.filter(a => a.type === 'PIN_FAILED').length}</p>
            <p><strong>Suspicious Activities:</strong> ${allAlerts.filter(a => a.type === 'SUSPICIOUS_ACTIVITY').length}</p>
            <pre style="background: white; padding: 15px; border-radius: 4px; overflow-x: auto; margin-top: 15px;">${JSON.stringify(allAlerts, null, 2)}</pre>
            <button class="export-btn" onclick="downloadReport('security')">Download Report</button>
        </div>
    `;
}

function generateFundReport() {
    const output = document.getElementById('reportsOutput');
    const totalCredited = adminState.allUsers.reduce((sum, u) => sum + (parseFloat(u.totalAmount) || 0), 0);
    const totalSpent = adminState.allUsers.reduce((sum, u) => sum + (u.transactions?.reduce((s, t) => s + (parseFloat(t.amount) || 0), 0) || 0), 0);

    output.innerHTML = `
        <div style="background: #f0f0f0; padding: 20px; border-radius: 8px;">
            <h3 style="color: #8b6f47;">Fund Analysis Report</h3>
            <p><strong>Total Amount Credited:</strong> ₹${totalCredited}</p>
            <p><strong>Total Amount Spent:</strong> ₹${totalSpent}</p>
            <p><strong>Total Amount Remaining:</strong> ₹${totalCredited - totalSpent}</p>
            <p><strong>Utilization Rate:</strong> ${totalCredited > 0 ? ((totalSpent/totalCredited)*100).toFixed(2) : 0}%</p>
            <button class="export-btn" onclick="downloadReport('funds')">Download Report</button>
        </div>
    `;
}

function generateStatsReport() {
    const output = document.getElementById('reportsOutput');
    const activeUsers = adminState.allUsers.filter(u => !u.bandDisabled).length;
    const disabledUsers = adminState.allUsers.filter(u => u.bandDisabled).length;

    output.innerHTML = `
        <div style="background: #f0f0f0; padding: 20px; border-radius: 8px;">
            <h3 style="color: #8b6f47;">Warkari Statistics Report</h3>
            <p><strong>Total Registrations:</strong> ${adminState.allUsers.length}</p>
            <p><strong>Active QR Codes:</strong> ${activeUsers}</p>
            <p><strong>Disabled QR Codes:</strong> ${disabledUsers}</p>
            <p><strong>Face Verified:</strong> ${adminState.allUsers.filter(u => u.faceVerified).length}</p>
            <p><strong>Average Fund per Warkari:</strong> ₹${adminState.allUsers.length > 0 ? (adminState.allUsers.reduce((s, u) => s + (parseFloat(u.totalAmount) || 0), 0) / adminState.allUsers.length).toFixed(2) : 0}</p>
            <button class="export-btn" onclick="downloadReport('stats')">Download Report</button>
        </div>
    `;
}

function downloadReport(type) {
    alert('Report download feature - In production, this would generate a PDF or Excel file');
}

// Make functions globally available
window.switchTab = switchTab;
window.viewRegistration = viewRegistration;
window.enableQR = enableQR;
window.disableQR = disableQR;
window.generateNewQR = generateNewQR;
window.exportRegistrations = exportRegistrations;
window.filterRegistrations = filterRegistrations;
window.loadTransactions = loadTransactions;
window.filterTransactions = filterTransactions;
window.viewTransaction = viewTransaction;
window.loadAlerts = loadAlerts;
window.setAlertFilter = setAlertFilter;
window.filterAlerts = filterAlerts;
window.processLostQR = processLostQR;
window.printNewQRCode = printNewQRCode;
window.searchForFaceVerification = searchForFaceVerification;
window.confirmFaceMatch = confirmFaceMatch;
window.rejectFaceMatch = rejectFaceMatch;
window.generateDailyReport = generateDailyReport;
window.generateSecurityReport = generateSecurityReport;
window.generateFundReport = generateFundReport;
window.generateStatsReport = generateStatsReport;
window.downloadReport = downloadReport;
