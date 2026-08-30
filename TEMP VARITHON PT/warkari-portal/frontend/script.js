// ============================================
// WARKARI SAFETY PORTAL - MAIN SCRIPT
// ============================================

// Global state management
const appState = {
    currentStep: 1,
    formData: {},
    cameraStream: null,
    photoData: null,
    registeredUsers: JSON.parse(localStorage.getItem('warkariUsers')) || []
};

// ============ INITIALIZATION ============

document.addEventListener('DOMContentLoaded', function() {
    initializeForm();
    setupEventListeners();
    console.log('Warkari Portal initialized');
});

function initializeForm() {
    const form = document.getElementById('registrationForm');
    form.addEventListener('submit', handleFormSubmit);
    
    // Initialize amount display
    document.getElementById('totalAmount').addEventListener('change', function() {
        document.getElementById('confirmAmount').textContent = this.value || '0';
    });
}

function setupEventListeners() {
    // PIN validation
    document.getElementById('transactionPin').addEventListener('input', function() {
        this.value = this.value.replace(/[^0-9]/g, '').slice(0, 6);
    });

    document.getElementById('confirmPin').addEventListener('input', function() {
        this.value = this.value.replace(/[^0-9]/g, '').slice(0, 6);
    });

    // Phone number validation
    const phoneInputs = document.querySelectorAll('input[type="tel"]');
    phoneInputs.forEach(input => {
        input.addEventListener('input', function() {
            this.value = this.value.replace(/[^0-9]/g, '').slice(0, 10);
        });
    });

    // Setup document upload cards
    document.querySelectorAll('.upload-card input[type="file"]').forEach(input => {
        input.parentElement.addEventListener('click', function() {
            input.click();
        });
        input.addEventListener('change', function(e) {
            e.stopPropagation();
            handleFileSelect(this);
        });
    });
}

// ============ FORM NAVIGATION ============

