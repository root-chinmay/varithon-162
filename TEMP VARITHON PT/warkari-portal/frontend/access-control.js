/* ============================================
   ACCESS CONTROL & SESSION MANAGEMENT
   Warkari Safety Portal
   ============================================ */

// Permission matrix - Define which roles can access which pages
const PERMISSION_MATRIX = {
    'admin.html': ['admin'],
    'scanner.html': ['admin', 'vendor', 'warkari'],
    'index.html': ['all'], // Registration is public
    'family-dashboard.html': ['family', 'admin'],
    'warkari-dashboard.html': ['warkari', 'admin'],
    'vendor-dashboard.html': ['vendor', 'admin'],
    'volunteer-dashboard.html': ['volunteer', 'admin'],
    'police-dashboard.html': ['police', 'admin'],
    'login.html': ['all'] // Login is always accessible
};

// Role hierarchy for navigation recommendations
const ROLE_DASHBOARDS = {
    'admin': 'admin.html',
    'family': 'family-dashboard.html',
    'warkari': 'warkari-dashboard.html',
    'vendor': 'vendor-dashboard.html',
    'volunteer': 'volunteer-dashboard.html',
    'police': 'police-dashboard.html'
};

// ============ SESSION MANAGEMENT ============

function getActiveSession() {
    return {
        userRole: sessionStorage.getItem('userRole'),
        userId: sessionStorage.getItem('userId'),
        userName: sessionStorage.getItem('userName'),
        loginTime: sessionStorage.getItem('loginTime')
    };
}

function hasActiveSession() {
    const session = getActiveSession();
    return !!(session.userRole && session.userId);
}

function isSessionValid(requiredMinutes = 120) {
    const session = getActiveSession();
    if (!hasActiveSession()) return false;
    
    const loginTime = new Date(session.loginTime);
    const currentTime = new Date();
    const minutesElapsed = (currentTime - loginTime) / (1000 * 60);
    
    return minutesElapsed < requiredMinutes;
}

// ============ ACCESS CONTROL ============

function checkPageAccess(pageName) {
    const allowedRoles = PERMISSION_MATRIX[pageName];
    
    // If page has no restrictions
    if (!allowedRoles) {
        return { allowed: true, reason: 'No restrictions' };
    }
    
    // If page is public (accessible to all)
    if (allowedRoles.includes('all')) {
        return { allowed: true, reason: 'Public access' };
    }
    
    // Check if user has session
    const session = getActiveSession();
    if (!session.userRole || !session.userId) {
        return { allowed: false, reason: 'No active session' };
    }
    
    // Check if session is valid
    if (!isSessionValid()) {
        return { allowed: false, reason: 'Session expired' };
    }
    
    // Check if user role has access
    if (allowedRoles.includes(session.userRole)) {
        return { allowed: true, reason: 'Role authorized' };
    }
    
    return { allowed: false, reason: 'Role not authorized' };
}

function getCurrentPageName() {
    const path = window.location.pathname;
    return path.substring(path.lastIndexOf('/') + 1) || 'index.html';
}

// ============ REDIRECT & ENFORCEMENT ============

function enforceAccessControl() {
    const pageName = getCurrentPageName();
    const access = checkPageAccess(pageName);
    
    if (!access.allowed) {
        handleAccessDenied(access.reason);
        return false;
    }
    
    // Access allowed - update UI indicators
    updateSessionIndicators();
    return true;
}

function handleAccessDenied(reason) {
    const session = getActiveSession();
    
    if (reason === 'No active session' || reason === 'Session expired') {
        // Redirect to login
        showSessionExpiredModal(() => {
            destroySessionAndRedirect('login.html');
        });
    } else if (reason === 'Role not authorized') {
        // Redirect to appropriate dashboard
        showAccessDeniedModal(() => {
            const dashboard = ROLE_DASHBOARDS[session.userRole];
            if (dashboard) {
                window.location.href = dashboard;
            } else {
                destroySessionAndRedirect('login.html');
            }
        });
    } else {
        // Generic access denied
        showAccessDeniedModal(() => {
            destroySessionAndRedirect('login.html');
        });
    }
}

function destroySessionAndRedirect(targetPage) {
    // Clear session
    sessionStorage.removeItem('userRole');
    sessionStorage.removeItem('userId');
    sessionStorage.removeItem('userName');
    sessionStorage.removeItem('loginTime');
    
    // Redirect
    window.location.href = targetPage;
}

// ============ UI NOTIFICATIONS ============

