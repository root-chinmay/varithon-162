# WARKARI SAFETY PORTAL - ROLE INTEGRATION ARCHITECTURE
## Complete Role-Based Data Access System

---

## 1. OVERVIEW

The Warkari Safety Portal now features complete role-based integration where:
- **Warkaris** (pilgrims) register with QR codes and credit amounts
- **Vendors** can scan warkari QRs to process transactions
- **Families** can monitor linked warkaris
- **Volunteers/Police** can access data based on their role
- **Admins** have full system access

---

## 2. ROLE HIERARCHY & PERMISSIONS

### Data Access Matrix
```
┌─────────┬─────────┬────────┬──────────┬───────────┬────────┐
│ Role    │ Warkari │ Family │ Vendor   │ Volunteer │ Police │
├─────────┼─────────┼────────┼──────────┼───────────┼────────┤
│ Warkari │    ✓    │         │          │           │        │
│ Family  │    ✓    │    ✓    │          │           │        │
│ Vendor  │    ✓    │         │    ✓     │           │        │
│ Admin   │    ✓    │    ✓    │    ✓     │     ✓     │   ✓    │
│ Police  │    ✓    │    ✓    │    ✓     │     ✓     │   ✓    │
└─────────┴─────────┴────────┴──────────┴───────────┴────────┘

✓ = Can access role data
```

### Storage Keys
Each role has a dedicated localStorage key:
- `warkariUsers` - All warkari registrations
- `familyUsers` - Family head registrations with linked warkaris
- `vendorUsers` - Merchant/vendor data
- `adminUsers` - Admin accounts
- `volunteerUsers` - Volunteer information
- `policeUsers` - Police personnel data

---

## 3. REGISTRATION & DATA STORAGE

### Warkari Registration
```javascript
registerUser('warkari', {
    warkariName: 'John Pilgrim',
    phone: '9876543210',
    email: 'john@example.com',
    totalAmount: 50000,      // Amount credited for purchases
    familyPhone: '9988776655', // Links to family
    pin: '1234'              // 4-6 digit PIN for transactions
});
```

**Generated Data:**
- Unique `id`: Auto-generated unique identifier
- Unique `registrationId`: Portal-specific registration ID (WRI-XXXXXXXX)
- Unique `qrCode`: Format = `registrationId|userId|warkari`
- `totalAmount`: Pilgrim's credit limit
- `transactions`: Array for tracking payments
- `familyId`: Auto-linked if family phone matches

### Family Registration
```javascript
registerUser('family', {
    fullName: 'Family Head Name',
    phone: '9988776655',
    email: 'family@example.com',
    pin: '5678'
});
```

**Generated Data:**
- `linkedWarkaris`: Array of warkari IDs/registrationIds linked to this family
- Automatically populated when warkaris register with matching `familyPhone`

### Vendor Registration
```javascript
registerUser('vendor', {
    shopName: 'Tea Shop',
    vendorType: 'food',      // food, retail, service, etc
    phone: '9887654321',
    pin: '9012'
});
```

**Generated Data:**
- `transactions`: Array of sales/transactions
- `totalSales`: Accumulated vendor sales
- `vendorType`: Categorization for reporting

---

## 4. CROSS-ROLE DATA ACCESS

### Function: `getUserByIdAcrossRoles(searchId, userRole)`

Searches for a user across roles based on current user's permissions.

**Example - Vendor scanning warkari QR:**
```javascript
// Vendor scans: "WRI-12345678|ABC-XYZ|warkari"
const warkari = getUserByIdAcrossRoles('WRI-12345678', 'vendor');
// Returns: { id, registrationId, warkariName, totalAmount, ... sourceRole: 'warkari' }
```

**Example - Admin accessing all data:**
```javascript
const user = getUserByIdAcrossRoles('any-id', 'admin');
// Can return from: warkari, family, vendor, volunteer, or police
```

### Function: `findUserAcrossRoles(searchId)` (Scanner)

In scanner-script.js, uses session-stored userRole to determine access:

```javascript
// Scanner auto-loads current user's role
const currentRole = scannerState.currentUserRole; // From sessionStorage
const user = findUserAcrossRoles(registrationId);
// Returns user object based on permissions
```

