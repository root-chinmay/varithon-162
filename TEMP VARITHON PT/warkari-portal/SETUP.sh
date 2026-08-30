#!/bin/bash
# ============================================
# Warkari Safety Portal - Setup Script
# Quick installation and setup guide
# ============================================

echo "════════════════════════════════════════════════"
echo "  🙏 Warkari Safety Portal - Setup Script"
echo "════════════════════════════════════════════════"
echo ""

# Check Node.js installation
echo "Checking prerequisites..."
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js v14 or higher"
    echo "Visit: https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js v$(node -v) detected"
echo "✅ npm v$(npm -v) detected"
echo ""

# Frontend setup
echo "════════════════════════════════════════════════"
echo "📱 FRONTEND SETUP"
echo "════════════════════════════════════════════════"
echo ""
echo "The frontend is browser-based and requires no installation!"
echo ""
echo "To start using:"
echo "  1. Open 'frontend/index.html' in your web browser"
echo "  2. Or run: python -m http.server 8000"
echo "  3. OR use: npx serve frontend"
echo ""

# Backend setup
echo "════════════════════════════════════════════════"
echo "🖥️  BACKEND SETUP"
echo "════════════════════════════════════════════════"
echo ""

# Check if .env exists
if [ ! -f "backend/.env" ]; then
    echo "Creating .env file..."
    cat > backend/.env << EOF
# Environment Configuration
APP_ENV=development
PORT=5000
JWT_SECRET=warkari-safety-portal-secret-key-2024
DB_PROVIDER=localStorage

# For MySQL (optional)
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=password
DB_NAME=warkari_portal

# For file uploads
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760

# For SMS notifications (optional)
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=

# For Email notifications (optional)
SENDGRID_API_KEY=

# CORS settings
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:8000,https://your-domain.com

# Logging
LOG_LEVEL=debug
LOG_FILE=./logs/app.log
EOF
    echo "✅ .env file created at backend/.env"
else
    echo "✅ .env file already exists"
fi

echo ""
echo "Installing backend dependencies..."
cd backend
npm install
cd ..
echo "✅ Dependencies installed"
echo ""

# Database setup
echo "════════════════════════════════════════════════"
echo "💾 DATABASE SETUP (Optional)"
echo "════════════════════════════════════════════════"
echo ""
echo "For development, the system uses localStorage (browser storage)"
echo "This is sufficient for testing and demonstrations."
echo ""
echo "For production deployment with MySQL:"
echo "  1. Create database: mysql -u root -p < database/schema.sql"
echo "  2. Update .env with database credentials"
echo "  3. Backend will auto-connect and sync"
echo ""

# Project structure
echo "════════════════════════════════════════════════"
echo "📁 PROJECT STRUCTURE"
echo "════════════════════════════════════════════════"
echo ""
cat << 'EOF'
warkari-portal/
├── frontend/
│   ├── index.html          ← Start here: Registration page
│   ├── scanner.html        ← QR Scanner & Payments
│   ├── admin.html          ← Admin Dashboard
│   ├── styles.css
│   ├── script.js
│   ├── scanner-script.js
│   └── admin-script.js
│
├── backend/
│   ├── server.js           ← Node.js Express server
│   ├── package.json
│   └── .env               ← Configuration file
│
├── database/
│   └── schema.sql         ← MySQL database schema
│
└── README.md              ← Full documentation
EOF
echo ""

# Quick start
echo "════════════════════════════════════════════════"
echo "🚀 QUICK START"
echo "════════════════════════════════════════════════"
echo ""

# Check OS
if [[ "$OSTYPE" == "msys" || "$OSTYPE" == "cygwin" ]]; then
    # Windows
    echo "📋 For Windows Users:"
    echo ""
    echo "Option 1 - Run with Python (if installed):"
    echo "  cd frontend"
    echo "  python -m http.server 8000"
    echo ""
    echo "Option 2 - Run with Node.js:"
    echo "  npx serve frontend"
    echo ""
    echo "Option 3 - Backend server:"
    echo "  cd backend"
    echo "  npm run dev"
    echo ""
else
    # macOS/Linux
    echo "📋 For macOS/Linux Users:"
    echo ""
    echo "Option 1 - Run with Python (if installed):"
    echo "  cd frontend && python -m http.server 8000"
    echo ""
    echo "Option 2 - Run with Node.js:"
    echo "  npx serve frontend"
    echo ""
    echo "Option 3 - Backend server:"
    echo "  cd backend && npm run dev"
    echo ""
fi

echo "════════════════════════════════════════════════"
echo "📖 USAGE GUIDE"
echo "════════════════════════════════════════════════"
echo ""
cat << 'EOF'
1️⃣  REGISTRATION (Family helps Warkari register)
   - Open frontend/index.html
   - Fill 5-step registration form
   - Upload documents
   - Set PIN and funds
   - Capture face photo
   - Generate QR code
   - Download QR for wristband printing

2️⃣  QR SCANNING (Vendor or Warkari scans band)
   - Open frontend/scanner.html
   - Scan QR code from wristband
   - OR manually enter Registration ID
   - Enter PIN for verification
   - Choose: View Documents OR Transfer Money
   - Complete transaction
   - SMS alert sent to family

3️⃣  ADMIN DASHBOARD (Volunteers & staff)
   - Open frontend/admin.html
   - View all registrations
   - Manage security alerts
   - Process lost QR replacements
   - Verify faces at distribution
   - Generate reports
   - Export data

4️⃣  BACKEND API (For production)
   - Run: npm run dev (in backend folder)
   - Server starts at http://localhost:5000
   - Use endpoints for custom integration
EOF

echo ""
echo "════════════════════════════════════════════════"
echo "🔐 TEST CREDENTIALS"
echo "════════════════════════════════════════════════"
echo ""
echo "Admin Login:"
echo "  Email: admin@warkari.com"
echo "  Password: admin123"
echo ""
echo "(For production, change these immediately!)"
echo ""

echo "════════════════════════════════════════════════"
echo "✅ SETUP COMPLETE!"
echo "════════════════════════════════════════════════"
echo ""
echo "🎉 You're ready to use the Warkari Safety Portal!"
echo ""
echo "📝 Read full documentation: README.md"
echo "🌐 Browser required: Chrome, Firefox, Edge, Safari"
echo "📷 Camera access: Required for face capture (uses WebRTC)"
echo ""
echo "For help, refer to the Troubleshooting section in README.md"
echo ""
echo "Happy Journey! 🙏"
echo ""
