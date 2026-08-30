# QUICK START - VENDOR DASHBOARD CAMERA & QR LOOKUP

## 🚀 How to Test the New Features

### Test Scenario 1: Scan QR Code Using Camera

**Prerequisites:**
- Warkari must be registered (creates QR code automatically)
- Vendor must be logged in
- Device must have camera access

**Steps:**
1. Go to vendor dashboard after login
2. Scroll to "📹 Scan Warkari QR Code" section
3. Click "📷 Start Camera" button
4. Allow camera access when browser asks
5. Point camera at warkari's QR code
6. System automatically detects and displays warkari info
7. Review warkari details (Name, Balance, Credit)
8. Click "💳 Process Transaction"

**Expected Result:** ✅ Warkari found, details displayed

---

### Test Scenario 2: Enter QR ID Manually

**When to use:** Camera not available, QR code not scannable, or just prefer typing

**Steps:**
1. In "Scan Warkari QR Code" section
2. Find manual entry field: "Enter Warkari QR ID Manually:"
3. Type warkari's registration ID (e.g., WRI-12345678)
4. Click "🔍 Lookup Warkari"
5. System searches and displays warkari details
6. Click "💳 Process Transaction"

**Expected Result:** ✅ Warkari found by ID, details displayed

---

### Test Scenario 3: Complete Transaction Flow

**Prerequisites:**
- Warkari looked up (either by camera or manual entry)
- Warkari details displayed with "Process Transaction" button

**Steps:**
1. After warkari is found, click "💳 Process Transaction"
2. Browser prompts: "Enter Transaction Amount (₹)"
3. Type amount (e.g., 5000)
4. System checks balance:
   - ✅ If balance sufficient: Proceed to PIN
   - ❌ If balance insufficient: Show error, try smaller amount
5. Browser prompts: "🔐 Enter Warkari PIN:"
6. Type warkari's transaction PIN (e.g., 1234)
7. System verifies PIN:
   - ✅ If PIN correct: Process transaction
   - ❌ If PIN wrong: Show error, allow retry
8. Success message appears:
   ```
   ✅ Transaction Successful!
   💳 Amount: ₹5000
   👤 Warkari: John Pilgrim
   Thank you for the transaction!
   ```

**Expected Result:** ✅ Transaction recorded and dashboard updated

---

### Test Scenario 4: Camera Not Available (Fallback)

**When to use:** No camera device or permission denied

**Steps:**
1. Click "📷 Start Camera"
2. Deny camera permission if browser asks
3. System tries alternative cameras (3 attempts)
4. If all fail: Shows helpful error message
5. Camera button becomes disabled with error explanation
6. Manual entry field is ready to use
7. Enter warkari QR ID and proceed normally

**Expected Result:** ✅ Manual entry works as fallback

---

### Test Scenario 5: Warkari Not Found

**When this happens:**
- Entered registration ID doesn't match any warkari
- Warkari hasn't been registered yet
- Wrong registration ID format used

**Steps:**
1. Enter invalid or non-existent ID
2. Click "🔍 Lookup Warkari"
3. Red error box appears: "❌ Not Found: Warkari with ID [ID] not found"
4. Clear field and try again with correct ID

**Expected Result:** ✅ Error message shows, can retry

---

### Test Scenario 6: Verify Transaction in Dashboard

**After processing a transaction:**

**Steps:**
1. Dashboard refreshes automatically
2. Check top stats cards:
   - "Today's Sales" should increase by transaction amount
   - "Transactions" count should increase by 1
3. Scroll to "💳 Today's Transactions" section
4. New transaction appears with:
   - Warkari name
   - Registration ID
   - Amount
   - Timestamp
   - ✓ Status: Completed

**Expected Result:** ✅ Transaction appears in dashboard history

---

## 📋 Test Data

### Sample Warkari Registration Data

```
Warkari Name: John Pilgrim
Phone: 9876543210
Email: john@example.com
Total Amount: ₹50,000
PIN: 1234
Registration ID: WRI-12345678 (auto-generated)
QR Code: WRI-12345678|ABC-XYZ-123|warkari (auto-generated)
```

### Sample Vendor Login Data

```
Vendor Name: Tea Shop Owner
Shop Name: John's Tea Shop
Phone: 9887654321
Email: vendor@example.com
PIN: 9012
Vendor ID: Generated at registration
```

---

## ✅ Verification Checklist

