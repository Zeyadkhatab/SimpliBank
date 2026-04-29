"""
section2_integration_tests.py  —  SimpliBank | SECTION 2: Integration Testing  [3 Marks]
CS 311 – Software Quality Assurance and Testing

Q4  : Written answer (docstring below)
Q5  : Integration tests for the Bank class
Q6  : Single workflow integration test (alice → bob transfer)
"""

import unittest
from simplibank import (
    Bank,
    InsufficientFundsError, InvalidInputError, AuthenticationError,
)


# ═══════════════════════════════════════════════════════════════════════════════
# Q4 — Written Answer
# ═══════════════════════════════════════════════════════════════════════════════
"""
Q4. Explain the difference between unit testing and integration testing.
    Give one example from SimpliBank where integration testing catches a bug
    that unit testing would miss.

ANSWER:
    Unit Testing  – tests a single class or function in complete isolation.
    All external dependencies are either absent or replaced with stubs/mocks.
    Goal: prove each component works correctly on its own.

    Integration Testing – tests how two or more components work *together*.
    Real instances of the collaborating classes are used; no mocking.
    Goal: prove that the wiring between components is correct (data flows
    properly, contracts are honoured, side-effects are applied consistently).

    SimpliBank example:
        Unit tests for Account prove that withdraw() reduces _balance, and unit
        tests for UserAuth prove that login() returns a valid token.  Neither
        test suite verifies that Bank.transfer() correctly authenticates the
        sender via UserAuth *and* debits the sender's Account *and* credits the
        recipient's Account in one atomic action.

        An integration test that calls bank.transfer() with a logged-out token
        would catch a bug where the Bank class forgets to call _require_auth()
        before touching the accounts — a bug that is invisible at the unit level.
"""


# ═══════════════════════════════════════════════════════════════════════════════
# Q5 — Integration tests for the Bank class
# ═══════════════════════════════════════════════════════════════════════════════

class TestBankIntegration(unittest.TestCase):
    """Integration tests: UserAuth + Account working through the Bank façade."""

    def setUp(self):
        """Fresh Bank instance with two registered users before each test."""
        self.bank = Bank()
        self.bank.register_user("alice", "alicepass1", initial_balance=500.0)
        self.bank.register_user("bob",   "bobpass123", initial_balance=200.0)
        self.alice_token = self.bank.login("alice", "alicepass1")
        self.bob_token   = self.bank.login("bob",   "bobpass123")

    # (i) After register_user() and login(), get_balance() returns the correct initial balance.
    def test_get_balance_after_register_and_login(self):
        self.assertAlmostEqual(self.bank.get_balance(self.alice_token), 500.0)
        self.assertAlmostEqual(self.bank.get_balance(self.bob_token),   200.0)

    # (ii) A transfer() between two users correctly updates both account balances.
    def test_transfer_updates_both_balances(self):
        self.bank.transfer(self.alice_token, "bob", 150.0)
        self.assertAlmostEqual(self.bank.get_balance(self.alice_token), 350.0,
                               msg="Alice's balance should decrease by 150.")
        self.assertAlmostEqual(self.bank.get_balance(self.bob_token),   350.0,
                               msg="Bob's balance should increase by 150.")

    # (iii) Calling transfer() with an invalid (logged-out) token raises AuthenticationError.
    def test_transfer_with_invalid_token_raises_auth_error(self):
        self.bank.logout(self.alice_token)
        with self.assertRaises(AuthenticationError):
            self.bank.transfer(self.alice_token, "bob", 50.0)

    # (iv) A transfer of more than the sender's balance raises InsufficientFundsError.
    def test_transfer_exceeds_balance_raises_insufficient_funds(self):
        with self.assertRaises(InsufficientFundsError):
            self.bank.transfer(self.alice_token, "bob", 9999.0)

    # ── Additional edge-case integration tests ────────────────────────────────

    def test_deposit_via_bank_then_transfer(self):
        """Deposit into alice's account, then verify transfer reflects updated balance."""
        self.bank.deposit(self.alice_token, 300.0)  # alice now has 800
        self.bank.transfer(self.alice_token, "bob", 800.0)
        self.assertAlmostEqual(self.bank.get_balance(self.alice_token), 0.0)
        self.assertAlmostEqual(self.bank.get_balance(self.bob_token), 1000.0)

    def test_get_balance_with_invalid_token_raises_auth_error(self):
        self.bank.logout(self.bob_token)
        with self.assertRaises(AuthenticationError):
            self.bank.get_balance(self.bob_token)


# ═══════════════════════════════════════════════════════════════════════════════
# Q6 — Complete workflow integration test
# ═══════════════════════════════════════════════════════════════════════════════

class TestBankCompleteWorkflow(unittest.TestCase):
    """
    Q6: Single integration test simulating the full alice → bob workflow.

    Steps:
        (i)   Register users alice and bob.
        (ii)  Login as alice and deposit 1000.0.
        (iii) Transfer 400.0 from alice to bob.
        (iv)  Assert alice's balance = 600.0 and bob's balance = 400.0.
        (v)   Assert transaction history of both accounts contains correct types.
    """

    def test_full_alice_bob_workflow(self):
        bank = Bank()

        # (i) Register
        bank.register_user("alice", "aliceSecure1", initial_balance=0.0)
        bank.register_user("bob",   "bobSecure123", initial_balance=0.0)

        # (ii) Login as alice and deposit 1000.0
        alice_token = bank.login("alice", "aliceSecure1")
        bank.deposit(alice_token, 1000.0)

        # (iii) Transfer 400.0 from alice to bob
        bank.transfer(alice_token, "bob", 400.0)

        # (iv) Assert balances
        self.assertAlmostEqual(bank.get_balance(alice_token), 600.0,
                               msg="Alice should have 600.0 after transferring 400.")
        bob_token = bank.login("bob", "bobSecure123")
        self.assertAlmostEqual(bank.get_balance(bob_token), 400.0,
                               msg="Bob should have 400.0 after receiving transfer.")

        # (v) Assert transaction history contains correct transaction types
        alice_history = bank.get_history(alice_token)
        bob_history   = bank.get_history(bob_token)

        alice_types = [t["type"] for t in alice_history]
        bob_types   = [t["type"] for t in bob_history]

        self.assertIn("deposit",    alice_types,
                      msg="Alice's history must contain a 'deposit' entry.")
        self.assertIn("withdrawal", alice_types,
                      msg="Alice's history must contain a 'withdrawal' (outgoing transfer).")
        self.assertIn("deposit",    bob_types,
                      msg="Bob's history must contain a 'deposit' (incoming transfer).")


# ═══════════════════════════════════════════════════════════════════════════════
# Entry point
# ═══════════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    unittest.main(verbosity=2)
