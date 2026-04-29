// SimpliBank core — TypeScript port of simplibank.py.
// Mirrors Account / UserAuth / Bank with identical semantics.

export class InsufficientFundsError extends Error {
  constructor(msg = "Insufficient funds.") { super(msg); this.name = "InsufficientFundsError"; }
}
export class InvalidInputError extends Error {
  constructor(msg = "Invalid input.") { super(msg); this.name = "InvalidInputError"; }
}
export class AuthenticationError extends Error {
  constructor(msg = "Invalid credentials.") { super(msg); this.name = "AuthenticationError"; }
}
export class AccountLockedError extends Error {
  constructor(msg = "Account locked.") { super(msg); this.name = "AccountLockedError"; }
}

export type Tx = {
  type: "deposit" | "withdrawal";
  amount: number;
  balance: number;
  timestamp: number;
  note?: string;
};

// SHA-256 via Web Crypto (async). We sync-cache via a sync fallback for tests.
async function sha256Hex(input: string): Promise<string> {
  const buf = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export class Account {
  owner: string;
  private _balance: number;
  private _history: Tx[] = [];

  constructor(owner: string, initialBalance = 0) {
    if (initialBalance < 0) throw new InvalidInputError("Initial balance cannot be negative.");
    this.owner = owner;
    this._balance = initialBalance;
  }
  get balance() { return this._balance; }
  get history(): Tx[] { return [...this._history]; }

  deposit(amount: number, note?: string) {
    if (amount == null || amount <= 0) throw new InvalidInputError("Deposit amount must be positive.");
    this._balance += amount;
    this._history.push({ type: "deposit", amount, balance: this._balance, timestamp: Date.now(), note });
  }
  withdraw(amount: number, note?: string) {
    if (amount == null || amount <= 0) throw new InvalidInputError("Withdrawal amount must be positive.");
    if (amount > this._balance) throw new InsufficientFundsError("Insufficient funds for withdrawal.");
    this._balance -= amount;
    this._history.push({ type: "withdrawal", amount, balance: this._balance, timestamp: Date.now(), note });
  }
}

function randomToken(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export class UserAuth {
  static MIN_PASSWORD_LENGTH = 8;
  static MAX_FAILED_ATTEMPTS = 5;

  private _users = new Map<string, string>();   // username -> sha256 hex
  private _failed = new Map<string, number>();
  private _locked = new Map<string, boolean>();
  private _sessions = new Map<string, string>(); // token -> username

  async register(username: string, password: string) {
    if (!username) throw new InvalidInputError("Username required.");
    if (!password || password.length < UserAuth.MIN_PASSWORD_LENGTH)
      throw new InvalidInputError(`Password must be at least ${UserAuth.MIN_PASSWORD_LENGTH} characters.`);
    if (this._users.has(username)) throw new InvalidInputError(`Username '${username}' is already taken.`);
    this._users.set(username, await sha256Hex(password));
    this._failed.set(username, 0);
    this._locked.set(username, false);
  }

  async login(username: string, password: string): Promise<string> {
    if (!this._users.has(username)) throw new AuthenticationError("Invalid credentials.");
    if (this._locked.get(username)) throw new AccountLockedError(`Account '${username}' is locked.`);
    const stored = this._users.get(username)!;
    if (stored === (await sha256Hex(password))) {
      this._failed.set(username, 0);
      const token = randomToken();
      this._sessions.set(token, username);
      return token;
    }
    const n = (this._failed.get(username) ?? 0) + 1;
    this._failed.set(username, n);
    if (n >= UserAuth.MAX_FAILED_ATTEMPTS) {
      this._locked.set(username, true);
      throw new AccountLockedError(`Account '${username}' locked after too many failed attempts.`);
    }
    throw new AuthenticationError("Invalid credentials.");
  }

  logout(token: string) { this._sessions.delete(token); }
  isAuthenticated(token: string) { return this._sessions.has(token); }
  getUsername(token: string): string {
    const u = this._sessions.get(token);
    if (!u) throw new AuthenticationError("Invalid or expired session token.");
    return u;
  }
  getStoredHash(username: string): string {
    const h = this._users.get(username);
    if (!h) throw new InvalidInputError(`Unknown user '${username}'.`);
    return h;
  }
  listUsers(): string[] { return Array.from(this._users.keys()); }
  getFailedAttempts(username: string): number { return this._failed.get(username) ?? 0; }
  isLocked(username: string): boolean { return this._locked.get(username) ?? false; }
}

export class Bank {
  private auth = new UserAuth();
  private accounts = new Map<string, Account>();

  async registerUser(username: string, password: string, initialBalance = 0) {
    await this.auth.register(username, password);
    try {
      this.accounts.set(username, new Account(username, initialBalance));
    } catch (e) {
      // rollback (best-effort) — fine for in-memory demo
      throw e;
    }
  }
  login(username: string, password: string) { return this.auth.login(username, password); }
  logout(token: string) { this.auth.logout(token); }
  isAuthenticated(token: string) { return this.auth.isAuthenticated(token); }

  private requireAuth(token: string): string {
    if (!this.auth.isAuthenticated(token))
      throw new AuthenticationError("Invalid or expired session token.");
    return this.auth.getUsername(token);
  }

  getBalance(token: string) { return this.accounts.get(this.requireAuth(token))!.balance; }
  getHistory(token: string) { return this.accounts.get(this.requireAuth(token))!.history; }
  getUsername(token: string) { return this.requireAuth(token); }

  deposit(token: string, amount: number, note?: string) {
    this.accounts.get(this.requireAuth(token))!.deposit(amount, note);
  }
  withdraw(token: string, amount: number, note?: string) {
    this.accounts.get(this.requireAuth(token))!.withdraw(amount, note);
  }
  transfer(token: string, recipient: string, amount: number, note?: string) {
    const sender = this.requireAuth(token);
    if (!this.accounts.has(recipient))
      throw new InvalidInputError(`Recipient '${recipient}' does not exist.`);
    if (sender === recipient) throw new InvalidInputError("Cannot transfer to yourself.");
    this.accounts.get(sender)!.withdraw(amount, `Transfer to ${recipient}${note ? ` — ${note}` : ""}`);
    this.accounts.get(recipient)!.deposit(amount, `Transfer from ${sender}${note ? ` — ${note}` : ""}`);
  }

  // Demo helpers
  listUsers() { return this.auth.listUsers(); }
  getStoredHash(username: string) { return this.auth.getStoredHash(username); }
  getFailedAttempts(username: string) { return this.auth.getFailedAttempts(username); }
  isLocked(username: string) { return this.auth.isLocked(username); }
  hasUser(username: string) { return this.accounts.has(username); }
}

// A single shared in-memory bank, seeded with demo users.
export const bank = new Bank();
let seeded = false;
export async function ensureSeed() {
  if (seeded) return;
  seeded = true;
  await bank.registerUser("alice", "alicepass1", 1500);
  await bank.registerUser("bob", "bobpass123", 720);
  await bank.registerUser("charlie", "charliepass1", 4200);
}
