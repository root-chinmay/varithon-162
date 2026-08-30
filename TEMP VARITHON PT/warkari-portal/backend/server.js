// ============================================
// WARKARI SAFETY PORTAL - NODE.JS/EXPRESS
// Backend Server
// ============================================

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();

// ============ MIDDLEWARE ============

app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));
app.use(cors());
app.use(express.static('public'));

// File upload configuration
const upload = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => {
            const uploadDir = path.join(__dirname, 'uploads', req.body.registrationId || 'temp');
            if (!fs.existsSync(uploadDir)) {
                fs.mkdirSync(uploadDir, { recursive: true });
            }
            cb(null, uploadDir);
        },
        filename: (req, file, cb) => {
            cb(null, Date.now() + path.extname(file.originalname));
        }
    }),
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type'));
        }
    },
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Secret key for JWT
const JWT_SECRET = process.env.JWT_SECRET || 'warkari-safety-portal-secret-key-2024';

// In-memory database (replace with MySQL/MongoDB in production)
let database = {
    users: JSON.parse(localStorage.getItem('warkariUsers')) || [],
    transactions: [],
    alerts: [],
    admins: []
};

// ============ UTILITY FUNCTIONS ============

function generateRegistrationId() {
    return 'WRI-' + Date.now().toString().slice(-8) + '-' + Math.random().toString(36).substr(2, 5).toUpperCase();
}

function validateEmail(email) {
    const re = /^{1}[\w\.-]+@[\w\.-]+\.\w+$/;
    return re.test(email);
}

function validatePhone(phone) {
    return /^\d{10}$/.test(phone);
}

function generateQRCode(data) {
    // In production, use a QR code library like 'qrcode' npm package
    return {
        id: data.registrationId,
        data: data,
        generatedAt: new Date().toISOString()
    };
}

// ============ AUTHENTICATION ENDPOINTS ============

// Admin login
app.post('/api/auth/admin-login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: 'Email and password required'
        });
    }

    // In production, validate against database
    // For demo, using hardcoded credentials
    if (email === 'admin@warkari.com' && password === 'admin123') {
        const token = jwt.sign(
            { adminId: 'admin001', email: email },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        return res.json({
            success: true,
            message: 'Login successful',
            token: token,
            admin: { id: 'admin001', email: email, role: 'admin' }
        });
    }

    res.status(401).json({
        success: false,
        message: 'Invalid credentials'
    });
});

// Middleware to verify JWT token
function verifyToken(req, res, next) {
    const token = req.headers['authorization']?.split(' ')[1];

    if (!token) {
        return res.status(403).json({
            success: false,
            message: 'No token provided'
        });
    }

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) {
            return res.status(403).json({
                success: false,
                message: 'Invalid token'
            });
        }
        req.user = decoded;
        next();
    });
}

// ============ REGISTRATION ENDPOINTS ============

// Create new registration
app.post('/api/register/warkari', upload.any(), (req, res) => {
    try {
        const {
            warkariName, warkariAge, warkariGender, warkariPhone,
            familyName, familyPhone, familyAlternatePhone, familyEmail,
            medicalConditions, emergencyContact,
            totalAmount, dailyLimit, transactionPin,
            facePhotoData
        } = req.body;

        // Validation
        if (!warkariName || !familyName || !familyPhone || !totalAmount) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields'
            });
        }

        if (!validatePhone(warkariPhone) || !validatePhone(familyPhone)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid phone number'
            });
        }

        if (!validateEmail(familyEmail)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid email'
            });
        }

        // Generate registration ID
        const registrationId = generateRegistrationId();

        // Create user record
        const newUser = {
            registrationId,
            warkariName,
            warkariAge,
            warkariGender,
            warkariPhone,
            familyName,
            familyPhone,
            familyAlternatePhone: familyAlternatePhone || null,
            familyEmail,
            medicalConditions,
            emergencyContact,
            totalAmount: parseFloat(totalAmount),
            dailyLimit: parseFloat(dailyLimit),
            transactionPin,
            facePhotoData,
            uploadedFiles: {
                idProof: req.files?.find(f => f.fieldname === 'idProof')?.filename,
                medicalDetails: req.files?.find(f => f.fieldname === 'medicalDetails')?.filename,
                additionalDoc: req.files?.find(f => f.fieldname === 'additionalDoc')?.filename
            },
            timestamp: new Date().toISOString(),
            transactions: [],
            securityAlerts: [],
            bandDisabled: false,
            faceVerified: false
        };

        // Save to database
        database.users.push(newUser);
        
        // In production, save to MySQL/MongoDB
        // await User.create(newUser);

        // Generate QR code
        const qrCode = generateQRCode(newUser);

        res.json({
            success: true,
            message: 'Registration successful',
            registrationId: registrationId,
            qrCode: qrCode
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Registration failed: ' + error.message
        });
    }
});