function nextStep(stepNum) {
    // Validate current step
    if (!validateStep(stepNum)) {
        return;
    }

    // Collect form data
    collectFormData(stepNum);

    // Hide current step
    document.getElementById(`step${stepNum}`).style.display = 'none';

    // Show next step
    const nextStepNum = stepNum + 1;
    document.getElementById(`step${nextStepNum}`).style.display = 'block';
    
    // Update review if on final step
    if (nextStepNum === 5) {
        populateReview();
    }

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function previousStep(stepNum) {
    document.getElementById(`step${stepNum}`).style.display = 'none';
    document.getElementById(`step${stepNum - 1}`).style.display = 'block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ============ VALIDATION ============

function validateStep(stepNum) {
    const step = document.getElementById(`step${stepNum}`);
    const inputs = step.querySelectorAll('input[required], select[required], textarea[required]');
    let isValid = true;

    inputs.forEach(input => {
        if (!input.value.trim()) {
            showError(input, `This field is required`);
            isValid = false;
        } else {
            clearError(input);
        }
    });

    // Additional validation for Step 1 - Phone numbers
    if (stepNum === 1) {
        const warkariPhone = document.getElementById('warkariPhone').value;
        const familyPhone = document.getElementById('familyPhone').value;

        if (warkariPhone.length !== 10) {
            showError(document.getElementById('warkariPhone'), 'Phone number must be 10 digits');
            isValid = false;
        }
        if (familyPhone.length !== 10) {
            showError(document.getElementById('familyPhone'), 'Phone number must be 10 digits');
            isValid = false;
        }
    }

    // Additional validation for Step 2 - Files
    if (stepNum === 2) {
        if (!document.getElementById('idProof').files.length) {
            showError(document.getElementById('idProof'), 'ID Proof is required');
            isValid = false;
        }
        if (!document.getElementById('medicalDetails').files.length) {
            showError(document.getElementById('medicalDetails'), 'Medical Details are required');
            isValid = false;
        }
    }

    // Additional validation for Step 3 - PIN
    if (stepNum === 3) {
        const pin = document.getElementById('transactionPin').value;
        const confirmPin = document.getElementById('confirmPin').value;

        if (pin.length < 4) {
            showError(document.getElementById('transactionPin'), 'PIN must be at least 4 digits');
            isValid = false;
        }
        if (pin !== confirmPin) {
            showError(document.getElementById('confirmPin'), 'PINs do not match');
            isValid = false;
        }
    }

    // Additional validation for Step 4 - Face
    if (stepNum === 4) {
        if (!appState.photoData) {
            alert('Please capture a photo before proceeding');
            isValid = false;
        }
    }

    return isValid;
}

function showError(element, message) {
    let errorDiv = element.nextElementSibling;
    if (!errorDiv || !errorDiv.classList.contains('error-message')) {
        errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        element.parentNode.insertBefore(errorDiv, element.nextSibling);
    }
    errorDiv.textContent = message;
    element.style.borderColor = '#e74c3c';
}

function clearError(element) {
    element.style.borderColor = '';
    const errorDiv = element.nextElementSibling;
    if (errorDiv && errorDiv.classList.contains('error-message')) {
        errorDiv.remove();
    }
}

// ============ FORM DATA COLLECTION ============

function collectFormData(stepNum) {
    const form = document.getElementById('registrationForm');
    const formData = new FormData(form);

    for (let [key, value] of formData.entries()) {
        appState.formData[key] = value;
    }

    // Store uploaded files
    if (stepNum === 2) {
        appState.formData.uploadedFiles = {
            idProof: document.getElementById('idProof').files[0]?.name,
            medicalDetails: document.getElementById('medicalDetails').files[0]?.name,
            additionalDoc: document.getElementById('additionalDoc').files[0]?.name
        };
    }
}

// ============ FACE VERIFICATION ============

async function startCamera() {
    try {
        const constraints = {
            video: {
                facingMode: 'user',
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }
        };

        appState.cameraStream = await navigator.mediaDevices.getUserMedia(constraints);
        const videoElement = document.getElementById('cameraFeed');
        videoElement.srcObject = appState.cameraStream;
        
        document.getElementById('captureBtn').disabled = false;
        document.querySelector('button[onclick="startCamera()"]').textContent = '🎥 Camera Active';
        document.querySelector('button[onclick="startCamera()"]').disabled = true;
    } catch (error) {
        console.error('Camera error:', error);
        alert('Unable to access camera. Please check permissions.');
    }
}

function capturePhoto() {
    const canvas = document.getElementById('captureCanvas');
    const video = document.getElementById('cameraFeed');
    const ctx = canvas.getContext('2d');

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Flip the canvas horizontally (mirror effect)
    ctx.scale(-1, 1);
    ctx.drawImage(video, -canvas.width, 0);

    // Convert to base64
    appState.photoData = canvas.toDataURL('image/jpeg', 0.8);
    document.getElementById('facePhotoData').value = appState.photoData;

    // Show preview
    document.getElementById('previewImage').src = appState.photoData;
    document.getElementById('capturedImage').style.display = 'block';
    document.getElementById('cameraContainer').style.display = 'none';

    // Stop camera
    if (appState.cameraStream) {
        appState.cameraStream.getTracks().forEach(track => track.stop());
    }
}

function resetCapture() {
    appState.photoData = null;
    document.getElementById('facePhotoData').value = '';
    document.getElementById('capturedImage').style.display = 'none';
    document.getElementById('cameraContainer').style.display = 'block';
    document.getElementById('cameraFeed').srcObject = null;
    document.querySelector('button[onclick="startCamera()"]').textContent = '📷 Start Camera';
    document.querySelector('button[onclick="startCamera()"]').disabled = false;
    document.getElementById('captureBtn').disabled = true;
}

// ============ FILE UPLOAD ============

function handleFileSelect(input) {
    const file = input.files[0];
    if (file) {
        const card = input.parentElement;
        card.style.borderColor = 'var(--success-color)';
        
        // Show file name
        const nameSpan = card.querySelector('h4');
        nameSpan.textContent = `✓ ${file.name.substring(0, 20)}...`;
    }
}

// ============ REVIEW & POPULATE ============

function populateReview() {
    const data = appState.formData;

    // Warkari info
    document.getElementById('reviewName').textContent = data.warkariName || 'N/A';
    document.getElementById('reviewAge').textContent = data.warkariAge || 'N/A';
    document.getElementById('reviewPhone').textContent = data.warkariPhone || 'N/A';

    // Family info
    document.getElementById('reviewFamily').textContent = data.familyName || 'N/A';
    document.getElementById('reviewFamilyPhone').textContent = data.familyPhone || 'N/A';
    document.getElementById('reviewEmail').textContent = data.familyEmail || 'N/A';

    // Fund info
    document.getElementById('reviewAmount').textContent = data.totalAmount || '0';
    document.getElementById('reviewDaily').textContent = data.dailyLimit || '0';

    // Documents
    const docsList = document.getElementById('uploadedDocsList');
    docsList.innerHTML = '';
    if (data.uploadedFiles) {
        if (data.uploadedFiles.idProof) {
            docsList.innerHTML += `<li>📋 ${data.uploadedFiles.idProof}</li>`;
        }
        if (data.uploadedFiles.medicalDetails) {
            docsList.innerHTML += `<li>🏥 ${data.uploadedFiles.medicalDetails}</li>`;
        }
        if (data.uploadedFiles.additionalDoc) {
            docsList.innerHTML += `<li>📄 ${data.uploadedFiles.additionalDoc}</li>`;
        }
    }
}

// ============ FORM SUBMISSION ============

function handleFormSubmit(e) {
    e.preventDefault();

    // Collect final data
    collectFormData(5);

    // Validate
    if (!document.getElementById('confirmAll').checked) {
        alert('Please confirm all information before submitting');
        return;
    }

    // Generate registration ID
    const registrationId = 'WRI-' + Date.now().toString().slice(-8) + '-' + Math.random().toString(36).substr(2, 5).toUpperCase();

    // Create user record
    // NOTE: id/phone/mobile/email are added here (mirroring the raw form
    // fields) so that vendor-dashboard.html, access-control.js, and any
    // other page that searches by w.id / w.phone / w.mobile / w.email can
    // find this record. Without these, only an exact registrationId match
    // would work.
    const userRecord = {
        id: registrationId,
        registrationId,
        timestamp: new Date().toISOString(),
        ...appState.formData,
        phone: appState.formData.warkariPhone || '',
        mobile: appState.formData.warkariPhone || '',
        email: appState.formData.familyEmail || '',
        qrCode: `${registrationId}|${registrationId}`,
        qrData: {
            id: registrationId,
            name: appState.formData.warkariName,
            documents: appState.formData.uploadedFiles,
            amount: appState.formData.totalAmount
        }
    };

    // Save to localStorage
    appState.registeredUsers.push(userRecord);
    localStorage.setItem('warkariUsers', JSON.stringify(appState.registeredUsers));

    // Show success modal
    showSuccessModal(registrationId, appState.formData.familyPhone, registrationId);
}

function showSuccessModal(registrationId, alertPhone, qrData) {
    // Hide form
    document.getElementById('registrationForm').style.display = 'none';

    // Show modal
    const modal = document.getElementById('successModal');
    modal.style.display = 'flex';

    // Populate modal
    document.getElementById('regId').textContent = registrationId;
    document.getElementById('alertPhone').textContent = alertPhone;

    // Generate QR code
    generateQRCode(qrData, registrationId);
}

function generateQRCode(data, registrationId) {
    const qrContainer = document.getElementById('qrCodeContainer');
    qrContainer.innerHTML = '';

    // Create QR code with registration ID
    const qrCode = new QRCode(qrContainer, {
        text: `${registrationId}|${data}`,
        width: 250,
        height: 250,
        colorDark: '#2c3e50',
        colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.H
    });

    // Store for download
    appState.qrCodeData = qrCode;
}

function downloadQRCode() {
    const qrCanvas = document.querySelector('#qrCodeContainer canvas');
    const link = document.createElement('a');
    link.href = qrCanvas.toDataURL('image/png');
    link.download = `Warkari-QR-${document.getElementById('regId').textContent}.png`;
    link.click();
}

function printQRCode() {
    const printWindow = window.open('', '', 'height=400,width=600');
    const qrCanvas = document.querySelector('#qrCodeContainer canvas');
    const registrationId = document.getElementById('regId').textContent;
    
    printWindow.document.write(`
        <html>
        <head>
            <title>Warkari QR Code - ${registrationId}</title>
            <style>
                body { text-align: center; font-family: Arial; margin: 40px; }
                h2 { color: #8b6f47; }
                img { max-width: 300px; margin: 20px 0; }
                .details { margin-top: 30px; color: #666; }
            </style>
        </head>
        <body>
            <h2>Warkari Registration QR Code</h2>
            <p>Registration ID: <strong>${registrationId}</strong></p>
            <img src="${qrCanvas.toDataURL('image/png')}" />
            <div class="details">
                <p>This QR code will be printed on the wristband</p>
                <p>Scan to access documents and make payments</p>
            </div>
        </body>
        </html>
    `);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 250);
}

function newRegistration() {
    // Reset form
    document.getElementById('registrationForm').reset();
    document.getElementById('registrationForm').style.display = 'block';
    document.getElementById('successModal').style.display = 'none';
    document.getElementById('step1').style.display = 'block';
    addAllStepsDisplay();

    // Reset state
    appState.formData = {};
    appState.photoData = null;
    appState.cameraStream = null;

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function addAllStepsDisplay() {
    for (let i = 2; i <= 5; i++) {
        document.getElementById(`step${i}`).style.display = 'none';
    }
}

// ============ UTILITY FUNCTIONS ============

// Make functions available
window.nextStep = nextStep;
window.previousStep = previousStep;
window.startCamera = startCamera;
window.capturePhoto = capturePhoto;
window.resetCapture = resetCapture;
window.downloadQRCode = downloadQRCode;
window.printQRCode = printQRCode;
window.newRegistration = newRegistration;