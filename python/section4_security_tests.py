"""
section4_security_tests.py  —  SimpliBank | SECTION 4: Security Validation Testing  [3 Marks]
CS 311 – Software Quality Assurance and Testing

Q10 : Written answer (docstring below)
Q11 : Security test cases
Q12 : Security flaw identification and fixed login method
"""

import hashlib
import secrets
import unittest
from simplibank import (
    Bank, UserAuth,
    AuthenticationError, AccountLockedError, InvalidInputError,
)


# ═══════════════════════════════════════════════════════════════════════════════
# Q10 — Written Answer: Three security vulnerabilities and how to test them
# ═══════════════════════════════════════════════════════════════════════════════
"""
Q10. List three common security vulnerabilities for an online banking system.
     For each, describe how you would test for it.

─────────────────────────────────────────────────────────────────────────────
VULNERABILITY 1: Plaintext Password Storage
─────────────────────────────────────────────────────────────────────────────
Description:
    Storing passwords as plain text means that if the database is breached, every
    account is immediately compromised.

How to test:
    After registering a user, retrieve the stored credential and assert it does
    NOT equal the original plaintext password.  Also assert the stored value
    matches the expected hash (e.g. SHA-256 or bcrypt) of the password.

    Example assertion:
        stored = auth.get_stored_password_hash("alice")
        assert stored != "alicepass1"
        assert stored == hashlib.sha256("alicepass1".encode()).hexdigest()

─────────────────────────────────────────────────────────────────────────────
VULNERABILITY 2: Brute-Force / Credential Stuffing
─────────────────────────────────────────────────────────────────────────────
Description:
    An attacker can try thousands of password combinations automatically.
    Without a lockout mechanism, they will eventually succeed.

How to test:
    Simulate N consecutive failed login attempts (N = lockout threshold) and
    assert that the (N+1)th attempt — even with the correct password — raises
    an AccountLockedError rather than returning a token.

─────────────────────────────────────────────────────────────────────────────
VULNERABILITY 3: Broken Authentication / Session Token Reuse
─────────────────────────────────────────────────────────────────────────────
Description:
    If session tokens remain valid after logout, a stolen token can be replayed
    indefinitely to impersonate the original user.

How to test:
    Log in to obtain a token.  Logout.  Attempt a protected operation
    (get_balance, transfer) with the same token and assert that
    AuthenticationError is raised, proving the token has been invalidated.
"""


# ═══════════════════════════════════════════════════════════════════════════════
# Q11 — Security test cases
# ═══════════════════════════════════════════════════════════════════════════════

class TestSecurity(unittest.TestCase):
    """Security validation tests for the SimpliBank system."""

    def setUp(self):
        """Create a fresh Bank with a registered user before each test."""
        self.bank = Bank()
        self.bank.register_user("alice", "aliceSecure1", initial_balance=500.0)
        self.bank.register_user("bob",   "bobSecure123", initial_balance=300.0)

    # (i) Attempting get_balance() without a valid token raises AuthenticationError.
    def test_get_balance_without_valid_token_raises_auth_error(self):
        fake_token = "totally_invalid_token_xyz"
        with self.assertRaises(AuthenticationError):
            self.bank.get_balance(fake_token)

    # (ii) After 5 failed login attempts, account is locked even with correct password.
    def test_account_locked_after_five_failed_attempts(self):
        for _ in range(5):
            try:
                self.bank.login("alice", "wrongpassword!")
            except (AuthenticationError, AccountLockedError):
                pass   # expected failures; keep counting

        # 6th attempt — even with correct password — must be rejected
        with self.assertRaises(AccountLockedError):
            self.bank.login("alice", "aliceSecure1")

    # (iii) A logged-out token cannot be used to perform a transfer.
    def test_logged_out_token_cannot_transfer(self):
        token = self.bank.login("alice", "aliceSecure1")
        self.bank.logout(token)
        with self.assertRaises(AuthenticationError):
            self.bank.transfer(token, "bob", 100.0)

    # (iv) Stored passwords are not equal to the plaintext password (hashed storage).
    def test_passwords_stored_as_hash_not_plaintext(self):
        # We reach into UserAuth directly to inspect the stored value.
        auth = UserAuth()
        plaintext = "mySecretPass"
        auth.register("testuser", plaintext)

        stored = auth.get_stored_password_hash("testuser")

        # Must NOT be the plaintext
        self.assertNotEqual(stored, plaintext,
                            msg="Stored value must not be the plaintext password.")

        # Must match SHA-256 hash of the plaintext
        expected_hash = hashlib.sha256(plaintext.encode()).hexdigest()
        self.assertEqual(stored, expected_hash,
                         msg="Stored value must be the SHA-256 hash of the password.")

    # ── Additional security tests ──────────────────────────────────────────────

    def test_reused_token_after_logout_is_rejected_for_balance(self):
        """Confirms token cannot be reused for any protected operation after logout."""
        token = self.bank.login("alice", "aliceSecure1")
        self.bank.logout(token)
        with self.assertRaises(AuthenticationError):
            self.bank.get_balance(token)

    def test_transfer_to_nonexistent_user_raises_invalid_input(self):
        token = self.bank.login("alice", "aliceSecure1")
        with self.assertRaises(InvalidInputError):
            self.bank.transfer(token, "nobody", 50.0)

    def test_each_login_produces_unique_token(self):
        """Two separate logins must produce different tokens (no token reuse)."""
        token1 = self.bank.login("alice", "aliceSecure1")
        self.bank.logout(token1)
        token2 = self.bank.login("alice", "aliceSecure1")
        self.assertNotEqual(token1, token2,
                            msg="Each login session must produce a unique token.")


