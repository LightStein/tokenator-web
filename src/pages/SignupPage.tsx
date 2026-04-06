import { useCallback, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "@/context/AuthContext";
import { ApiClientError } from "@/api/client";

export function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { signup } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      setError("");
      setIsSubmitting(true);

      try {
        await signup(
          email,
          password,
          displayName || undefined,
          inviteCode || undefined,
        );
        navigate("/");
      } catch (err) {
        if (err instanceof ApiClientError) {
          if (err.status === 409) {
            setError("An account with this email already exists.");
          } else {
            setError(err.message);
          }
        } else {
          setError("Unable to create account. Please try again.");
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [email, password, displayName, inviteCode, signup, navigate],
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a] px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-lg font-bold text-white">
            SI
          </div>
          <h1 className="text-xl font-semibold text-gray-100">
            Create your account
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Get 10,000 starter credits to begin chatting
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-gray-300"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
              autoComplete="email"
              className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-sm text-gray-100 placeholder-gray-500 focus:border-accent/50 focus:outline-none focus:ring-1 focus:ring-accent/50"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label
              htmlFor="display-name"
              className="mb-1.5 block text-sm font-medium text-gray-300"
            >
              Display name{" "}
              <span className="text-gray-600">(optional)</span>
            </label>
            <input
              id="display-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              autoComplete="name"
              className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-sm text-gray-100 placeholder-gray-500 focus:border-accent/50 focus:outline-none focus:ring-1 focus:ring-accent/50"
              placeholder="How should we call you?"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-gray-300"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="new-password"
              minLength={8}
              className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-sm text-gray-100 placeholder-gray-500 focus:border-accent/50 focus:outline-none focus:ring-1 focus:ring-accent/50"
              placeholder="At least 8 characters"
            />
          </div>

          <div>
            <label
              htmlFor="invite-code"
              className="mb-1.5 block text-sm font-medium text-gray-300"
            >
              Invite code{" "}
              <span className="text-gray-600">(required for beta)</span>
            </label>
            <input
              id="invite-code"
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-sm text-gray-100 placeholder-gray-500 focus:border-accent/50 focus:outline-none focus:ring-1 focus:ring-accent/50"
              placeholder="Enter your invite code"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-accent py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            {isSubmitting ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-medium text-accent hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