**Search Fields:**
- `id` - Unique system ID
- `registrationId` - Portal registration ID
- `qrCode` - Complete QR data
- `email` - Email address
- `phone`/`mobile` - Phone number
- `userId` - Alternative ID field

---

## 5. FAMILY-WARKARI LINKING

### Auto-Linking During Registration

When a **warkari registers** with a `familyPhone`:
```javascript
registerUser('warkari', {
    warkariName: 'John',
    familyPhone: '9988776655', // Matches family phone
    ...
});
// System auto-finds family with matching phone
// Automatically calls linkFamilyToWarkari()
```

### Manual Linking

```javascript
linkFamilyToWarkari(
    familyId,      // Family's ID or registrationId
    warkariId,     // Warkari's ID or registrationId
    familyPhone    // Optional: family's phone
);
```

**What it does:**
- Adds warkariId to family's `linkedWarkaris` array
- Sets warkari's `familyId` and `familyPhone` if not already set
- Saves both records to localStorage

### Family Dashboard Access

Family members can:
1. View all linked warkaris via `linkedWarkaris` array
2. See warkaris matching their `phone` (fallback)
3. Monitor transactions from linked warkaris
4. Receive security alerts for linked warkaris

---

## 6. VENDOR WORKFLOW

### Vendor Login
```javascript
// Vendor logs in with ID/Phone and PIN
const vendor = findUserByIdAndPin('vendor', vendorId, pin);
// Session set: userRole = 'vendor', userId = vendor.id
```

### Vendor Scans Warkari QR

**Flow:**
1. Vendor app loads with `scanner.html`
2. User clicks "Start Camera"
3. Camera captures QR: `WRI-12345678|ABC-XYZ|warkari`
4. Scanner calls `handleManualEntry('WRI-12345678')`
5. `findUserAcrossRoles()` searches using vendor's permissions
6. Returns warkari data:
   ```javascript
   {
       id: 'ABC-XYZ',
       registrationId: 'WRI-12345678',
       warkariName: 'John Pilgrim',
       totalAmount: 50000,
       phone: '9876543210',
       qrCode: 'WRI-12345678|ABC-XYZ|warkari',
       sourceRole: 'warkari'
   }
   ```
7. Display warkari info with transaction form
8. Enter amount and PIN for verification
9. Process payment and record transaction

### Vendor Dashboard

Vendor can view:
- Today's sales (from `todayTransactions`)
- All linked warkaris with available balance
- Transaction history with warkari details
- Commission calculations

Data loaded via:
```javascript
const allWarkaris = JSON.parse(localStorage.getItem('warkariUsers') || '[]');
vendorState.transactions = [];

allWarkaris.forEach(warkari => {
    warkari.transactions.forEach(txn => {
        vendorState.transactions.push({
            ...txn,
            warkariName: warkari.warkariName,
            registrationId: warkari.registrationId,
            availableBalance: calculateBalance(warkari)
        });
    });
});
```

---

## 7. CAMERA FALLBACK SYSTEM

### Camera Error Handling

If camera fails, user sees:
```
❌ Camera access denied - Please allow camera permission
📝 Manual Entry: Go to browser settings and enable camera access
```

**Fallback Chain:**
1. Try environment camera (back camera)
2. Try any camera without facingMode preference
3. Try user camera (front camera)
4. Show manual entry option with helpful message

### Manual QR Entry

Users can enter `registrationId` directly:
```
Enter QR ID: WRI-12345678
[Enter] or [Search Button]
```

System searches for user with any matching field.

---

## 8. SESSION MANAGEMENT

### Session Creation

After successful login:
```javascript
createSession(role, userId, userName);
// Stores in sessionStorage:
// - userRole: 'vendor' | 'warkari' | 'family' | etc.
// - userId: User's ID/registrationId
// - userName: User's display name
// - loginTime: ISO timestamp
```

### Session Validation

On each dashboard load:
```javascript
const session = getActiveSession();
const valid = isSessionValid(120); // 120 min timeout

if (!valid) {
    // Redirect to login.html
}
```

### Cross-Role Authentication

