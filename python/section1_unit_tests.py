"""
section1_unit_tests.py  —  SimpliBank | SECTION 1: Unit Testing  [3 Marks]
CS 311 – Software Quality Assurance and Testing

Q1  : Written answer (docstring below)
Q2  : Unit tests for the Account class
Q3  : Unit tests for the UserAuth class
"""

import unittest
from simplibank import (
    Account, UserAuth,
    InsufficientFundsError, InvalidInputError, AuthenticationError,
)


# ═══════════════════════════════════════════════════════════════════════════════
# Q1 — Written Answer
# ═══════════════════════════════════════════════════════════════════════════════
"""
Q1. What is the purpose of unit testing? Why is it important to test components
    in isolation?

ANSWER:
    Unit testing verifies that each individual component (a single class or
    function) behaves correctly on its own, independently of any other part of
    the system.

    Importance of testing in isolation:
    1. Pinpoint failures exactly – when a unit test fails, you know the bug
       lives inside that one component, not somewhere in a chain of calls.
    2. Fast feedback – unit tests run in milliseconds; developers catch regressions
       immediately as they write code.
    3. Simplifies debugging – no external dependencies (databases, network, other
       classes) are involved, so there are fewer variables to reason about.
    4. Documents behaviour – each test case serves as a precise, executable
       specification of what the component is supposed to do.
    5. Supports refactoring – a solid unit-test suite lets you reorganise
       internals confidently; any breakage surfaces at once.
"""


# ═══════════════════════════════════════════════════════════════════════════════
# Q2 — Unit tests for the Account class
# ═══════════════════════════════════════════════════════════════════════════════

class TestAccount(unittest.TestCase):
    """Unit tests for the Account class (tested in complete isolation)."""

    def setUp(self):
        """Create a fresh Account before every test."""
        self.account = Account("alice", initial_balance=500.0)

    # (i) A deposit of 300.0 increases the balance correctly.
    def test_deposit_increases_balance(self):
        self.account.deposit(300.0)
        self.assertAlmostEqual(self.account.balance, 800.0,
                               msg="Balance should be 500 + 300 = 800 after deposit.")

    # (ii) A withdrawal greater than the balance raises InsufficientFundsError.
    def test_withdrawal_exceeds_balance_raises_error(self):
        with self.assertRaises(InsufficientFundsError):
            self.account.withdraw(600.0)   # balance is only 500

    # (iii) Depositing a negative amount raises InvalidInputError.
    def test_deposit_negative_amount_raises_error(self):
        with self.assertRaises(InvalidInputError):
            self.account.deposit(-50.0)

    # (iv) Creating an Account with a negative initial balance raises InvalidInputError.
    def test_negative_initial_balance_raises_error(self):
        with self.assertRaises(InvalidInputError):
            Account("bob", initial_balance=-100.0)

    # ── Additional edge-case tests ─────────────────────────────────────────────

    def test_deposit_zero_raises_error(self):
        """Depositing zero is treated as invalid input."""
        with self.assertRaises(InvalidInputError):
            self.account.deposit(0)

    def test_withdraw_exact_balance_succeeds(self):
        """Withdrawing exactly the full balance should leave it at zero."""
        self.account.withdraw(500.0)
        self.assertAlmostEqual(self.account.balance, 0.0)

    def test_deposit_records_in_history(self):
        """Every deposit must appear in transaction history."""
        self.account.deposit(100.0)
        types = [t["type"] for t in self.account.history]
        self.assertIn("deposit", types)

    def test_withdrawal_records_in_history(self):
        """Every withdrawal must appear in transaction history."""
        self.account.withdraw(100.0)
        types = [t["type"] for t in self.account.history]
        self.assertIn("withdrawal", types)


# ═══════════════════════════════════════════════════════════════════════════════
# Q3 — Unit tests for the UserAuth class
# ═══════════════════════════════════════════════════════════════════════════════

class TestUserAuth(unittest.TestCase):
    """Unit tests for the UserAuth class (tested in complete isolation)."""

    def setUp(self):
        """Create a fresh UserAuth instance and register a default user."""
        self.auth = UserAuth()
        self.auth.register("alice", "securepass123")

    # (i) Registering a user with a password shorter than 8 characters raises InvalidInputError.
    def test_register_short_password_raises_error(self):
        with self.assertRaises(InvalidInputError):
            self.auth.register("bob", "short")   # only 5 chars

    # (ii) Logging in with the correct password returns a non-empty token string.
    def test_login_correct_password_returns_token(self):
        token = self.auth.login("alice", "securepass123")
        self.assertIsInstance(token, str)
        self.assertGreater(len(token), 0,
                           msg="Login should return a non-empty token string.")

    # (iii) After logout, is_authenticated() returns False for the used token.
    def test_logout_invalidates_token(self):
        token = self.auth.login("alice", "securepass123")
        self.assertTrue(self.auth.is_authenticated(token))
        self.auth.logout(token)
        self.assertFalse(self.auth.is_authenticated(token),
                         msg="Token should be invalid after logout.")

    # (iv) Registering a duplicate username raises InvalidInputError.
    def test_register_duplicate_username_raises_error(self):
        with self.assertRaises(InvalidInputError):
            self.auth.register("alice", "anotherpass999")

    # ── Additional edge-case tests ─────────────────────────────────────────────

    def test_login_wrong_password_raises_error(self):
        with self.assertRaises(AuthenticationError):
            self.auth.login("alice", "wrongpassword")

    def test_login_nonexistent_user_raises_error(self):
        with self.assertRaises(AuthenticationError):
            self.auth.login("nobody", "somepassword")

    def test_password_exactly_8_chars_is_accepted(self):
        """Boundary: exactly 8 characters is the minimum allowed."""
        self.auth.register("charlie", "12345678")   # should NOT raise
        token = self.auth.login("charlie", "12345678")
        self.assertTrue(len(token) > 0)

    def test_unauthenticated_token_returns_false(self):
        """A random token that was never issued must not be authenticated."""
        self.assertFalse(self.auth.is_authenticated("totally_fake_token"))


# ═══════════════════════════════════════════════════════════════════════════════
# Entry point
# ═══════════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    unittest.main(verbosity=2)
