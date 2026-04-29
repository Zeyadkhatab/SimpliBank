// Browser test runner: re-implements the 15 graded test contracts from the
// 5 Python sections against the TypeScript SimpliBank core. Same intent,
// same assertions, just running in the browser for the demo.

import {
  Account, Bank, UserAuth,
  AccountLockedError, AuthenticationError, InsufficientFundsError, InvalidInputError,
} from "@/lib/simplibank";

export type TestResult = {
  id: string;
  section: string;
  title: string;
  status: "pending" | "pass" | "fail";
  durationMs?: number;
  detail?: string;
};

type TestFn = () => Promise<void> | void;
type TestDef = { id: string; section: string; title: string; fn: TestFn };

async function expectThrows(fn: () => unknown, ErrCls: new (...a: unknown[]) => Error) {
  try { await fn(); }
  catch (e) {
    if (e instanceof ErrCls) return;
    throw new Error(`Expected ${ErrCls.name}, got ${(e as Error).name}: ${(e as Error).message}`);
  }
  throw new Error(`Expected ${ErrCls.name} to be thrown.`);
}
function expectEq(actual: number, expected: number, msg = "") {
  if (Math.abs(actual - expected) > 1e-6)
    throw new Error(`${msg} expected ${expected} got ${actual}`);
}

