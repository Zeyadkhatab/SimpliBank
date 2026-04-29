"""
simplibank.py — SimpliBank Online Banking System
CS 311 reference implementation.

Components:
    Account   — deposit / withdraw / balance / history
    UserAuth  — register / login / logout / hashed passwords / brute-force lockout
    Bank      — façade combining UserAuth + Account, supports transfers
"""

from __future__ import annotations

import hashlib
import secrets
import time
from typing import Dict, List


# ─── Custom exceptions ────────────────────────────────────────────────────────
class InsufficientFundsError(Exception):
    """Raised when a withdrawal/transfer exceeds the available balance."""


class InvalidInputError(Exception):
    """Raised on invalid user input (negative amount, bad password, dup user…)."""


class AuthenticationError(Exception):
    """Raised on bad credentials or invalid/expired session token."""


class AccountLockedError(Exception):
    """Raised when an account is locked after too many failed login attempts."""


# ─── Account ──────────────────────────────────────────────────────────────────
class Account:
    """Bank account with deposit, withdrawal and transaction history."""

    def __init__(self, owner: str, initial_balance: float = 0.0):
        if initial_balance < 0:
            raise InvalidInputError("Initial balance cannot be negative.")
        self.owner: str = owner
        self._balance: float = float(initial_balance)
        self._history: List[dict] = []

    # public read-only views
    @property
    def balance(self) -> float:
        return self._balance

    @property
    def history(self) -> List[dict]:
        return list(self._history)

    def deposit(self, amount: float) -> None:
        if amount is None or amount <= 0:
            raise InvalidInputError("Deposit amount must be positive.")
        self._balance += float(amount)
        self._history.append({
            "type": "deposit",
            "amount": float(amount),
            "balance": self._balance,
            "timestamp": time.time(),
        })

    def withdraw(self, amount: float) -> None:
        if amount is None or amount <= 0:
            raise InvalidInputError("Withdrawal amount must be positive.")
        if amount > self._balance:
            raise InsufficientFundsError("Insufficient funds for withdrawal.")
        self._balance -= float(amount)
        self._history.append({
            "type": "withdrawal",
            "amount": float(amount),
            "balance": self._balance,
            "timestamp": time.time(),
        })


# ─── UserAuth ─────────────────────────────────────────────────────────────────
class UserAuth:
    """Registration, hashed-password login, sessions and brute-force lockout."""

    MIN_PASSWORD_LENGTH = 8
    MAX_FAILED_ATTEMPTS = 5

    def __init__(self):
        self._users: Dict[str, str] = {}          # username → sha256 hash
        self._failed: Dict[str, int] = {}
        self._locked: Dict[str, bool] = {}
        self._sessions: Dict[str, str] = {}       # token → username

    @staticmethod
    def _hash(password: str) -> str:
        return hashlib.sha256(password.encode()).hexdigest()

    def register(self, username: str, password: str) -> None:
        if not username or not isinstance(username, str):
            raise InvalidInputError("Username must be a non-empty string.")
        if not isinstance(password, str) or len(password) < self.MIN_PASSWORD_LENGTH:
            raise InvalidInputError(
                f"Password must be at least {self.MIN_PASSWORD_LENGTH} characters."
            )
        if username in self._users:
            raise InvalidInputError(f"Username '{username}' is already taken.")
        self._users[username] = self._hash(password)
        self._failed[username] = 0
        self._locked[username] = False

    def login(self, username: str, password: str) -> str:
        if username not in self._users:
            raise AuthenticationError("Invalid credentials.")
        if self._locked.get(username, False):
            raise AccountLockedError(f"Account '{username}' is locked.")
        if self._users[username] == self._hash(password):
            self._failed[username] = 0
            token = secrets.token_hex(16)
            self._sessions[token] = username
            return token
        # failed
        self._failed[username] = self._failed.get(username, 0) + 1
        if self._failed[username] >= self.MAX_FAILED_ATTEMPTS:
            self._locked[username] = True
            raise AccountLockedError(
                f"Account '{username}' locked after too many failed attempts."
            )
        raise AuthenticationError("Invalid credentials.")

    def logout(self, token: str) -> None:
        self._sessions.pop(token, None)

    def is_authenticated(self, token: str) -> bool:
        return token in self._sessions

    def get_username(self, token: str) -> str:
        if token not in self._sessions:
            raise AuthenticationError("Invalid or expired session token.")
        return self._sessions[token]

    def get_stored_password_hash(self, username: str) -> str:
        if username not in self._users:
            raise InvalidInputError(f"Unknown user '{username}'.")
        return self._users[username]


# ─── Bank façade ──────────────────────────────────────────────────────────────
class Bank:
    """Top-level banking system combining UserAuth and Account."""

    def __init__(self):
        self._auth = UserAuth()
        self._accounts: Dict[str, Account] = {}

    # ── auth passthrough ──────────────────────────────────────────────────────
    def register_user(self, username: str, password: str,
                      initial_balance: float = 0.0) -> None:
        self._auth.register(username, password)
        try:
            self._accounts[username] = Account(username, initial_balance)
        except InvalidInputError:
            # rollback registration so state stays consistent
            self._auth._users.pop(username, None)
            self._auth._failed.pop(username, None)
            self._auth._locked.pop(username, None)
            raise

    def login(self, username: str, password: str) -> str:
        return self._auth.login(username, password)

    def logout(self, token: str) -> None:
        self._auth.logout(token)

    def is_authenticated(self, token: str) -> bool:
        return self._auth.is_authenticated(token)

    # ── account operations (require auth) ─────────────────────────────────────
    def _require_auth(self, token: str) -> str:
        if not self._auth.is_authenticated(token):
            raise AuthenticationError("Invalid or expired session token.")
        return self._auth.get_username(token)

    def get_balance(self, token: str) -> float:
        username = self._require_auth(token)
        return self._accounts[username].balance

    def get_history(self, token: str) -> List[dict]:
        username = self._require_auth(token)
        return self._accounts[username].history

    def deposit(self, token: str, amount: float) -> None:
        username = self._require_auth(token)
        self._accounts[username].deposit(amount)

    def withdraw(self, token: str, amount: float) -> None:
        username = self._require_auth(token)
        self._accounts[username].withdraw(amount)

    def transfer(self, token: str, recipient: str, amount: float) -> None:
        sender = self._require_auth(token)
        if recipient not in self._accounts:
            raise InvalidInputError(f"Recipient '{recipient}' does not exist.")
        if sender == recipient:
            raise InvalidInputError("Cannot transfer to the same account.")
        # withdraw first (raises InsufficientFundsError before any side-effect)
        self._accounts[sender].withdraw(amount)
        self._accounts[recipient].deposit(amount)
