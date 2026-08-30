-- ============================================
-- WARKARI SAFETY PORTAL - DATABASE SCHEMA
-- MySQL/MariaDB Schema
-- ============================================

-- Create Database
CREATE DATABASE IF NOT EXISTS warkari_portal;
USE warkari_portal;

-- ============ USERS TABLE ============
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    registration_id VARCHAR(50) UNIQUE NOT NULL,
    warkari_name VARCHAR(100) NOT NULL,
    warkari_age INT,
    warkari_gender VARCHAR(20),
    warkari_phone VARCHAR(20) NOT NULL,
    family_name VARCHAR(100) NOT NULL,
    family_phone VARCHAR(20) NOT NULL UNIQUE,
    family_alternate_phone VARCHAR(20),
    family_email VARCHAR(100) NOT NULL,
    medical_conditions LONGTEXT,
    emergency_contact VARCHAR(100),
    total_amount DECIMAL(10, 2) NOT NULL,
    daily_limit DECIMAL(10, 2) NOT NULL,
    transaction_pin VARCHAR(255) NOT NULL,
    face_photo_data LONGBLOB,
    band_disabled BOOLEAN DEFAULT FALSE,
    face_verified BOOLEAN DEFAULT FALSE,
    disable_reason VARCHAR(255),
    disabled_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX (registration_id),
    INDEX (family_phone),
    INDEX (created_at)
);

-- ============ TRANSACTIONS TABLE ============
CREATE TABLE transactions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    transaction_id VARCHAR(50) UNIQUE NOT NULL,
    user_id INT NOT NULL,
    registration_id VARCHAR(50) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    vendor VARCHAR(100),
    description VARCHAR(255),
    status VARCHAR(50) DEFAULT 'completed',
    transaction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX (transaction_id),
    INDEX (registration_id),
    INDEX (transaction_date),
    INDEX (user_id)
);

-- ============ UPLOADED DOCUMENTS TABLE ============
CREATE TABLE documents (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    registration_id VARCHAR(50) NOT NULL,
    document_type VARCHAR(50),
    file_name VARCHAR(255),
    file_path VARCHAR(500),
    file_size BIGINT,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX (registration_id),
    INDEX (user_id)
);

-- ============ SECURITY ALERTS TABLE ============
CREATE TABLE security_alerts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    registration_id VARCHAR(50) NOT NULL,
    alert_type VARCHAR(100),
    message VARCHAR(500),
    severity VARCHAR(20) DEFAULT 'medium',
    handled BOOLEAN DEFAULT FALSE,
    handled_by INT,
    handled_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX (registration_id),
    INDEX (alert_type),
    INDEX (created_at),
    INDEX (user_id)
);

-- ============ QR CODE HISTORY TABLE ============
CREATE TABLE qr_history (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    old_registration_id VARCHAR(50),
    new_registration_id VARCHAR(50),
    replacement_reason VARCHAR(255),
    replaced_by INT,
    replaced_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX (old_registration_id),
    INDEX (new_registration_id),
    INDEX (replaced_at),
    INDEX (user_id)
);

-- ============ ADMIN USERS TABLE ============
CREATE TABLE admin_users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    admin_id VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100),
    role VARCHAR(50),
    permissions JSON,
    last_login TIMESTAMP NULL,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX (admin_id),
    INDEX (email)
);

-- ============ AUDIT LOG TABLE ============
CREATE TABLE audit_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    admin_id VARCHAR(50),
    action VARCHAR(100),
    resource_type VARCHAR(50),
    resource_id VARCHAR(50),
    details JSON,
    ip_address VARCHAR(50),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX (admin_id),
    INDEX (action),
    INDEX (timestamp)
);

-- ============ FUND LEDGER TABLE ============
CREATE TABLE fund_ledger (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    registration_id VARCHAR(50) NOT NULL,
    transaction_type VARCHAR(50),
    amount DECIMAL(10, 2),
    description VARCHAR(255),
    balance_before DECIMAL(10, 2),
    balance_after DECIMAL(10, 2),
    transaction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX (registration_id),
    INDEX (transaction_date),
    INDEX (user_id)
);

-- ============ NOTIFICATION LOGS TABLE ============
CREATE TABLE notification_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    registration_id VARCHAR(50),
    notification_type VARCHAR(50),
    phone_number VARCHAR(20),
    message TEXT,
    status VARCHAR(50),
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX (registration_id),
    INDEX (sent_at)
);

-- ============ VOLUNTEER ASSIGNMENTS TABLE ============
CREATE TABLE volunteer_assignments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    volunteer_id INT,
    registration_id VARCHAR(50),
    assignment_type VARCHAR(100),
    status VARCHAR(50),
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL,
    FOREIGN KEY (volunteer_id) REFERENCES admin_users(id),
    INDEX (registration_id),
    INDEX (assignment_type)
);