function showSessionExpiredModal(callback) {
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.6);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
    `;
    
    modal.innerHTML = `
        <div style="background: white; border-radius: 12px; padding: 30px; max-width: 400px; box-shadow: 0 20px 60px rgba(0,0,0,0.3); text-align: center;">
            <div style="font-size: 48px; margin-bottom: 15px;">⏱️</div>
            <h3 style="color: #2c3e50; margin-bottom: 10px; font-size: 20px;">Session Expired</h3>
            <p style="color: #666; font-size: 14px; margin-bottom: 20px;">Your login session has expired. Please login again to continue.</p>
            <button onclick="this.closest('div').parentElement.remove(); ${callback.toString().match(/return|{([\s\S]*?)}/)[0]}" style="background: linear-gradient(135deg, #d4a574 0%, #8b6f47 100%); color: white; padding: 12px 25px; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">Login Again</button>
        </div>
    `;
    
    document.body.appendChild(modal);
    setTimeout(() => {
        if (callback) callback();
    }, 2000);
}

function showAccessDeniedModal(callback) {
    const session = getActiveSession();
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.6);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
    `;
    
    modal.innerHTML = `
        <div style="background: white; border-radius: 12px; padding: 30px; max-width: 400px; box-shadow: 0 20px 60px rgba(0,0,0,0.3); text-align: center;">
            <div style="font-size: 48px; margin-bottom: 15px;">🚫</div>
            <h3 style="color: #e74c3c; margin-bottom: 10px; font-size: 20px;">Access Denied</h3>
            <p style="color: #666; font-size: 14px; margin-bottom: 20px;">Your role (${session.userRole}) doesn't have access to this page. You will be redirected to your dashboard.</p>
            <button onclick="this.closest('div').parentElement.remove(); ${callback.toString().match(/return|{([\s\S]*?)}/)[0]}" style="background: linear-gradient(135deg, #d4a574 0%, #8b6f47 100%); color: white; padding: 12px 25px; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">Go to Dashboard</button>
        </div>
    `;
    
    document.body.appendChild(modal);
    setTimeout(() => {
        if (callback) callback();
    }, 2500);
}

function showAccessDeniedToast() {
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%);
        color: white;
        padding: 15px 20px;
        border-radius: 6px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        z-index: 9999;
        font-size: 14px;
        animation: slideIn 0.3s ease;
    `;
    
    toast.textContent = '⚠️ Access Denied - Insufficient Permissions';
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ============ UI INDICATORS ============

function updateSessionIndicators() {
    const session = getActiveSession();
    
    if (!session.userRole) return;
    
    // Create or update session indicator
    let indicator = document.getElementById('sessionIndicator');
    if (!indicator) {
        indicator = document.createElement('div');
        indicator.id = 'sessionIndicator';
        indicator.style.cssText = `
            position: fixed;
            top: 10px;
            right: 10px;
            background: white;
            padding: 8px 15px;
            border-radius: 20px;
            font-size: 12px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
            z-index: 1000;
            display: flex;
            align-items: center;
            gap: 8px;
        `;
        document.body.appendChild(indicator);
    }
    
    const roleEmoji = {
        'admin': '⚙️',
        'family': '👨‍👩‍👧',
        'warkari': '🧘',
        'vendor': '🏪',
        'volunteer': '🤝',
        'police': '👮'
    };
    
    indicator.innerHTML = `
        <span>${roleEmoji[session.userRole] || '👤'}</span>
        <span style="font-weight: 600; color: #2c3e50;">${session.userName || session.userRole}</span>
        <button onclick="logout()" style="background: #e74c3c; color: white; border: none; padding: 4px 10px; border-radius: 4px; font-size: 11px; cursor: pointer; font-weight: 600;">Logout</button>
    `;
}

// ============ LOGOUT ============

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        destroySessionAndRedirect('login.html');
    }
}

// ============ PAGE LOAD ENFORCEMENT ============

document.addEventListener('DOMContentLoaded', function() {
    // Enforce access control on page load
    const pageName = getCurrentPageName();
    
    // Don't enforce on login and registration pages
    if (pageName !== 'login.html' && pageName !== 'index.html') {
        enforceAccessControl();
    } else if (pageName === 'login.html') {
        // If already logged in on login page, redirect to dashboard
        const session = getActiveSession();
        if (session.userRole && isSessionValid()) {
            const dashboard = ROLE_DASHBOARDS[session.userRole];
            if (dashboard) {
                window.location.href = dashboard;
            }
        }
    }
});

// ============ SESSION TIMEOUT WARNING ============

let sessionWarningShown = false;

function initSessionTimeout() {
    // Warn user 5 minutes before session expires (120 min total, warn at 115 min)
    const warningTime = (120 - 5) * 60 * 1000;
    
    setTimeout(() => {
        if (!sessionWarningShown) {
            sessionWarningShown = true;
            showSessionTimeoutWarning();
        }
    }, warningTime);
    
    // Auto logout after session expires
    setTimeout(() => {
        if (hasActiveSession()) {
            destroySessionAndRedirect('login.html');
        }
    }, 120 * 60 * 1000);
}

function showSessionTimeoutWarning() {
    const warning = document.createElement('div');
    warning.style.cssText = `
        position: fixed;
        bottom: 20px;
        left: 20px;
        background: linear-gradient(135deg, #f39c12 0%, #e67e22 100%);
        color: white;
        padding: 15px 20px;
        border-radius: 6px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        z-index: 9999;
        font-size: 14px;
        max-width: 300px;
    `;
    
    warning.innerHTML = `
        <div style="font-weight: 600; margin-bottom: 5px;">⏰ Session Expiring Soon</div>
        <div style="font-size: 13px; margin-bottom: 10px;">Your session will expire in 5 minutes.</div>
        <button onclick="location.reload();" style="background: white; color: #f39c12; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-weight: 600; font-size: 12px;">Refresh Session</button>
    `;
    
    document.body.appendChild(warning);
}

// Start session timeout on login
if (hasActiveSession()) {
    initSessionTimeout();
}

// Export functions for external use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        enforceAccessControl,
        hasActiveSession,
        isSessionValid,
        logout,
        getActiveSession,
        ROLE_DASHBOARDS,
        PERMISSION_MATRIX
    };
}
