import { useState, type FormEvent, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Navigate, useLocation, useNavigate } from "react-router-dom";

type User = { email: string };

export function useUser() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async (): Promise<User | null> => {
      const res = await fetch("/api/auth/me");
      if (res.status === 401) return null;
      if (!res.ok) throw new Error("Could not check sign-in");
      return res.json();
    },
  });
}

export function RequireUser({ children }: { children: ReactNode }) {
  const { data, isPending, error } = useUser();
  const { pathname } = useLocation();
  if (isPending) return <p>Loading...</p>;
  if (error) return <p>Could not check your sign-in. Refresh to try again.</p>;
  if (!data) return <Navigate to="/login" state={{ from: pathname }} replace />;
  return children;
}

export function LoginPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const client = useQueryClient();
  const navigate = useNavigate();
  const from = useLocation().state?.from ?? "/";

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const body = JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)));
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body,
      });
      if (!res.ok) return setMessage(await res.text());
      client.setQueryData(["me"], await res.json());
      navigate(from, { replace: true });
    } catch {
      setMessage("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const register = mode === "register";
  return (
    <form onSubmit={submit} className="panel mx-auto flex max-w-sm flex-col gap-4">
      <h1 className="text-2xl font-bold">{register ? "Create account" : "Sign in"}</h1>
      <label className="flex flex-col gap-1 text-sm text-text-secondary">
        Email
        <input name="email" type="email" required autoComplete="email" className="field text-base" />
      </label>
      <label className="flex flex-col gap-1 text-sm text-text-secondary">
        Password
        <input name="password" type="password" required minLength={8}
          autoComplete={register ? "new-password" : "current-password"} className="field text-base" />
        {register && <span className="text-xs text-text-muted">At least 8 characters.</span>}
      </label>
      {message && <p role="alert" className="rounded bg-pink/20 p-2 text-sm text-pink-light">{message}</p>}
      <button disabled={busy} className="btn-primary w-full">{busy ? "Please wait..." : "Continue"}</button>
      <button type="button" className="text-sm text-text-secondary underline hover:text-text"
        onClick={() => { setMode(register ? "login" : "register"); setMessage(""); }}>
        {register ? "Have an account? Sign in" : "New here? Create an account"}
      </button>
    </form>
  );
}