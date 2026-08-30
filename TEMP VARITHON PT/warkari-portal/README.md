# 🙏 Warkari Safety & Payment Portal
**Walk with Faith. Pay with Trust.**

---

## 📋 Project Overview

A comprehensive digital safety and payment ecosystem for Warkaris (pilgrims) undertaking the centuries-old Wari pilgrimage journey. This portal protects them from loss of cash, damaged documents, and security concerns during the rainy season pilgrimage.

### 🎯 Problem Statement
- Cash and documents get soaked and destroyed due to rain during the Wari
- Wet or damaged money is often refused by vendors
- Families worry about their loved ones' safety without real-time updates
- Traditional payment systems are unreliable during long journeys

### ✅ Solution Features
- **Digital Registration System** - Secure profile creation with document upload
- **Face Verification** - Identity verification at wristband distribution
- **Waterproof QR Wristband** - Unique QR code on wristband for secure transactions
- **Cashless Payments** - Complete digital payment processing on-the-go
- **Real-time Alerts** - Family notifications for every transaction
- **Security Protection** - PIN protection, theft detection, automatic QR disabling
- **Lost QR Handling** - Quick replacement for lost or stolen wristbands
- **Admin Dashboard** - Comprehensive management for volunteers and administrators

---

## 📁 Project Structure

```
warkari-portal/
├── frontend/
│   ├── index.html              # Registration & setup page
│   ├── scanner.html            # QR scanner for payments & documents
│   ├── admin.html              # Admin dashboard
│   ├── styles.css              # Global styles
│   ├── script.js               # Registration logic
│   ├── scanner-script.js       # QR scanner logic
│   └── admin-script.js         # Admin dashboard logic
│
├── backend/
│   ├── server.js               # Node.js/Express server
│   ├── package.json            # Backend dependencies
│   └── config/
│       └── .env                # Environment variables
│
├── database/
│   └── schema.sql             # MySQL database schema
│
└── README.md                   # This file
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- npm (v6 or higher)
- MySQL (v5.7 or higher) OR SQLite for development
- Modern web browser with camera access

### Installation Steps

#### 1. **Frontend Setup** (Browser-based, no installation needed)
```bash
# Navigate to frontend folder
cd frontend/

# Open index.html in a modern web browser
# Recommended: Chrome, Firefox, Edge, Safari
# Note: Requires HTTPS or localhost for camera access
```

#### 2. **Backend Setup (Optional)**
```bash
# Navigate to backend folder
cd backend/

# Install dependencies
npm install

# Create .env file
# APP_ENV=development
# PORT=5000
# JWT_SECRET=your-secret-key-here
# DB_HOST=localhost
# DB_USER=root
# DB_PASSWORD=your-password
# DB_NAME=warkari_portal

# Start development server
npm run dev

# Server will run on http://localhost:5000
```

#### 3. **Database Setup (Optional)**
```bash
# Create MySQL database
mysql -u root -p < database/schema.sql

