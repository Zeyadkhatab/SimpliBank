"""
section3_system_tests.py  —  SimpliBank | SECTION 3: System Testing  [3 Marks]
CS 311 – Software Quality Assurance and Testing

Q7  : Written answer (docstring below)
Q8  : Full end-to-end user journey (user1, user2)
Q9  : Sequential chain transfer (A → B → C)
"""

import unittest
from simplibank import Bank, AuthenticationError


# ═══════════════════════════════════════════════════════════════════════════════
# Q7 — Written Answer
# ═══════════════════════════════════════════════════════════════════════════════
"""
Q7. Define system testing. How does it differ from integration testing in its
    scope and goal?

ANSWER:
    System Testing validates the *complete, fully assembled application* against
    its functional and non-functional requirements.  Every component is real and
    in place; no mocking is used.  Tests are written from the *end-user's*
    perspective and cover real-world scenarios from start to finish (registration
    → login → transactions → logout).

    Differences from Integration Testing:

    | Dimension      | Integration Testing              | System Testing                    |
    |----------------|----------------------------------|-----------------------------------|
    | Scope          | Two or more components together  | The entire system end-to-end      |
    | Perspective    | Developer / interface contract   | User / business requirement       |
    | Goal           | Detect wiring bugs between parts | Validate full behaviour & quality |
    | Environment    | Partial system (subset)          | Full production-like environment  |
    | Typical checks | Data flow, API contracts         | Use-cases, workflows, UX rules    |

    In SimpliBank, an integration test might verify that Bank.transfer() correctly
    calls Account.withdraw() and Account.deposit().  A system test goes further:
    it registers two real users, has them log in, deposit money, transfer funds,
    checks final balances *and* session validity after logout — exactly as a real
    customer would experience the service.
"""


# ═══════════════════════════════════════════════════════════════════════════════
# Q8 — Full user journey system test
# ═══════════════════════════════════════════════════════════════════════════════

class TestFullUserJourney(unittest.TestCase):
    """
    Q8: End-to-end system test for the two-user journey.

    Steps:
        (i)   Two users (user1, user2) register; each starts with 0 balance.
        (ii)  user1 deposits 800.0; user2 deposits 200.0.
        (iii) user1 transfers 300.0 to user2.
        (iv)  Verify final balances: user1 = 500.0, user2 = 500.0.
        (v)   Both users logout; verify tokens are no longer valid.
    """

    def test_two_user_full_journey(self):
        bank = Bank()

        # (i) Register both users with zero initial balance
        bank.register_user("user1", "password001", initial_balance=0.0)
        bank.register_user("user2", "password002", initial_balance=0.0)

        token1 = bank.login("user1", "password001")
        token2 = bank.login("user2", "password002")

        # Verify initial balances are 0
        self.assertAlmostEqual(bank.get_balance(token1), 0.0,
                               msg="user1 should start with 0 balance.")
        self.assertAlmostEqual(bank.get_balance(token2), 0.0,
                               msg="user2 should start with 0 balance.")

        # (ii) Deposits
        bank.deposit(token1, 800.0)
        bank.deposit(token2, 200.0)

        self.assertAlmostEqual(bank.get_balance(token1), 800.0)
        self.assertAlmostEqual(bank.get_balance(token2), 200.0)

        # (iii) Transfer 300 from user1 to user2
        bank.transfer(token1, "user2", 300.0)

        # (iv) Verify final balances
        self.assertAlmostEqual(bank.get_balance(token1), 500.0,
                               msg="user1 final balance should be 500.0.")
        self.assertAlmostEqual(bank.get_balance(token2), 500.0,
                               msg="user2 final balance should be 500.0.")

        # (v) Logout both users and verify tokens are invalidated
        bank.logout(token1)
        bank.logout(token2)

        self.assertFalse(bank.is_authenticated(token1),
                         msg="user1's token must be invalid after logout.")
        self.assertFalse(bank.is_authenticated(token2),
                         msg="user2's token must be invalid after logout.")

        # Confirm that using an invalidated token raises AuthenticationError
        with self.assertRaises(AuthenticationError):
            bank.get_balance(token1)
        with self.assertRaises(AuthenticationError):
            bank.get_balance(token2)