async function sha256Hex(s: string) {
  const buf = new TextEncoder().encode(s);
  const h = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(h)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const TEST_DEFS: TestDef[] = [
  // ── Section 1 — Unit Testing ──────────────────────────────────────────────
  { id: "Q2.i", section: "1 · Unit", title: "Account: deposit of 300 increases balance",
    fn: () => { const a = new Account("alice", 500); a.deposit(300); expectEq(a.balance, 800); } },
  { id: "Q2.ii", section: "1 · Unit", title: "Account: withdraw > balance throws InsufficientFundsError",
    fn: async () => { const a = new Account("alice", 500); await expectThrows(() => a.withdraw(600), InsufficientFundsError); } },
  { id: "Q2.iii", section: "1 · Unit", title: "Account: deposit negative throws InvalidInputError",
    fn: async () => { const a = new Account("alice", 500); await expectThrows(() => a.deposit(-50), InvalidInputError); } },
  { id: "Q2.iv", section: "1 · Unit", title: "Account: negative initial balance throws InvalidInputError",
    fn: async () => { await expectThrows(() => new Account("bob", -100), InvalidInputError); } },
  { id: "Q3.i", section: "1 · Unit", title: "UserAuth: short password throws InvalidInputError",
    fn: async () => { const u = new UserAuth(); await expectThrows(() => u.register("bob", "short"), InvalidInputError); } },
  { id: "Q3.ii", section: "1 · Unit", title: "UserAuth: correct login returns non-empty token",
    fn: async () => { const u = new UserAuth(); await u.register("alice", "securepass123"); const t = await u.login("alice", "securepass123"); if (!t || typeof t !== "string") throw new Error("expected token string"); } },
  { id: "Q3.iii", section: "1 · Unit", title: "UserAuth: token invalidated after logout",
    fn: async () => { const u = new UserAuth(); await u.register("alice", "securepass123"); const t = await u.login("alice", "securepass123"); u.logout(t); if (u.isAuthenticated(t)) throw new Error("token still valid after logout"); } },
  { id: "Q3.iv", section: "1 · Unit", title: "UserAuth: duplicate username throws InvalidInputError",
    fn: async () => { const u = new UserAuth(); await u.register("alice", "securepass123"); await expectThrows(() => u.register("alice", "anotherpass1"), InvalidInputError); } },

  // ── Section 2 — Integration ───────────────────────────────────────────────
  { id: "Q5.i", section: "2 · Integration", title: "Bank: get_balance after register+login returns initial",
    fn: async () => { const b = new Bank(); await b.registerUser("alice", "alicepass1", 500); const t = await b.login("alice", "alicepass1"); expectEq(b.getBalance(t), 500); } },
  { id: "Q5.ii", section: "2 · Integration", title: "Bank: transfer updates both balances",
    fn: async () => {
      const b = new Bank();
      await b.registerUser("alice", "alicepass1", 500);
      await b.registerUser("bob", "bobpass123", 200);
      const ta = await b.login("alice", "alicepass1");
      const tb = await b.login("bob", "bobpass123");
      b.transfer(ta, "bob", 150);
      expectEq(b.getBalance(ta), 350); expectEq(b.getBalance(tb), 350);
    } },
  { id: "Q5.iii", section: "2 · Integration", title: "Bank: transfer with logged-out token throws AuthenticationError",
    fn: async () => {
      const b = new Bank();
      await b.registerUser("alice", "alicepass1", 500);
      await b.registerUser("bob", "bobpass123", 0);
      const ta = await b.login("alice", "alicepass1");
      b.logout(ta);
      await expectThrows(() => b.transfer(ta, "bob", 50), AuthenticationError);
    } },
  { id: "Q5.iv", section: "2 · Integration", title: "Bank: transfer > balance throws InsufficientFundsError",
    fn: async () => {
      const b = new Bank();
      await b.registerUser("alice", "alicepass1", 500);
      await b.registerUser("bob", "bobpass123", 0);
      const ta = await b.login("alice", "alicepass1");
      await expectThrows(() => b.transfer(ta, "bob", 9999), InsufficientFundsError);
    } },
  { id: "Q6", section: "2 · Integration", title: "Workflow: alice → bob complete journey",
    fn: async () => {
      const b = new Bank();
      await b.registerUser("alice", "aliceSecure1", 0);
      await b.registerUser("bob", "bobSecure123", 0);
      const ta = await b.login("alice", "aliceSecure1");
      b.deposit(ta, 1000); b.transfer(ta, "bob", 400);
      expectEq(b.getBalance(ta), 600);
      const tb = await b.login("bob", "bobSecure123");
      expectEq(b.getBalance(tb), 400);
      const at = b.getHistory(ta).map((x) => x.type);
      const bt = b.getHistory(tb).map((x) => x.type);
      if (!at.includes("deposit") || !at.includes("withdrawal") || !bt.includes("deposit"))
        throw new Error("history missing required types");
    } },

  // ── Section 3 — System ────────────────────────────────────────────────────
  { id: "Q8", section: "3 · System", title: "Two-user full journey with logout invalidation",
    fn: async () => {
      const b = new Bank();
      await b.registerUser("user1", "password001", 0);
      await b.registerUser("user2", "password002", 0);
      const t1 = await b.login("user1", "password001");
      const t2 = await b.login("user2", "password002");
      b.deposit(t1, 800); b.deposit(t2, 200);
      b.transfer(t1, "user2", 300);
      expectEq(b.getBalance(t1), 500); expectEq(b.getBalance(t2), 500);
      b.logout(t1); b.logout(t2);
      if (b.isAuthenticated(t1) || b.isAuthenticated(t2)) throw new Error("tokens still valid");
      await expectThrows(() => b.getBalance(t1), AuthenticationError);
    } },
  { id: "Q9", section: "3 · System", title: "Three-user chain transfer A→B→C→A conserves money",
    fn: async () => {
      const b = new Bank();
      await b.registerUser("userA", "passForA1", 1000);
      await b.registerUser("userB", "passForB1", 500);
      await b.registerUser("userC", "passForC1", 0);
      const a = await b.login("userA", "passForA1");
      const bb = await b.login("userB", "passForB1");
      const c = await b.login("userC", "passForC1");
      b.transfer(a, "userB", 300); b.transfer(bb, "userC", 200); b.transfer(c, "userA", 100);
      expectEq(b.getBalance(a), 800); expectEq(b.getBalance(bb), 600); expectEq(b.getBalance(c), 100);
      expectEq(b.getBalance(a) + b.getBalance(bb) + b.getBalance(c), 1500);
    } },

  // ── Section 4 — Security ──────────────────────────────────────────────────
  { id: "Q11.i", section: "4 · Security", title: "get_balance with invalid token throws AuthenticationError",
    fn: async () => {
      const b = new Bank();
      await b.registerUser("alice", "aliceSecure1", 500);
      await expectThrows(() => b.getBalance("totally_invalid"), AuthenticationError);
    } },
  { id: "Q11.ii", section: "4 · Security", title: "5 wrong logins → 6th throws AccountLockedError even with correct password",
    fn: async () => {
      const b = new Bank();
      await b.registerUser("alice", "aliceSecure1", 500);
      for (let i = 0; i < 5; i++) {
        try { await b.login("alice", "wrongpassword!"); } catch { /* expected */ }
      }
      await expectThrows(() => b.login("alice", "aliceSecure1"), AccountLockedError);
    } },
  { id: "Q11.iii", section: "4 · Security", title: "Logged-out token cannot transfer",
    fn: async () => {
      const b = new Bank();
      await b.registerUser("alice", "aliceSecure1", 500);
      await b.registerUser("bob", "bobSecure123", 0);
      const t = await b.login("alice", "aliceSecure1");
      b.logout(t);
      await expectThrows(() => b.transfer(t, "bob", 100), AuthenticationError);
    } },
  { id: "Q11.iv", section: "4 · Security", title: "Stored password is SHA-256 hash, never plaintext",
    fn: async () => {
      const u = new UserAuth();
      const pw = "mySecretPass";
      await u.register("testuser", pw);
      const stored = u.getStoredHash("testuser");
      if (stored === pw) throw new Error("stored == plaintext!");
      const expected = await sha256Hex(pw);
      if (stored !== expected) throw new Error("hash mismatch");
    } },
  { id: "Q12", section: "4 · Security", title: "Fixed login: hash-vs-hash comparison + lockout",
    fn: async () => {
      const u = new UserAuth();
      await u.register("alice", "aliceSecure1");
      const t = await u.login("alice", "aliceSecure1");
      if (!t.length) throw new Error("no token");
      await expectThrows(() => u.login("alice", "wrongpassword"), AuthenticationError);
      for (let i = 0; i < 5; i++) {
        try { await u.login("alice", "badpassword!"); } catch { /* */ }
      }
      await expectThrows(() => u.login("alice", "aliceSecure1"), AccountLockedError);
    } },

  // ── Section 5 — Performance ───────────────────────────────────────────────
  { id: "Q14", section: "5 · Performance", title: "1 000 user registrations < 5 s",
    fn: async () => {
      const u = new UserAuth();
      const start = performance.now();
      for (let i = 0; i < 1000; i++) {
        await u.register(`user_${i}`, `Password${i.toString().padStart(5, "0")}`);
      }
      const elapsed = performance.now() - start;
      if (elapsed > 5000) throw new Error(`took ${elapsed.toFixed(0)}ms`);
    } },
  { id: "Q15", section: "5 · Performance", title: "500 transfers < 3 s, total balance conserved",
    fn: async () => {
      const b = new Bank();
      await b.registerUser("acc_a", "SecurePassA1", 1_000_000);
      await b.registerUser("acc_b", "SecurePassB1", 1_000_000);
      const ta = await b.login("acc_a", "SecurePassA1");
      const tb = await b.login("acc_b", "SecurePassB1");
      const start = performance.now();
      for (let i = 0; i < 500; i++) {
        if (i % 2 === 0) b.transfer(ta, "acc_b", 1);
        else b.transfer(tb, "acc_a", 1);
      }
      const elapsed = performance.now() - start;
      const total = b.getBalance(ta) + b.getBalance(tb);
      if (Math.abs(total - 2_000_000) > 1e-6) throw new Error(`money lost: ${total}`);
      if (elapsed > 3000) throw new Error(`took ${elapsed.toFixed(0)}ms`);
    } },
];

export async function runOne(def: TestDef): Promise<TestResult> {
  const t0 = performance.now();
  try {
    await def.fn();
    return { id: def.id, section: def.section, title: def.title, status: "pass", durationMs: performance.now() - t0 };
  } catch (e) {
    return { id: def.id, section: def.section, title: def.title, status: "fail", durationMs: performance.now() - t0, detail: (e as Error).message };
  }
}