# Or import in MySQL Workbench/phpMyAdmin
```

---

## 🎯 Feature Walkthrough

### **SEGMENT 1: Registration & Pre-Wari Setup**

#### Family Member Registration
1. Navigate to `index.html`
2. **Step 1: Personal Information**
   - Enter Warkari's name, age, gender, mobile
   - Family contact details
   - Alternate mobile number
   - Email address

3. **Step 2: Document Upload**
   - ID Proof (Aadhaar, PAN, DL, Passport - PDF/JPG)
   - Medical Details (Blood type, allergies, medications)
   - Additional documents (insurance, emergency info)
   - Medical conditions and emergency contact

4. **Step 3: Fund Management**
   - Credit total amount for entire Wari
   - Set daily spending limit
   - Create and confirm security PIN (4-6 digits)

5. **Step 4: Face Verification**
   - Capture Warkari's clear face photo
   - Photo used for identity verification at distribution
   - Can retake if needed

6. **Step 5: Review & Submit**
   - Review all entered information
   - Confirm accuracy
   - Generate and download QR code

**Output:**
- Registration ID: `WRI-XXXXXXXX-XXXXX`
- Unique QR code for wristband printing
- Confirmation emails sent

---

### **SEGMENT 2: QR Scanner Interface** (`scanner.html`)

#### Vendor/Warkari Transaction Flow

**Starting Point:**
- Vendor scans Warkari's wristband QR code
- OR manually enter Registration ID

**PIN Verification:**
- Warkari enters security PIN
- 3 failed attempts = automatic QR disabling
- Instant alert sent to family

**Two Main Actions:**

**A. View Documents**
- Access uploaded documents
- View medical information
- See emergency contact details

**B. Transfer Money**
- Enter amount to transfer
- System validates:
  - Daily spending limit
  - Total available balance
  - Per-transaction limits
- Confirm with PIN
- Transaction marked as complete
- SMS alert sent to family

**Transaction Details:**
- Transaction ID: `TXN-[timestamp]`
- Vendor name
- Amount transferred
- Description/category
- Timestamp

---

### **SEGMENT 3: Security Features**

#### PIN Protection
- 4-6 digit PIN required for all transactions
- Client-side Validation
- Hashed storage in production
- Failed attempt tracking

#### Lost/Stolen Band Handler
1. **Family notices:**
   - Band missing
   - Unauthorized scans alert them

2. **Contact authorities:**
   - Call police
   - Reach volunteer team

3. **Process replacement:**
   - Admin/volunteer disables old QR
   - Generates new QR code
   - Prints on replacement band
   - Old QR data erased
   - New QR fully functional

#### Security Alerts
- **Failed PIN Attempts:** After 3 failures, QR disabled
- **Suspicious Activity:** Multiple failed scans trigger alert
- **Unusual Amounts:** Large transactions flagged
- **Time-based Alerts:** Transactions outside expected times

#### Automatic Protections
- QR code disabled without PIN access
- Documents/funds inaccessible without PIN
- Limited transaction frequency
- Daily spending caps enforced

---

### **SEGMENT 4: Admin Dashboard** (`admin.html`)

#### Dashboard Overview
- Total registrations
- Total money credited
- Total transactions completed
- Active/Disabled QR codes
- Security alerts summary

#### Registrations Tab
- View all Warkari registrations
- Filter by name/ID/status
- Download CSV export
- Block/disable QR codes
- View detailed registration info

#### Transactions Tab
- View all transaction history
- Filter by date, vendor, amount
- Transaction details
- Daily reports

#### Security Alerts Tab
- Failed PIN attempts
- Suspicious activities
- Unusual transaction amounts
- Lost QR incidents
- Filtered by type/severity

#### Lost QR Handler
1. Enter registration ID
2. Select reason (Lost/Stolen/Damaged)
3. Add notes
4. System automatically:
   - Disables old QR
   - Generates new QR
   - Sends alert to family
   - Provides new QR for printing

#### Face Verification
- At wristband distribution center
- Search by registration ID
- View Warkari's captured face photo
- Approve: Face matches, issue wristband
- Reject: Contact family for re-verification

#### Reports & Analytics
- Daily transaction reports
- Security incidents reports
- Fund utilization analysis
- Warkari statistics
- Export to CSV/PDF

---

## 🔐 Security Architecture

### Data Protection
```
User Input → Validation → Sanitization → Encryption → Database
```

### PIN Handling
```javascript
PIN (Client) → Hashed with bcryptjs → Stored in DB
Transaction → PIN verification → Fail/Success → Alert
```

### Document Storage
```
/uploads/[registrationId]/
├── idproof_[timestamp].pdf
├── medical_[timestamp].pdf
└── additional_[timestamp].pdf
```

### QR Code Security
- Unique QR per registration
- Contains encrypted registration ID
- No personal data embedded
- 3-failure auto-disable
- Replacement tracking

### Audit Logging
```
Admin Action → Log Entry → Admin ID, Timestamp, Details
Sensitive ops logged for compliance
```

---

## 📱 API Reference

### Authentication
```
POST /api/auth/admin-login
{
  "email": "admin@warkari.com",
  "password": "admin123"
}
```

### Registration
```
POST /api/register/warkari
Content-Type: multipart/form-data

