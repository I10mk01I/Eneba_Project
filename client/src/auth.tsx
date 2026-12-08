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
  const client = useQueryClient();
  const navigate = useNavigate();
  const from = useLocation().state?.from ?? "/";

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)));
    const res = await fetch(`/api/auth/${mode}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body,
    });
    if (!res.ok) return setMessage(await res.text());
    client.setQueryData(["me"], await res.json());
    navigate(from, { replace: true });
  }

  const input = "rounded bg-white p-2 text-black";
  return (
    <form onSubmit={submit} className="mx-auto flex max-w-sm flex-col gap-3">
      <h1 className="text-2xl font-bold">{mode === "login" ? "Sign in" : "Create account"}</h1>
      <input name="email" type="email" required placeholder="Email" className={input} />
      <input name="password" type="password" required minLength={8} placeholder="Password" className={input} />
      {message && <p role="alert">{message}</p>}
      <button className="rounded bg-accent p-2 font-bold text-black">Continue</button>
      <button type="button" onClick={() => setMode(mode === "login" ? "register" : "login")}>
        {mode === "login" ? "New here? Create an account" : "Have an account? Sign in"}
      </button>
    </form>
  );
}