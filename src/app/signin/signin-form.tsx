"use client";

import { useEffect, useState } from "react";
import { AlertCircle, KeyRound, Mail, MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BlobBuddy } from "@/components/stickers/stickers";
import { Button } from "@/components/ui/button";

const RESEND_SECONDS = 60;
/** Must match Supabase > Authentication > Providers > Email > "Email OTP Length". */
const CODE_LENGTH = 6;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function otpErrorMessage(err: { status?: number; code?: string; message: string }): string {
  if (err.status === 429 || err.code?.includes("rate_limit")) {
    return "We've sent a few emails already. Please wait a minute, then try again.";
  }
  if (err.code === "email_address_invalid" || err.status === 400) {
    return "That email address doesn't look right. Check it and try again.";
  }
  return "We couldn't send the email just now. Check your connection and try again.";
}

function codeErrorMessage(err: { status?: number; code?: string }): string {
  if (err.status === 429 || err.code?.includes("rate_limit")) {
    return "Too many tries. Please wait a minute, then try again.";
  }
  if (err.code === "otp_expired" || err.status === 403 || err.status === 400) {
    return "That code didn't work. Check the newest email from us, or send a new one.";
  }
  return "We couldn't check the code just now. Check your connection and try again.";
}

export function SignInForm({ next, linkError }: { next: string; linkError: boolean }) {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(
    linkError ? "That sign-in link has expired or was opened in a different browser. Send yourself a new one." : null,
  );
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const send = async (address: string) => {
    setSending(true);
    setError(null);
    const redirect = new URL("/auth/callback", window.location.origin);
    if (next !== "/map") redirect.searchParams.set("next", next);
    const { error: err } = await createClient().auth.signInWithOtp({
      email: address,
      options: { emailRedirectTo: redirect.toString(), shouldCreateUser: true },
    });
    setSending(false);
    if (err) {
      setError(otpErrorMessage(err));
      return;
    }
    setSentTo(address);
    setCooldown(RESEND_SECONDS);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const address = email.trim().toLowerCase();
    if (!EMAIL_RE.test(address)) {
      setError("That email address doesn't look right. Check it and try again.");
      return;
    }
    void send(address);
  };

  const sharing = next.startsWith("/share");

  return (
    <div className="relative overflow-hidden rounded-card border-2 border-hairline bg-white p-6 shadow-soft-sm sm:p-8">
      {sentTo ? (
        <div className="text-center" aria-live="polite">
          <span className="mx-auto mb-5 grid size-20 animate-pop-in place-items-center rounded-full bg-mint">
            <MailCheck className="size-9 text-deep" aria-hidden />
          </span>
          <h1 className="text-2xl text-ink">Check your email</h1>
          <p className="mt-3 text-ink-70">
            We sent a sign-in link to <span className="break-all text-ink">{sentTo}</span>. Tap it to carry on.
          </p>
          <p className="mt-2 text-sm text-ink-70">It can take a minute to arrive, so check your spam folder too.</p>
          <CodeEntry email={sentTo} next={next} />
          {error ? <ErrorNote message={error} /> : null}
          <div className="mt-6 flex flex-col gap-2">
            <Button
              variant="outline"
              onClick={() => void send(sentTo)}
              disabled={cooldown > 0}
              loading={sending}
            >
              {cooldown > 0 ? `Send again in ${cooldown}s` : "Send the link again"}
            </Button>
            <Button
              variant="subtle"
              onClick={() => {
                setSentTo(null);
                setError(null);
              }}
            >
              Use a different email
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate>
          <BlobBuddy mood="happy" className="mx-auto mb-5 h-16 w-24 animate-float" />
          <h1 className="text-center text-2xl text-ink sm:text-3xl">
            {sharing ? "Sign in to share food" : "Sign in to FridgeMap"}
          </h1>
          <p className="mx-auto mt-2 max-w-xs text-center text-ink-70">
            No password needed. We&apos;ll email you a link that signs you in.
          </p>

          <label htmlFor="email" className="mt-7 block text-sm text-ink-70">
            Your email
          </label>
          <div className="mt-2 flex h-14 items-center gap-3 rounded-full border-2 border-hairline bg-paper px-5 focus-within:border-deep/50">
            <Mail className="size-5 shrink-0 text-ink-muted" aria-hidden />
            <input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "signin-error" : undefined}
              className="h-full min-w-0 flex-1 bg-transparent text-lg text-ink outline-none placeholder:text-ink-muted"
            />
          </div>
          {error ? <ErrorNote message={error} id="signin-error" /> : null}

          <Button type="submit" size="lg" className="mt-5 w-full" loading={sending} arrow={!sending}>
            Email me a sign-in link
          </Button>
          <p className="mt-5 text-center text-xs leading-relaxed text-ink-muted">
            Browsing food never needs an account. You only sign in to share food or reserve a portion.
          </p>
        </form>
      )}
    </div>
  );
}

/**
 * The email also carries a short code. Typing it signs you in right here, which helps when the
 * link opens in another browser or on another device. It submits by itself once complete.
 */
function CodeEntry({ email, next }: { email: string; next: string }) {
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const verify = async (token: string) => {
    setChecking(true);
    setError(null);
    const { error: err } = await createClient().auth.verifyOtp({ email, token, type: "email" });
    if (err) {
      setChecking(false);
      setError(codeErrorMessage(err));
      setCode("");
      return;
    }
    // A full load so every server component sees the new session.
    window.location.assign(next);
  };

  const onChange = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, CODE_LENGTH);
    setCode(digits);
    if (error) setError(null);
    if (digits.length === CODE_LENGTH && !checking) void verify(digits);
  };

  return (
    <form
      className="mt-5 rounded-card-sm bg-section px-4 py-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (code.length === CODE_LENGTH && !checking) void verify(code);
      }}
      noValidate
    >
      <label htmlFor="signin-code" className="block text-sm text-ink-70">
        Link not working? Type the {CODE_LENGTH}-digit code from the email.
      </label>
      <div className="mx-auto mt-3 flex h-14 max-w-60 items-center gap-3 rounded-full border-2 border-hairline bg-white px-5 focus-within:border-deep/50">
        <KeyRound className="size-5 shrink-0 text-ink-muted" aria-hidden />
        <input
          id="signin-code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={CODE_LENGTH + 4}
          value={code}
          disabled={checking}
          onChange={(e) => onChange(e.target.value)}
          placeholder={"0".repeat(CODE_LENGTH)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "signin-code-error" : undefined}
          className="h-full w-full min-w-0 bg-transparent text-center font-mono text-2xl tracking-[0.3em] text-ink outline-none placeholder:text-ink-muted/50 disabled:opacity-60"
        />
      </div>
      {checking ? (
        <p className="mt-2 text-sm text-ink-70" aria-live="polite">
          Signing you in…
        </p>
      ) : null}
      {error ? <ErrorNote message={error} id="signin-code-error" /> : null}
    </form>
  );
}

function ErrorNote({ message, id }: { message: string; id?: string }) {
  return (
    <p id={id} role="alert" className="mt-3 flex items-start gap-2 rounded-card-sm bg-blush px-4 py-3 text-left text-sm text-ink">
      <AlertCircle className="mt-0.5 size-4 shrink-0 text-error" aria-hidden />
      {message}
    </p>
  );
}