{
  "warkariName": "John Doe",
  "familyPhone": "9876543210",
  "totalAmount": "5000",
  "dailyLimit": "500",
  "transactionPin": "1234",
  "files": [idProof, medicalDetails]
}
```

### Transactions
```
POST /api/transaction/transfer-money
{
  "registrationId": "WRI-12345678-ABCDE",
  "amount": 100,
  "pin": "1234",
  "vendor": "Shop Name"
}
```

### Admin Operations
```
GET /api/admin/registrations
GET /api/admin/transactions
GET /api/admin/alerts
POST /api/admin/disable-qr
POST /api/admin/replace-lost-qr
```

---

## 💾 Database Schema

### Main Tables
- **users** - Warkari profiles and family info
- **transactions** - Payment records
- **documents** - Uploaded file metadata
- **security_alerts** - Incident logs
- **qr_history** - Lost QR tracking
- **admin_users** - Admin accounts
- **audit_logs** - Admin action logs
- **fund_ledger** - Financial tracking

### Views
- `daily_transactions` - Daily summaries
- `user_fund_status` - Balance snapshots
- `security_summary` - Alert analytics

---

## 🧪 Testing

### Manual Testing Steps

1. **Registration Flow:**
   - Open `index.html`
   - Fill all form steps
   - Upload sample PDFs (create dummy files)
   - Verify QR code generation

2. **Scanner Flow:**
   - Open `scanner.html`
   - Enter a test registration ID
   - Try valid and invalid PINs
   - Test both transaction options

3. **Admin Dashboard:**
   - Open `admin.html`
   - View all registrations
   - Process lost QR
   - Generate reports

### Browser DevTools
```javascript
// Check localStorage data
localStorage.getItem('warkariUsers')

// Monitor network requests
// Check Console for errors
```

---

## 📊 Data Management

### Local Storage (Development)
```javascript
// View all registered users
JSON.parse(localStorage.getItem('warkariUsers'))

// Clear all data
localStorage.clear()
```

### Production Deployment

#### Database Setup
```bash
# Use provided schema.sql
mysql -u root -p warkari_portal < database/schema.sql
```

#### Environment Variables
```
NODE_ENV=production
PORT=5000
JWT_SECRET=[strong-random-key]
DB_HOST=db-server.com
DB_USER=app_user
DB_PASSWORD=[secure-password]
DB_NAME=warkari_portal
SMS_API_KEY=[twilio-key]
EMAIL_API_KEY=[sendgrid-key]
```

---

## 🚀 Deployment Guide

### Frontend Hosting
- **GitHub Pages:** Push to gh-pages branch
- **Netlify:** Connect repository, auto-deploy
- **Vercel:** Similar to Netlify
- **AWS S3 + CloudFront:** For production scale

### Backend Deployment
- **Heroku:** `git push heroku main`
- **AWS EC2:** Node.js + Nginx + PM2
- **Railway/Render:** Managed hosting
- **Docker:** Containerized deployment

### HTTPS Requirements
```bash
# Frontend (camera access requires HTTPS)
# Use Let's Encrypt for free SSL certificates

# Nginx config example
server {
    listen 443 ssl;
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    root /var/www/warkari-portal;
    location / { try_files $uri /index.html; }
}
```

---

## 📞 Communication & Alerts

### Notification Types
1. **Transaction Alerts** - SMS to family number
2. **Security Alerts** - Failed PIN, QR disabled
3. **Daily Summary** - End of day report
4. **Onboarding Emails** - Registration confirmation

### Integration Points

#### SMS Gateway (Twilio)
```javascript
// Example: Send transaction alert
sendSMS(user.familyPhone, `Transaction: ₹${amount} at ${vendor}`);
```

#### Email Service (SendGrid)
```javascript
// Send registration confirmation
sendEmail(user.familyEmail, registrationDetails);
```

---

## 🐛 Troubleshooting

### Camera Issues
- **Problem:** Camera permission denied
- **Solution:** Check browser permissions, use HTTPS, try different browser

### QR Code Not Scanning
- **Problem:** QR scanner doesn't recognize code
- **Solution:** Ensure good lighting, adjust camera angle, print QR code clearly

### PIN Errors
- **Problem:** PIN keeps failing
- **Solution:** Ensure correct PIN (4-6 digits), no spaces, try resetting

### Storage Issues
- **Problem:** Data lost after refresh
- **Solution:** Check localStorage enabled, use secure HTTPS in production

### Backend Connection
- **Problem:** API endpoints not responding
- **Solution:** Ensure backend running on port 5000, check CORS headers

---

## 🔄 Workflow Diagram

```
┌─────────────────────────────────────────────────────────┐
│                    WARKARI FLOW                          │
└─────────────────────────────────────────────────────────┘
                           