-- ============ VIEWS FOR REPORTING ============

-- Daily transaction summary
CREATE VIEW daily_transactions AS
SELECT 
    DATE(t.transaction_date) as transaction_day,
    COUNT(*) as total_transactions,
    SUM(t.amount) as total_amount,
    AVG(t.amount) as average_transaction,
    COUNT(DISTINCT t.registration_id) as unique_warkaris
FROM transactions t
GROUP BY DATE(t.transaction_date)
ORDER BY transaction_day DESC;

-- User fund status
CREATE VIEW user_fund_status AS
SELECT 
    u.registration_id,
    u.warkari_name,
    u.total_amount,
    COALESCE(SUM(t.amount), 0) as total_spent,
    (u.total_amount - COALESCE(SUM(t.amount), 0)) as remaining_balance,
    ROUND((COALESCE(SUM(t.amount), 0) / u.total_amount * 100), 2) as utilization_percentage
FROM users u
LEFT JOIN transactions t ON u.id = t.user_id
GROUP BY u.id
ORDER BY u.created_at DESC;

-- Security incidents summary
CREATE VIEW security_summary AS
SELECT 
    alert_type,
    severity,
    COUNT(*) as incident_count,
    SUM(CASE WHEN handled = TRUE THEN 1 ELSE 0 END) as resolved_count
FROM security_alerts
GROUP BY alert_type, severity
ORDER BY incident_count DESC;

-- ============ STORED PROCEDURES ============

DELIMITER //

-- Process Lost QR
CREATE PROCEDURE ProcessLostQR(
    IN p_user_id INT,
    IN p_new_registration_id VARCHAR(50),
    IN p_reason VARCHAR(255),
    IN p_replaced_by INT
)
BEGIN
    DECLARE v_old_registration_id VARCHAR(50);
    
    -- Get old registration ID
    SELECT registration_id INTO v_old_registration_id FROM users WHERE id = p_user_id;
    
    -- Update user with new registration ID
    UPDATE users 
    SET registration_id = p_new_registration_id, 
        band_disabled = FALSE,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_user_id;
    
    -- Log the replacement
    INSERT INTO qr_history (user_id, old_registration_id, new_registration_id, replacement_reason, replaced_by)
    VALUES (p_user_id, v_old_registration_id, p_new_registration_id, p_reason, p_replaced_by);
    
    -- Create alert log
    INSERT INTO audit_logs (admin_id, action, resource_type, resource_id, details)
    VALUES (CONCAT('admin_', p_replaced_by), 'QR_REPLACEMENT', 'user', CONCAT('user_', p_user_id), 
            JSON_OBJECT('old_id', v_old_registration_id, 'new_id', p_new_registration_id, 'reason', p_reason));
END //

-- Record Transaction
CREATE PROCEDURE RecordTransaction(
    IN p_user_id INT,
    IN p_registration_id VARCHAR(50),
    IN p_amount DECIMAL(10, 2),
    IN p_vendor VARCHAR(100),
    IN p_description VARCHAR(255)
)
BEGIN
    DECLARE v_current_balance DECIMAL(10, 2);
    
    -- Get current balance
    SELECT (total_amount - COALESCE(SUM(amount), 0)) INTO v_current_balance
    FROM users u
    LEFT JOIN transactions t ON u.id = t.user_id
    WHERE u.id = p_user_id
    GROUP BY u.id;
    
    -- Record transaction
    INSERT INTO transactions (transaction_id, user_id, registration_id, amount, vendor, description, status)
    VALUES (CONCAT('TXN-', UNIX_TIMESTAMP()), p_user_id, p_registration_id, p_amount, p_vendor, p_description, 'completed');
    
    -- Record in fund ledger
    INSERT INTO fund_ledger (user_id, registration_id, transaction_type, amount, description, 
                              balance_before, balance_after)
    VALUES (p_user_id, p_registration_id, 'EXPENSE', p_amount, p_description, v_current_balance, 
            (v_current_balance - p_amount));
END //

DELIMITER ;

-- ============ SAMPLE DATA ============

-- Sample admin user (password: admin123)
INSERT INTO admin_users (admin_id, email, password_hash, name, role, active)
VALUES ('admin001', 'admin@warkari.com', '$2a$10$...', 'Admin User', 'admin', TRUE);

-- ============ INDEXES FOR PERFORMANCE ============

CREATE INDEX idx_user_phone ON users(family_phone);
CREATE INDEX idx_transaction_user ON transactions(user_id);
CREATE INDEX idx_alert_user ON security_alerts(user_id);
CREATE INDEX idx_document_user ON documents(user_id);

-- ============ DATABASE END ============
