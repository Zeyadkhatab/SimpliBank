# SimpliBank Project Report

## Overview
SimpliBank is a modern, lightweight web application that provides essential banking functionalities through a secure and user-friendly interface. The system comprises a Vue/Vite-based frontend and a robust Python backend reference implementation.

## Key Features
1. **User Management and Authentication (`UserAuth`)**
   - Secure registration and login.
   - Passwords are encrypted using SHA-256 hashing.
   - Session management utilizing secure, unique hexadecimal tokens.
   - Brute-force protection that locks out an account after 5 failed login attempts.

2. **Core Banking Operations (`Account`)**
   - Manage deposits and withdrawals safely.
   - Complete transaction history tracking for each account with timestamps.
   - Comprehensive error handling for invalid operations (e.g., negative amounts, insufficient funds).

3. **System Façade (`Bank`)**
   - A top-level API that integrates `UserAuth` and `Account`.
   - Supports atomic transfers between different user accounts.
   - Validates authentication before performing any state-changing operations.

4. **Web Interface**
   - Secure dashboard showing account overviews and balances.
   - Interfaces for transaction management and profile updates.
   - Built with modern tooling (Vite, npm).

## Testing Strategy and Integration
The project relies heavily on a structured, multi-tier testing strategy using Python's testing frameworks. The tests ensure that individual components work perfectly and integrate seamlessly.

### 1. Unit Tests (`section1_unit_tests.py`)
These tests validate individual functions and methods in isolation. 
- **Account**: Checks if deposits and withdrawals correctly update balances and append to the transaction history. Ensures errors are raised for invalid amounts.
- **UserAuth**: Validates token generation, correct password verification, and duplicate username rejection.

### 2. Integration Tests (`section2_integration_tests.py`)
These tests ensure that different modules (`Account` and `UserAuth`) function correctly when orchestrated by the `Bank` façade.
- Verifies that operations like `get_balance_after_register_and_login` work.
- Tests that transfers correctly deduct from the sender and credit the receiver.
- Checks that expired or invalid tokens prevent data leakage or unauthorized transfers.

### 3. System Tests (`section3_system_tests.py`)
System tests simulate end-to-end user journeys mimicking real-world behavior.
- Simulates an entire lifecycle: a user registering, depositing funds, transferring to another newly created user, and verifying both histories (`two_user_full_journey`).
- Simulates complex workflows like `sequential_chain_transfers` to verify system stability under layered operations.

### 4. Security Tests (`section4_security_tests.py`)
Focuses on identifying vulnerabilities and ensuring safeguards hold up.
- Ensures passwords are not stored in plaintext.
- Verifies brute-force lockouts (`test_account_locked_after_five_failed_attempts`).
- Verifies that tokens are rejected after logout and tokens cannot be reused maliciously.

### 5. Performance Tests (`section5_performance_tests.py`)
Ensures the system scales efficiently under load.
- `bulk_registration_within_time_limit`: Ensures the system can handle large user influxes.
- `high_volume_transfers_performance_and_correctness`: Validates that race conditions or loops don't lose data and the math perfectly resolves after thousands of transactions.

## Architecture and Data Persistence
Currently, SimpliBank is implemented as an in-memory reference application. All state (user accounts, hashes, balances, histories) is maintained dynamically in Python dictionaries. This facilitates rapid execution of the comprehensive test suite without database overhead. Data is strictly ephemeral and resets upon restarting the server.