Family Registers (index.html)
    ↓
  [Step 1-5 Form]
    ↓
Face Captured + QR Generated
    ↓
Registration ID: WRI-XXXX-XXXX
    ↓
Wristband Issued at Distribution
    ↓
Face Verification by Admin
    ↓
PIN Provided to Warkari
    ↓
Wari Journey Begins!
    ↓
Vendor Scans QR (scanner.html)
    ↓
Warkari Enters PIN
    ↓
View Documents OR Transfer Money
    ↓
Instant SMS Alert to Family
    ↓
Transaction Recorded
    ↓
Wari Ends
    ↓
Remaining Balance Auto-Refunded
    ↓
Profile & Documents Auto-Deleted

[SECURITY PATH - Lost Band]
    ↓
Family Reports to Volunteer
    ↓
Admin Disables Old QR
    ↓
New QR Generated
    ↓
New Wristband Printed
    ↓
Issued with Face Re-verification
```

---

## 📈 Scalability Considerations

### Current Capacity (Local Storage)
- ~1000 registrations before slowdown
- Suitable for single Wari (2-3 months)

### Production Scale (Database)
- MySQL: Millions of transactions/users
- Sharding by date for transaction tables
- Caching layer (Redis) for frequent queries
- CDN for static assets

### Performance Optimization
```javascript
// Indexed queries
SELECT * FROM users WHERE registration_id = ? (Indexed)

// Connection pooling
pool.getConnection() 

// Batch processing
INSERT INTO transactions VALUES (...), (...), (...)
```

---

## 🔒 Compliance & Security

### Data Privacy
- GDPR compliant data handling
- Personal data encrypted at rest
- Secure deletion post-Wari
- No data sharing without consent

### PCI DSS (Payment Card Industry)
- No credit card storage
- PIN never transmitted in plaintext
- Secure transaction logging

### Audit Trail
- All admin actions logged
- Timestamps on all records
- Traceable for compliance

---

## 📝 Configuration Files

### .env (Backend)
```
APP_ENV=development
PORT=5000
JWT_SECRET=your-secret-key
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=password
DB_NAME=warkari_portal
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
SENDGRID_API_KEY=...
UPLOAD_DIR=./uploads
```

---

## 🎓 Learning Resources

### Technologies Used
- **Frontend:** HTML5, CSS3, JavaScript (Vanilla)
- **Backend:** Node.js, Express.js
- **Database:** MySQL
- **QR Code:** QRCode.js library
- **Camera API:** WebRTC getUserMedia

### Key Libraries
- `qrcode` - QR generation
- `jsQR` - QR detection
- `jsonwebtoken` - JWT auth
- `bcryptjs` - Password hashing
- `multer` - File uploads
- `cors` - Cross-Origin requests

---

## 🤝 Contributing

### Development Workflow
1. Create feature branch
2. Make changes
3. Test locally
4. Submit PR with description

### Code Standards
- Comment complex logic
- Follow naming conventions
- Mobile-first responsive design
- Accessibility (WCAG 2.1)

---

## 📄 License

MIT License - Free for educational and commercial use

---

## 📞 Support & Contact

For issues, questions, or suggestions:
- Email: support@warkari-portal.com
- GitHub Issues: [Repository URL]
- Emergency Hotline: Contact admin dashboard

---

## 🙏 Acknowledgments

Inspired by the centuries-old Wari pilgrimage tradition and designed to preserve its spiritual essence while adding modern safety and security features.

**"Walk with Faith. Pay with Trust."**

---

**Last Updated:** August 2026  
**Version:** 1.0.0  
**Status:** Production Ready ✅
