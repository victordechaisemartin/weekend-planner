"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { data } from "@/lib/data";
import { useSession } from "@/lib/data/hooks";
import { JOIN, WELCOME } from "@/lib/routes";

/**
 * Keeps people on the right step: sign in, enter the invite code, come in.
 * The demo has no accounts, so it has no gate.
 */
export default function SessionGate() {
  return data.account ? <Gate /> : null;
}

function Gate() {
  const status = useSession().session?.status;
  const path = usePathname();
  const router = useRouter();

  useEffect(() => {
    // The sign-in page decides for itself: choosing a new password happens
    // while already signed in.
    if (!status || path === "/auth") return;
    if (status === "signed-out") router.replace("/auth");
    if (status === "not-joined" && path !== JOIN) router.replace(JOIN);
    if (status === "ready" && path === JOIN) router.replace(WELCOME);
  }, [status, path, router]);

  return null;
}