# ═══════════════════════════════════════════════════════════════════════════════
# Q12 — Security flaw identification and fixed login method
# ═══════════════════════════════════════════════════════════════════════════════
"""
Q12. The following code snippet has a security flaw. Identify the flaw and
     rewrite the login method to fix it.

ORIGINAL (FLAWED) CODE:
    def login(self, username, password):
        if username in self._users:
            if self._users[username] == password:   # <-- problem here
                token = secrets.token_hex(16)
                self._sessions[token] = username
                return token
        raise AuthenticationError('Invalid credentials.')

─────────────────────────────────────────────────────────────────────────────
IDENTIFIED FLAW:
─────────────────────────────────────────────────────────────────────────────
The stored credential (self._users[username]) is compared directly against the
*plaintext* password supplied by the user.

This implies one of two equally dangerous situations:
  (a) Passwords are stored in plaintext — a catastrophic breach risk.
  (b) The comparison is wrong even if hashing is used elsewhere (the hash
      would never equal the raw password, so no one could ever log in).

A secure system must:
  1. Store only the *hash* of the password (e.g. SHA-256 or bcrypt).
  2. Hash the incoming password at login time and compare *hash-to-hash*.

SECONDARY FLAW:
    There is no brute-force lockout. An attacker may try unlimited passwords.
"""


class SecureUserAuth:
    """
    Rewritten UserAuth with the login security flaw corrected.
    Passwords are hashed with SHA-256; logins compare hash-to-hash.
    Brute-force lockout is included as a defence-in-depth measure.
    """

    MIN_PASSWORD_LENGTH = 8
    MAX_FAILED_ATTEMPTS = 5

    def __init__(self):
        self._users: dict[str, str] = {}          # username → SHA-256 hash
        self._failed_attempts: dict[str, int] = {}
        self._locked: dict[str, bool] = {}
        self._sessions: dict[str, str] = {}

    @staticmethod
    def _hash_password(password: str) -> str:
        """Return the SHA-256 hex digest of the plaintext password."""
        return hashlib.sha256(password.encode()).hexdigest()

    def register(self, username: str, password: str) -> None:
        if len(password) < self.MIN_PASSWORD_LENGTH:
            raise InvalidInputError(
                f"Password must be at least {self.MIN_PASSWORD_LENGTH} characters."
            )
        if username in self._users:
            raise InvalidInputError(f"Username '{username}' is already taken.")
        # Store the HASH — never the plaintext
        self._users[username] = self._hash_password(password)
        self._failed_attempts[username] = 0
        self._locked[username] = False

    # ── FIXED login method ────────────────────────────────────────────────────
    def login(self, username: str, password: str) -> str:
        """
        Fixed login: compares hash(supplied_password) against the stored hash.
        Also enforces brute-force lockout after MAX_FAILED_ATTEMPTS failures.
        """
        if username not in self._users:
            # Do NOT reveal whether the username exists (prevents user enumeration)
            raise AuthenticationError("Invalid credentials.")

        if self._locked.get(username, False):
            raise AccountLockedError(f"Account '{username}' is locked.")

        # KEY FIX: hash the incoming password before comparing
        if self._users[username] == self._hash_password(password):
            self._failed_attempts[username] = 0
            token = secrets.token_hex(16)
            self._sessions[token] = username
            return token

        # Failed attempt bookkeeping
        self._failed_attempts[username] = self._failed_attempts.get(username, 0) + 1
        if self._failed_attempts[username] >= self.MAX_FAILED_ATTEMPTS:
            self._locked[username] = True
            raise AccountLockedError(
                f"Account '{username}' locked after too many failed attempts."
            )

        raise AuthenticationError("Invalid credentials.")

    def logout(self, token: str) -> None:
        self._sessions.pop(token, None)

    def is_authenticated(self, token: str) -> bool:
        return token in self._sessions


# ── Tests that verify the fix ──────────────────────────────────────────────────

class TestSecureLoginFix(unittest.TestCase):
    """Verify that the fixed login method works correctly and securely."""

    def setUp(self):
        self.auth = SecureUserAuth()
        self.auth.register("alice", "aliceSecure1")

    def test_correct_password_returns_token(self):
        token = self.auth.login("alice", "aliceSecure1")
        self.assertIsInstance(token, str)
        self.assertGreater(len(token), 0)

    def test_wrong_password_raises_auth_error(self):
        with self.assertRaises(AuthenticationError):
            self.auth.login("alice", "wrongpassword")

    def test_stored_password_is_hashed_not_plaintext(self):
        stored = self.auth._users["alice"]
        self.assertNotEqual(stored, "aliceSecure1")
        expected = hashlib.sha256("aliceSecure1".encode()).hexdigest()
        self.assertEqual(stored, expected)

    def test_brute_force_lockout_after_five_attempts(self):
        for _ in range(5):
            try:
                self.auth.login("alice", "badpassword!")
            except (AuthenticationError, AccountLockedError):
                pass
        with self.assertRaises(AccountLockedError):
            self.auth.login("alice", "aliceSecure1")   # correct password, but locked


# ═══════════════════════════════════════════════════════════════════════════════
# Entry point
# ═══════════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    unittest.main(verbosity=2)
