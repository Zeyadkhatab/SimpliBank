"""
section5_performance_tests.py  —  SimpliBank | SECTION 5: Performance Testing  [3 Marks]
CS 311 – Software Quality Assurance and Testing

Q13 : Written answer (docstring below)
Q14 : Mass registration performance test (1 000 users, ≤ 5 s)
Q15 : High-volume transfer performance test (500 transfers, ≤ 3 s)
"""

import time
import unittest
from simplibank import Bank, UserAuth, Account


# ═══════════════════════════════════════════════════════════════════════════════
# Q13 — Written Answer
# ═══════════════════════════════════════════════════════════════════════════════
"""
Q13. What is performance testing? Name and briefly describe three types.

ANSWER:
    Performance testing is a category of non-functional testing that evaluates
    how a system behaves under a given workload — measuring speed, throughput,
    resource usage, and stability rather than functional correctness.
    The goal is to ensure the system meets its Service-Level Objectives (SLOs)
    and remains reliable as demand grows.

─────────────────────────────────────────────────────────────────────────────
TYPE 1 — Load Testing
─────────────────────────────────────────────────────────────────────────────
    Applies the *expected* production load to the system (e.g. the number of
    users or transactions anticipated during a normal business day) and measures
    response times and throughput.
    Goal: confirm the system meets its performance requirements under normal
    conditions.

─────────────────────────────────────────────────────────────────────────────
TYPE 2 — Stress Testing
─────────────────────────────────────────────────────────────────────────────
    Pushes the system *beyond* its designed capacity — increasing load until
    failures or degraded responses occur.
    Goal: discover the breaking point, observe failure modes, and verify that
    the system recovers gracefully when load returns to normal.

─────────────────────────────────────────────────────────────────────────────
TYPE 3 — Spike Testing
─────────────────────────────────────────────────────────────────────────────
    Sends a sudden, dramatic burst of traffic (a "spike") to the system and
    then measures how quickly it recovers.
    Goal: simulate real-world events (e.g. a flash sale or a news event that
    causes a surge in banking activity) and verify the system handles abrupt
    demand increases without data loss or prolonged downtime.
"""


# ═══════════════════════════════════════════════════════════════════════════════
# Q14 — Mass registration performance test
# ═══════════════════════════════════════════════════════════════════════════════

