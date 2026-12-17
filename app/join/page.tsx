"use client";

import { useState } from "react";
import AccountCard from "@/components/features/account/AccountCard";
import { useAction } from "@/components/features/account/useAction";
import { FormError, SubmitButton, TextField } from "@/components/ui/form";
import { data, NAME_MAX, type Account } from "@/lib/data";
import { t } from "@/lib/i18n";

export default function JoinPage() {
  // The demo never comes here: see lib/routes.ts
  return data.account ? <Join account={data.account} /> : null;
}

function Join({ account }: { account: Account }) {
  const { busy, error, onSubmit } = useAction();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");

  return (
    <AccountCard title={t.join.title} intro={t.join.intro}>
      {/* Once the code is accepted, SessionGate opens the profile. */}
      <form onSubmit={onSubmit(() => account.join(code, name))} className="space-y-4">
        <TextField
          label={t.join.code}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          required
        />
        <TextField
          label={t.join.name}
          autoComplete="nickname"
          maxLength={NAME_MAX}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        {error && <FormError>{error}</FormError>}
        <SubmitButton disabled={busy || !code.trim() || !name.trim()}>
          {busy ? t.account.wait : t.join.submit}
        </SubmitButton>
        <p className="text-center text-sm">
          <button
            type="button"
            onClick={() => void account.signOut()}
            className="text-charcoal/70 underline underline-offset-2"
          >
            {t.account.signOut}
          </button>
        </p>
      </form>
    </AccountCard>
  );
}