Each role has dedicated login:
- Warkari: `/warkari-registration.html?role=warkari`
- Family: `/family-registration.html?role=family`
- Vendor: `/vendor-registration.html?role=vendor`

---

## 9. PIN VERIFICATION FLOW

### Transaction PIN

When accessing warkari data via scanner:
```javascript
// 1. Find warkari
const warkari = findUserAcrossRoles(registrationId);

// 2. Request PIN
showPinVerificationScreen(warkari);

// 3. Verify PIN
verifyPin() {
    if (userPin === warkari.transactionPin) {
        // Proceed with transaction
        scannerState.pinVerified = true;
    } else {
        attempt++;
        if (attempt >= 3) {
            // Disable QR and send security alert
        }
    }
}
```

---

## 10. MODAL SCROLL-LOCK

Payment confirmation modals now prevent background scroll:

```javascript
// When showing payment modal
showPaymentConfirmationModal(amount, vendor) {
    // ...
    document.body.classList.add('modal-open');
    // CSS: body.modal-open { overflow: hidden; }
}

// When closing modal
closePaymentModal() {
    // ...
    document.body.classList.remove('modal-open');
}
```

---

## 11. TESTING

### Run Integration Tests

In browser console:
```javascript
// Load test file
<script src="integration-test.js"></script>

// Or run individual tests
test('Vendor can lookup warkari', () => {
    const warkari = getUserByIdAcrossRoles('WRI-12345678', 'vendor');
    assert(warkari !== null, 'Should find warkari');
});

// View results
console.log(window.integrationTestResults);
```

### Test Coverage

- ✅ User registration (all 6 roles)
- ✅ Cross-role lookup
- ✅ Family-warkari linking
- ✅ Login & session management
- ✅ Dashboard data loading
- ✅ Data integrity & uniqueness

---

## 12. COMMON WORKFLOWS

### Workflow 1: Register Warkari → Vendor Processes Payment

```
1. Warkari registers at warkari-registration.html
   Output: Warkari in warkariUsers with QR code
   
2. Warkari receives QR (registrationId or full QR)
   
3. Vendor logs in at vendor-registration.html
   Output: Session with userRole='vendor'
   
4. Vendor opens scanner.html
   
5. Vendor scans warkari QR
   - Scanner calls findUserAcrossRoles(registrationId)
   - For role='vendor', searches only warkariUsers
   - Returns warkari object
   
6. Vendor enters amount and warkari PIN
   
7. Vendor confirms payment
   - Transaction recorded in warkari.transactions array
   - Vendor sees transaction in dashboard
   - Warkari sees transaction updated
```

### Workflow 2: Family Monitors Linked Warkaris

```
1. Warkari registers with familyPhone: '9988776655'
   
2. Family registers with same phone: '9988776655'
   
3. registerUser() auto-links them
   - Warkari.familyId = familyId
   - Family.linkedWarkaris.push(warkariId)
   
4. Family logs in, opens family-dashboard.html
   
5. Dashboard loads:
   - Searches familyUsers for matching phone
   - Gets linked warkaris from linkedWarkaris array
   - Displays all linked warkaris
   - Shows total credit, spent, alerts
   
6. Family can monitor:
   - Each warkari's balance
   - Transaction history
   - Security alerts
   - Daily limits
```

### Workflow 3: Volunteer Access

```
1. Volunteer logs in (if implemented)
   
2. On scanner.html, can:
   - Scan any warkari QR
   - Access warkari/family/vendor data (search-only)
   - Not process transactions
   
3. Can monitor:
   - Suspicious transactions
   - Disabled QRs
   - Alert history
```

---

## 13. TROUBLESHOOTING

### Issue: Camera says "failed to open"

**Solution:**
- Check browser permissions for camera
- Try manual QR entry (registrationId)
- Ensure HTTPS if on secure domain
- Try device's native QR scanner app

### Issue: Vendor can't find warkari QR

**Possible Causes:**
1. Wrong registrationId entered
   - Solution: Check warkari's registration ID format
   
2. Warkari not in warkariUsers
   - Solution: Verify warkari registration completed
   
3. QR format incorrect
   - Solution: Use registrationId, not full QR initially