class TestMassRegistrationPerformance(unittest.TestCase):
    """
    Q14: Performance test for bulk user registration.

    Requirements:
        (i)   Register 1 000 users programmatically.
        (ii)  Measure total time taken.
        (iii) All 1 000 registrations must complete in under 5 seconds.
        (iv)  Print the average time per registration in milliseconds.
    """

    NUM_USERS = 1_000
    TIME_LIMIT_SECONDS = 5.0

    def test_bulk_registration_within_time_limit(self):
        auth = UserAuth()

        # ── (i) & (ii) Register 1 000 users and time the operation ────────────
        start = time.perf_counter()

        for i in range(self.NUM_USERS):
            username = f"user_{i:05d}"
            password = f"Password{i:05d}"   # always ≥ 8 characters
            auth.register(username, password)

        elapsed = time.perf_counter() - start

        # ── (iv) Print average time per registration ───────────────────────────
        avg_ms = (elapsed / self.NUM_USERS) * 1_000
        print(
            f"\n[Q14] Registered {self.NUM_USERS:,} users in {elapsed:.4f}s  "
            f"| avg {avg_ms:.4f} ms/registration"
        )

        # ── (iii) Assert total time is within the 5-second budget ─────────────
        self.assertLess(
            elapsed,
            self.TIME_LIMIT_SECONDS,
            msg=(
                f"Expected all {self.NUM_USERS:,} registrations to complete "
                f"in < {self.TIME_LIMIT_SECONDS}s, but took {elapsed:.4f}s."
            ),
        )

    def test_all_registered_users_can_login(self):
        """Sanity check: every registered user must be able to log in successfully."""
        auth = UserAuth()
        num_spot_check = 50   # spot-check 50 out of 1 000 for speed

        for i in range(self.NUM_USERS):
            auth.register(f"user_{i:05d}", f"Password{i:05d}")

        for i in range(0, self.NUM_USERS, self.NUM_USERS // num_spot_check):
            token = auth.login(f"user_{i:05d}", f"Password{i:05d}")
            self.assertGreater(len(token), 0,
                               msg=f"user_{i:05d} should receive a valid token.")


# ═══════════════════════════════════════════════════════════════════════════════
# Q15 — High-volume transfer performance test
# ═══════════════════════════════════════════════════════════════════════════════

class TestHighVolumeTransferPerformance(unittest.TestCase):
    """
    Q15: Performance test for 500 consecutive transfers.

    Requirements:
        (i)   Create two accounts with an initial balance of 1 000 000 each.
        (ii)  Perform 500 transfers of 1.0 between the two accounts.
        (iii) Assert the total balance across both accounts remains 2 000 000
              (no money is lost or created).
        (iv)  All 500 transfers must complete in under 3 seconds.
    """

    NUM_TRANSFERS = 500
    TRANSFER_AMOUNT = 1.0
    INITIAL_BALANCE = 1_000_000.0
    TIME_LIMIT_SECONDS = 3.0

    def test_high_volume_transfers_performance_and_correctness(self):
        bank = Bank()

        # ── (i) Register two users with large initial balances ─────────────────
        bank.register_user("acc_a", "SecurePassA1", initial_balance=self.INITIAL_BALANCE)
        bank.register_user("acc_b", "SecurePassB1", initial_balance=self.INITIAL_BALANCE)

        token_a = bank.login("acc_a", "SecurePassA1")
        token_b = bank.login("acc_b", "SecurePassB1")

        # ── (ii) & (iv) Perform 500 transfers and measure time ─────────────────
        start = time.perf_counter()

        for i in range(self.NUM_TRANSFERS):
            # Alternate direction: even → A→B, odd → B→A
            if i % 2 == 0:
                bank.transfer(token_a, "acc_b", self.TRANSFER_AMOUNT)
            else:
                bank.transfer(token_b, "acc_a", self.TRANSFER_AMOUNT)

        elapsed = time.perf_counter() - start

        # ── (iii) Assert no money is lost ──────────────────────────────────────
        balance_a = bank.get_balance(token_a)
        balance_b = bank.get_balance(token_b)
        total = balance_a + balance_b

        print(
            f"\n[Q15] {self.NUM_TRANSFERS} transfers in {elapsed:.4f}s  "
            f"| acc_a={balance_a:.2f}, acc_b={balance_b:.2f}, total={total:.2f}"
        )

        self.assertAlmostEqual(
            total,
            self.INITIAL_BALANCE * 2,
            places=6,
            msg=(
                f"Total balance should be {self.INITIAL_BALANCE * 2:,.0f} "
                f"but is {total:,.6f} — money was lost or created."
            ),
        )

        # ── (iv) Assert time budget ────────────────────────────────────────────
        self.assertLess(
            elapsed,
            self.TIME_LIMIT_SECONDS,
            msg=(
                f"Expected {self.NUM_TRANSFERS} transfers to complete "
                f"in < {self.TIME_LIMIT_SECONDS}s, but took {elapsed:.4f}s."
            ),
        )

    def test_unidirectional_transfers_conserve_money(self):
        """All 500 transfers in one direction; total must still be conserved."""
        bank = Bank()
        bank.register_user("sender",   "SenderPass1", initial_balance=self.INITIAL_BALANCE)
        bank.register_user("receiver", "ReceiverP1",  initial_balance=self.INITIAL_BALANCE)

        token_s = bank.login("sender",   "SenderPass1")
        token_r = bank.login("receiver", "ReceiverP1")

        for _ in range(self.NUM_TRANSFERS):
            bank.transfer(token_s, "receiver", self.TRANSFER_AMOUNT)

        total = bank.get_balance(token_s) + bank.get_balance(token_r)
        self.assertAlmostEqual(
            total,
            self.INITIAL_BALANCE * 2,
            places=6,
            msg="Total money must be conserved across all unidirectional transfers.",
        )

        expected_sender   = self.INITIAL_BALANCE - (self.NUM_TRANSFERS * self.TRANSFER_AMOUNT)
        expected_receiver = self.INITIAL_BALANCE + (self.NUM_TRANSFERS * self.TRANSFER_AMOUNT)
        self.assertAlmostEqual(bank.get_balance(token_s), expected_sender,   places=6)
        self.assertAlmostEqual(bank.get_balance(token_r), expected_receiver, places=6)


# ═══════════════════════════════════════════════════════════════════════════════
# Entry point
# ═══════════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    unittest.main(verbosity=2)