# ═══════════════════════════════════════════════════════════════════════════════
# Q9 — Sequential chain transfer system test
# ═══════════════════════════════════════════════════════════════════════════════

class TestSequentialChainTransfer(unittest.TestCase):
    """
    Q9: System test for sequential transfers in a three-user chain: A → B → C.

    Setup:
        A starts with 1000.0, B with 500.0, C with 0.0.
    Chain:
        A transfers 300.0 to B.
        B transfers 200.0 to C.
        C transfers 100.0 to A.
    Expected final balances:
        A: 1000 - 300 + 100 = 800.0
        B:  500 + 300 - 200 = 600.0
        C:    0 + 200 - 100 = 100.0
    Total money in system stays constant at 1500.0.
    """

    def test_sequential_chain_transfers(self):
        bank = Bank()

        # Register users with initial balances
        bank.register_user("userA", "passForA1", initial_balance=1000.0)
        bank.register_user("userB", "passForB1", initial_balance=500.0)
        bank.register_user("userC", "passForC1", initial_balance=0.0)

        token_a = bank.login("userA", "passForA1")
        token_b = bank.login("userB", "passForB1")
        token_c = bank.login("userC", "passForC1")

        # Verify starting balances
        self.assertAlmostEqual(bank.get_balance(token_a), 1000.0)
        self.assertAlmostEqual(bank.get_balance(token_b),  500.0)
        self.assertAlmostEqual(bank.get_balance(token_c),    0.0)

        # Sequential transfers: A → B → C → A
        bank.transfer(token_a, "userB", 300.0)   # A sends 300 to B
        bank.transfer(token_b, "userC", 200.0)   # B sends 200 to C
        bank.transfer(token_c, "userA", 100.0)   # C sends 100 to A

        # Verify final balances
        final_a = bank.get_balance(token_a)
        final_b = bank.get_balance(token_b)
        final_c = bank.get_balance(token_c)

        self.assertAlmostEqual(final_a, 800.0,
                               msg="User A: 1000 - 300 + 100 = 800")
        self.assertAlmostEqual(final_b, 600.0,
                               msg="User B: 500 + 300 - 200 = 600")
        self.assertAlmostEqual(final_c, 100.0,
                               msg="User C: 0 + 200 - 100 = 100")

        # Conservation of money: total must remain 1500.0
        total = final_a + final_b + final_c
        self.assertAlmostEqual(total, 1500.0,
                               msg="Total money in the system must be conserved (1500.0).")

    def test_chain_transfer_history_consistency(self):
        """Each account's history should accurately reflect all in/out movements."""
        bank = Bank()
        bank.register_user("userA", "passForA1", initial_balance=500.0)
        bank.register_user("userB", "passForB1", initial_balance=500.0)
        bank.register_user("userC", "passForC1", initial_balance=500.0)

        token_a = bank.login("userA", "passForA1")
        token_b = bank.login("userB", "passForB1")
        token_c = bank.login("userC", "passForC1")

        bank.transfer(token_a, "userB", 100.0)
        bank.transfer(token_b, "userC", 150.0)

        hist_a = [t["type"] for t in bank.get_history(token_a)]
        hist_b = [t["type"] for t in bank.get_history(token_b)]
        hist_c = [t["type"] for t in bank.get_history(token_c)]

        self.assertIn("withdrawal", hist_a)   # A sent money
        self.assertIn("deposit",    hist_b)   # B received from A
        self.assertIn("withdrawal", hist_b)   # B also sent to C
        self.assertIn("deposit",    hist_c)   # C received from B


# ═══════════════════════════════════════════════════════════════════════════════
# Entry point
# ═══════════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    unittest.main(verbosity=2)
