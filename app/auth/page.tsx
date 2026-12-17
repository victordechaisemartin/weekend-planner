"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AccountCard from "@/components/features/account/AccountCard";
import { useAction } from "@/components/features/account/useAction";
import { FormError, SubmitButton, TextField } from "@/components/ui/form";
import { data, type Account } from "@/lib/data";
import { useSession } from "@/lib/data/hooks";
import { t } from "@/lib/i18n";
import { HOME, JOIN } from "@/lib/routes";
import { weekend } from "@/weekend.config";

type Step = "sign-in" | "sign-up" | "check-email" | "forgot" | "verify" | "reset";

const MIN_PASSWORD = 8;

export default function AuthPage() {
  // The demo never comes here: see lib/routes.ts
  return data.account ? <SignIn account={data.account} /> : null;
}

function SignIn({ account }: { account: Account }) {
  const router = useRouter();
  const { session } = useSession();
  const { busy, error, setError, onSubmit } = useAction();
  const [step, setStep] = useState<Step>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [code, setCode] = useState("");

  useEffect(() => account.onRecovery(() => setStep("reset")), [account]);

  // Signing in, here or in another tab, opens the app. A password change also
  // signs people in, but they still have to choose the new password.
  const status = session?.status ?? "signed-out";
  const changingPassword = step === "verify" || step === "reset";
  useEffect(() => {
    if (status === "signed-out" || changingPassword) return;
    router.replace(status === "not-joined" ? JOIN : HOME);
  }, [status, changingPassword, router]);

  function go(next: Step) {
    setStep(next);
    setError("");
    setPassword("");
    setConfirmation("");
    setCode("");
  }

  const emailField = (
    <TextField
      label={t.account.email}
      type="email"
      autoComplete="email"
      placeholder={t.account.emailHint}
      value={email}
      onChange={(e) => setEmail(e.target.value)}
      required
    />
  );
  const link = (label: string, next: Step) => (
    <button
      type="button"
      onClick={() => go(next)}
      className="font-semibold text-berry underline underline-offset-2"
    >
      {label}
    </button>
  );
  const problem = error && <FormError>{error}</FormError>;
  const footer = "text-center text-sm text-charcoal/70";

  switch (step) {
    case "sign-in":
      return (
        <AccountCard title={t.account.signInTitle}>
          <form onSubmit={onSubmit(() => account.signIn(email, password))} className="space-y-4">
            {emailField}
            <TextField
              label={t.account.password}
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {problem}
            <SubmitButton disabled={busy}>{busy ? t.account.wait : t.account.signIn}</SubmitButton>
            <p className={footer}>{link(t.account.forgot, "forgot")}</p>
            <p className={footer}>
              {t.account.noAccount} {link(t.account.toSignUp, "sign-up")}
            </p>
          </form>
        </AccountCard>
      );

    case "sign-up":
      return (
        <AccountCard title={t.account.signUpTitle(weekend.name)} intro={t.account.signUpIntro}>
          <form
            onSubmit={onSubmit(async () => {
              if ((await account.signUp(email, password)) === "check-email") go("check-email");
            })}
            className="space-y-4"
          >
            {emailField}
            <TextField
              label={t.account.password}
              hint={t.account.passwordRule}
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSWORD}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {problem}
            <SubmitButton disabled={busy}>{busy ? t.account.wait : t.account.signUp}</SubmitButton>
            <p className={footer}>
              {t.account.hasAccount} {link(t.account.signIn, "sign-in")}
            </p>
          </form>
        </AccountCard>
      );

    case "check-email":
      return (
        <AccountCard title={t.account.checkEmailTitle} intro={t.account.checkEmail}>
          <p className={footer}>{link(t.account.backToSignIn, "sign-in")}</p>
        </AccountCard>
      );

    case "forgot":
      return (
        <AccountCard title={t.account.forgotTitle} intro={t.account.forgotIntro}>
          <form
            onSubmit={onSubmit(async () => {
              await account.sendCode(email);
              go("verify");
            })}
            className="space-y-4"
          >
            {emailField}
            {problem}
            <SubmitButton disabled={busy}>{busy ? t.account.wait : t.account.sendCode}</SubmitButton>
            <p className={footer}>{link(t.account.backToSignIn, "sign-in")}</p>
          </form>
        </AccountCard>
      );

    case "verify":
      return (
        <AccountCard title={t.account.verifyTitle} intro={t.account.verifyIntro(email)}>
          <form
            onSubmit={onSubmit(async () => {
              await account.verifyCode(email, code);
              go("reset");
            })}
            className="space-y-4"
          >
            <TextField
              label={t.account.code}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6,10}"
              maxLength={10}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className="text-center font-mono text-xl tracking-widest"
              required
            />
            {problem}
            <SubmitButton disabled={busy}>{busy ? t.account.wait : t.account.verify}</SubmitButton>
            <p className={footer}>{link(t.account.backToSignIn, "sign-in")}</p>
          </form>
        </AccountCard>
      );

    case "reset": {
      const different = confirmation !== "" && confirmation !== password;
      return (
        <AccountCard title={t.account.resetTitle}>
          <form
            onSubmit={onSubmit(async () => {
              if (password !== confirmation) return;
              await account.setPassword(password);
              router.replace(HOME);
            })}
            className="space-y-4"
          >
            <TextField
              label={t.account.newPassword}
              hint={t.account.passwordRule}
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSWORD}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <TextField
              label={t.account.confirmPassword}
              type="password"
              autoComplete="new-password"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              error={different ? t.account.mismatch : undefined}
              required
            />
            {problem}
            <SubmitButton disabled={busy || different}>
              {busy ? t.account.wait : t.account.reset}
            </SubmitButton>
          </form>
        </AccountCard>
      );
    }
  }
}