// Get registration details
app.get('/api/register/:registrationId', (req, res) => {
    try {
        const { registrationId } = req.params;

        const user = database.users.find(u => u.registrationId === registrationId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Registration not found'
            });
        }

        // Don't send sensitive PIN
        const userWithoutPin = { ...user };
        delete userWithoutPin.transactionPin;

        res.json({
            success: true,
            user: userWithoutPin
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// ============ TRANSACTION ENDPOINTS ============

// Process payment transaction
app.post('/api/transaction/transfer-money', (req, res) => {
    try {
        const { registrationId, amount, pin, vendor, description } = req.body;

        // Validate
        if (!registrationId ||  !amount || !pin) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields'
            });
        }

        const user = database.users.find(u => u.registrationId === registrationId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Verify PIN
        if (pin !== user.transactionPin) {
            // Log failed attempt
            if (!user.failedPinAttempts) user.failedPinAttempts = 0;
            user.failedPinAttempts++;

            if (user.failedPinAttempts >= 3) {
                user.bandDisabled = true;
                // In production, send alert to family
                sendSecurityAlert(user, 'SUSPICIOUS_ACTIVITY', 'Multiple failed PIN attempts');
            }

            return res.status(401).json({
                success: false,
                message: 'Invalid PIN',
                attemptsRemaining: 3 - (user.failedPinAttempts || 0)
            });
        }

        // Calculate balance
        const totalSpent = user.transactions.reduce((sum, t) => sum + t.amount, 0);
        const balance = user.totalAmount - totalSpent;

        if (amount > balance) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient balance'
            });
        }

        // Check daily limit
        const today = new Date().toDateString();
        const dailySpent = user.transactions
            .filter(t => new Date(t.timestamp).toDateString() === today)
            .reduce((sum, t) => sum + t.amount, 0);

        if (dailySpent + amount > user.dailyLimit) {
            return res.status(400).json({
                success: false,
                message: 'Daily limit exceeded',
                dailySpent,
                dailyLimit: user.dailyLimit
            });
        }

        // Create transaction
        const transaction = {
            id: 'TXN-' + Date.now(),
            amount: parseFloat(amount),
            vendor: vendor || 'Unknown',
            description: description || '',
            timestamp: new Date().toISOString(),
            status: 'completed'
        };

        user.transactions.push(transaction);
        database.transactions.push({
            ...transaction,
            registrationId,
            warkariName: user.warkariName
        });

        // Reset failed attempts on success
        user.failedPinAttempts = 0;

        // Send notification to family
        sendTransactionNotification(user, transaction);

        res.json({
            success: true,
            message: 'Transaction completed',
            transaction: transaction,
            newBalance: user.totalAmount - (totalSpent + amount)
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Get transaction history
app.get('/api/transaction/history/:registrationId', (req, res) => {
    try {
        const { registrationId } = req.params;

        const user = database.users.find(u => u.registrationId === registrationId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            transactions: user.transactions
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// ============ DOCUMENT ENDPOINTS ============

// Get documents for a registration
app.get('/api/documents/:registrationId', verifyToken, (req, res) => {
    try {
        const { registrationId } = req.params;

        const user = database.users.find(u => u.registrationId === registrationId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            documents: user.uploadedFiles,
            medicalInfo: user.medicalConditions,
            emergencyContact: user.emergencyContact
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Download document file
app.get('/api/documents/:registrationId/:fileType', verifyToken, (req, res) => {
    try {
        const { registrationId, fileType } = req.params;
        const uploadPath = path.join(__dirname, 'uploads', registrationId);

        // List files in directory and find matching type
        const files = fs.readdirSync(uploadPath);
        // In production, properly map and serve the file

        res.download(path.join(uploadPath, files[0]));

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'File not found'
        });
    }
});

// ============ ADMIN ENDPOINTS ============

// Get all registrations (Admin only)
app.get('/api/admin/registrations', verifyToken, (req, res) => {
    try {
        // Remove sensitive data before sending
        const users = database.users.map(u => ({
            registrationId: u.registrationId,
            warkariName: u.warkariName,
            familyName: u.familyName,
            familyPhone: u.familyPhone,
            totalAmount: u.totalAmount,
            bandDisabled: u.bandDisabled,
            timestamp: u.timestamp
        }));

        res.json({
            success: true,
            registrations: users,
            total: users.length
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Disable QR code (Admin)
app.post('/api/admin/disable-qr', verifyToken, (req, res) => {
    try {
        const { registrationId, reason } = req.body;

        const user = database.users.find(u => u.registrationId === registrationId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        user.bandDisabled = true;
        user.disableReason = reason;
        user.disabledAt = new Date().toISOString();

        // Send notification to family
        sendSecurityAlert(user, 'QR_DISABLED', `Your QR code has been disabled. Reason: ${reason}`);

        res.json({
            success: true,
            message: 'QR code disabled'
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Replace lost QR (Admin)
app.post('/api/admin/replace-lost-qr', verifyToken, (req, res) => {
    try {
        const { registrationId, reason } = req.body;

        const user = database.users.find(u => u.registrationId === registrationId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Store old QR ID
        if (!user.previousQRIds) user.previousQRIds = [];
        user.previousQRIds.push({
            id: user.registrationId,
            replacedAt: new Date().toISOString(),
            reason: reason
        });

        // Generate new QR ID
        const newQRId = generateRegistrationId();
        user.registrationId = newQRId;
        user.bandDisabled = false;

        // Generate new QR code
        const qrCode = generateQRCode(user);

        // Send notification to family
        sendSecurityAlert(user, 'QR_REPLACED', `Your QR code has been replaced. New ID: ${newQRId}`);

        res.json({
            success: true,
            message: 'QR code replaced',
            newRegistrationId: newQRId,
            qrCode: qrCode
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Get all transactions (Admin)
app.get('/api/admin/transactions', verifyToken, (req, res) => {
    try {
        res.json({
            success: true,
            transactions: database.transactions,
            total: database.transactions.length
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Get security alerts (Admin)
app.get('/api/admin/alerts', verifyToken, (req, res) => {
    try {
        const alerts = [];

        database.users.forEach(user => {
            if (user.securityAlerts) {
                user.securityAlerts.forEach(alert => {
                    alerts.push({
                        ...alert,
                        warkariName: user.warkariName,
                        registrationId: user.registrationId
                    });
                });
            }
        });

        res.json({
            success: true,
            alerts: alerts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)),
            total: alerts.length
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Get dashboard statistics (Admin)
app.get('/api/admin/dashboard-stats', verifyToken, (req, res) => {
    try {
        const totalRegistrations = database.users.length;
        const totalAmount = database.users.reduce((sum, u) => sum + (u.totalAmount || 0), 0);
        const totalSpent = database.transactions.reduce((sum, t) => sum + t.amount, 0);
        const totalTransactions = database.transactions.length;
        const disabledQRs = database.users.filter(u => u.bandDisabled).length;

        res.json({
            success: true,
            stats: {
                totalRegistrations,
                totalAmount,
                totalSpent,
                totalTransactions,
                remainingBalance: totalAmount - totalSpent,
                activeQRs: totalRegistrations - disabledQRs,
                disabledQRs,
                alerts: database.alerts.length
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// ============ NOTIFICATION & ALERT FUNCTIONS ============

function sendTransactionNotification(user, transaction) {
    // In production, use SMS/Email service (Twilio, SendGrid, etc.)
    console.log(`
        SMS to ${user.familyPhone}:
        Transaction Alert! ₹${transaction.amount} transferred at ${new Date(transaction.timestamp).toLocaleString()}
        Vendor: ${transaction.vendor}
        Remaining Balance: ₹${user.totalAmount - user.transactions.reduce((s, t) => s + t.amount, 0)}
    `);

    // Log alert
    database.alerts.push({
        type: 'TRANSACTION',
        message: `₹${transaction.amount} transferred to ${transaction.vendor}`,
        registrationId: user.registrationId,
        timestamp: new Date().toISOString()
    });
}

function sendSecurityAlert(user, alertType, message) {
    // In production, send SMS/Email to family
    console.log(`
        SECURITY ALERT to ${user.familyPhone}:
        ${alertType}: ${message}
    `);

    if (!user.securityAlerts) user.securityAlerts = [];
    user.securityAlerts.push({
        type: alertType,
        message: message,
        timestamp: new Date().toISOString()
    });

    database.alerts.push({
        type: alertType,
        message: message,
        registrationId: user.registrationId,
        timestamp: new Date().toISOString()
    });
}

// ============ ERROR HANDLING ============

app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({
        success: false,
        message: 'Server error: ' + err.message
    });
});

// ============ SERVER START ============

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`
    =====================================
    Warkari Safety Portal Backend
    Server running on http://localhost:${PORT}
    =====================================
    
    API Endpoints:
    - POST   /api/register/warkari
    - GET    /api/register/:registrationId
    - POST   /api/transaction/transfer-money
    - GET    /api/transaction/history/:registrationId
    - GET    /api/documents/:registrationId
    - GET    /api/admin/registrations
    - POST   /api/admin/disable-qr
    - POST   /api/admin/replace-lost-qr
    - GET    /api/admin/transactions
    - GET    /api/admin/alerts
    - GET    /api/admin/dashboard-stats
    =====================================
    `);
});

module.exports = app;
