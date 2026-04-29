import { Navigate } from "react-router-dom";
import { useBank } from "@/lib/bank-context";

export function RequireAuth({ children }: { children: JSX.Element }) {
  const { session, loading } = useBank();
  if (loading) return null;
  if (!session) return <Navigate to="/login" replace />;
  return children;
}