### Camera Functionality
- [ ] Camera opens when "Start Camera" clicked
- [ ] Camera closes when "Stop Camera" clicked
- [ ] Manual entry field shows placeholder text
- [ ] Can type in manual entry field
- [ ] Enter key works in manual entry

### QR Lookup
- [ ] Valid registrationId finds warkari
- [ ] Invalid ID shows error message
- [ ] Warkari details display when found:
  - [ ] Name shows correctly
  - [ ] Registration ID shows
  - [ ] Total Credit shows correct amount
  - [ ] Available Balance calculated correctly
  - [ ] Phone shows if available
  - [ ] Status shows (Active/Disabled)

### Transaction Processing
- [ ] Amount entry works
- [ ] Negative amounts rejected
- [ ] Balance check prevents overspend
- [ ] PIN verification works
- [ ] Wrong PIN shows error
- [ ] Correct PIN processes transaction

### Data Persistence
- [ ] Transaction appears in warkari's history
- [ ] Transaction appears in vendor's history
- [ ] Vendor's total sales updates
- [ ] Warkari's amount spent updates
- [ ] Balance recalculates correctly

### Dashboard Updates
- [ ] Today's Sales updates
- [ ] Transaction Count updates
- [ ] Transaction appears in list
- [ ] All existing features still work

---

## 🐛 Troubleshooting

### Camera Won't Open
**Problem:** "Start Camera" doesn't open camera
**Solutions:**
1. Check browser camera permissions (Settings → Privacy)
2. Grant camera access when browser asks
3. Try different browser
4. Use manual QR entry instead

### Camera Opens but No QR Detected
**Problem:** Camera shows video but doesn't detect QR
**Solutions:**
1. Ensure QR code is clearly visible
2. Try closer to camera
3. Improve lighting
4. Use manual entry instead

### "Warkari Not Found" Error
**Problem:** Entered ID but system can't find warkari
**Solutions:**
1. Check warkari has been registered
2. Verify registration ID is correct
3. Try empty spaces in ID
4. Use alternative field (phone, email if available)

### PIN Verification Fails
**Problem:** Correct PIN rejected, "Incorrect PIN"
**Solutions:**
1. Verify PIN hasn't been changed
2. Check PIN doesn't have leading zeros
3. Ensure no extra spaces
4. Confirm warkari PIN, not family/vendor PIN

### Transaction Not Appearing
**Problem:** Transaction processed but not showing
**Solutions:**
1. Refresh dashboard (click "🔄 Refresh Data" button)
2. Reload page (F5)
3. Check browser console for errors (F12)
4. Verify vendor registered correctly

---

## 📊 Expected Results

### After Successful Scan & Transaction

**Vendor Dashboard Should Show:**
```
Today's Sales: +₹5000 (from ₹0)
Transactions: 1 (from 0)
Unique Pilgrims: 1
Average Sale: ₹5000

Today's Transactions:
  John Pilgrim  (WRI-12345678)
  ✓ Completed
  ₹5000
  [timestamp]

Settlement Details:
  Total Credits: ₹5000
  Commission (2%): ₹100
  Pending Settlement: ₹4900
```

**Warkari Dashboard Should Show:**
```
Available Balance: ₹45,000 (from ₹50,000)
Total Spent: ₹5,000 (from ₹0)
Recent Transactions: 1
  John's Tea Shop  ₹5000
  [timestamp]
```

---

## 🎯 Success Criteria

✅ **All tests pass if:**
1. Camera opens and scans QR codes
2. Manual entry finds warkaris
3. Warkari details display correctly
4. Balance is calculated correctly
5. PIN verification works
6. Transactions are recorded
7. Dashboard updates after transaction
8. Existing features still work
9. No JavaScript errors in console
10. UI is user-friendly and responsive

---

## 📞 Support

**If tests fail:**
1. Check browser console for errors (F12 → Console)
2. Verify warkari is registered
3. Check localStorage has data (F12 → Application → LocalStorage)
4. Try clearing browser cache
5. Try different browser

**Data Location in Browser:**
- Press F12 → Application → LocalStorage
- Look for: `warkariUsers`, `vendorUsers`
- Should contain registered user data

---

## Summary

**Camera & QR Lookup Features:**
✅ Working on vendor dashboard
✅ No need to go to separate scanner.html
✅ Automatic QR detection
✅ Manual fallback available
✅ Proper warkari lookup
✅ Transaction processing complete
✅ All data persisted correctly

**Ready to test! Follow scenarios above to verify everything works.**
