import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { bank, ensureSeed } from "@/lib/simplibank";

type Session = { token: string; username: string } | null;

type AuthCtx = {
  session: Session;
  loading: boolean;
  refresh: number;
  bump: () => void;
  login: (u: string, p: string) => Promise<void>;
  register: (u: string, p: string, initialBalance: number) => Promise<void>;
  logout: () => void;
};

const Ctx = createContext<AuthCtx | null>(null);

export function BankProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>(null);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    ensureSeed().finally(() => setLoading(false));
  }, []);

  const bump = () => setRefresh((r) => r + 1);

  const login = async (username: string, password: string) => {
    const token = await bank.login(username, password);
    setSession({ token, username });
    bump();
  };
  const register = async (username: string, password: string, initialBalance: number) => {
    await bank.registerUser(username, password, initialBalance);
    const token = await bank.login(username, password);
    setSession({ token, username });
    bump();
  };
  const logout = () => {
    if (session) bank.logout(session.token);
    setSession(null);
    bump();
  };

  return (
    <Ctx.Provider value={{ session, loading, refresh, bump, login, register, logout }}>
      {children}
    </Ctx.Provider>
  );
}

export function useBank() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useBank must be used inside BankProvider");
  return v;
}