### Issue: Family-warkari link not appearing

**Possible Causes:**
1. Phone numbers don't match exactly
   - Solution: Ensure both have same phone field
   
2. Registration happened in wrong order
   - Solution: Re-register family with correct phone

### Issue: Sessions expiring

**Possible Causes:**
1. 120-minute timeout
   - Solution: Re-login to refresh session
   
2. Browser closed
   - Solution: SessionStorage cleared, re-login required

---

## 14. DATABASE STRUCTURE (localStorage)

```json
{
  "warkariUsers": [
    {
      "id": "ABC-XYZ-123",
      "registrationId": "WRI-12345678",
      "qrCode": "WRI-12345678|ABC-XYZ-123|warkari",
      "name": "John Pilgrim",
      "warkariName": "John Pilgrim",
      "email": "john@example.com",
      "phone": "9876543210",
      "totalAmount": 50000,
      "amountSpent": 15000,
      "familyId": "FAM-XYZ-456",
      "familyPhone": "9988776655",
      "transactions": [
        { "id": "TXN-001", "amount": 5000, "vendor": "Shop1", "timestamp": "2024-08-28T10:30:00Z" }
      ],
      "transactionPin": "1234",
      "registrationDate": "2024-08-28T00:00:00Z",
      "role": "warkari"
    }
  ],
  "familyUsers": [
    {
      "id": "FAM-XYZ-456",
      "registrationId": "FAM-87654321",
      "name": "Family Head",
      "phone": "9988776655",
      "email": "family@example.com",
      "linkedWarkaris": ["ABC-XYZ-123"],
      "pin": "5678",
      "registrationDate": "2024-08-28T00:00:00Z",
      "role": "family"
    }
  ],
  "vendorUsers": [
    {
      "id": "VEN-ABC-789",
      "registrationId": "VEN-11111111",
      "name": "Tea Shop Owner",
      "shopName": "John's Tea Shop",
      "phone": "9887654321",
      "vendorType": "food",
      "totalSales": 45000,
      "transactions": [],
      "pin": "9012",
      "registrationDate": "2024-08-28T00:00:00Z",
      "role": "vendor"
    }
  ]
}
```

---

## 15. KEY HELPER FUNCTIONS

### In login-script.js

```javascript
// Register user with auto-linking
registerUser(role, userData)

// Get user across roles
getUserByIdAcrossRoles(searchId, userRole)

// Link family to warkari
linkFamilyToWarkari(familyId, warkariId, familyPhone)

// Login verification
findUserByIdAndPin(role, userId, pin)

// Get storage key for role
getRoleStorageKey(role)
```

### In scanner-script.js

```javascript
// Load all user data across roles
loadCrossRoleUserData()

// Find user based on current role's permissions
findUserAcrossRoles(searchId)

// Handle QR code scan
handleManualEntry(regId)

// Camera error handling
handleCameraError(error)

// Modal scroll-lock
document.body.classList.add('modal-open')
document.body.classList.remove('modal-open')
```

---

## 16. NEXT STEPS

### Recommended Enhancements

1. **SMS Notifications**
   - Send QR to warkari at registration
   - Alert family on transactions
   - Notify volunteer of flags

2. **QR Code Printing**
   - Generate printable QR for warkaris
   - Include registrationId and contact info

3. **Backup Identification**
   - Support ID photo verification
   - Face recognition optional

4. **Real-Time Sync**
   - Replace localStorage with backend API
   - Real-time transaction updates
   - Cloud backup of data

5. **Advanced Reporting**
   - Family spending patterns
   - Vendor analytics
   - Security threat detection

---

## SUMMARY

The Warkari Safety Portal now features:
✅ Complete 6-role system with permission-based access
✅ Cross-role data lookup supporting vendor QR scanning
✅ Automatic family-warkari linking via phone matching
✅ Robust camera support with manual fallback
✅ Session-based authentication with 120-minute timeout
✅ PIN-protected transactions
✅ Modal scroll-lock for better UX
✅ Comprehensive integration testing framework
✅ localStorage-based data persistence

**All roles now seamlessly integrated for a unified pilgrim safety platform.**
