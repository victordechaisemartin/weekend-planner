"use client";

import { useState } from "react";
import Link from "next/link";
import LoadFailed from "@/components/ui/LoadFailed";
import { data, type Picture, type Pin } from "@/lib/data";
import { useLive, useSession } from "@/lib/data/hooks";
import { downloadFile } from "@/lib/download";
import { explain, t } from "@/lib/i18n";
import { drawSiteMap } from "@/lib/site-map-file";
import { slug } from "@/lib/weekend";
import { weekend } from "@/weekend.config";
import SiteMap from "./SiteMap";

export default function VenueTab({ onMessage }: { onMessage: (text: string) => void }) {
  const { isAdmin } = useSession();
  const site = useLive(data.siteMap.get, data.siteMap.subscribe);
  const [busy, setBusy] = useState(false);

  async function download(picture: Picture, pins: Pin[]) {
    setBusy(true);
    try {
      downloadFile(`${slug(weekend.name)}-${t.siteMap.file}.jpg`, await drawSiteMap(picture, pins));
    } catch (error) {
      console.error(error);
      onMessage(explain(error));
    } finally {
      setBusy(false);
    }
  }

  if (!site.value) {
    return site.failed ? (
      <LoadFailed onRetry={site.reload} />
    ) : (
      <div aria-hidden className="h-64 animate-pulse rounded-sticker border-3 border-ink/20 bg-sun/20" />
    );
  }

  const { picture, pins } = site.value;
  return (
    <>
      {picture ? (
        <SiteMap picture={picture} pins={pins}>
          <button
            type="button"
            disabled={busy}
            onClick={() => void download(picture, pins)}
            className="press rounded-full border-3 border-ink bg-sun px-4 py-2 text-sm font-bold text-ink shadow-sticker disabled:opacity-40"
          >
            {busy ? t.siteMap.preparing : t.siteMap.download}
          </button>
        </SiteMap>
      ) : (
        <p className="py-14 text-center text-sm text-ink/60">{t.siteMap.soon}</p>
      )}
      {isAdmin && (
        <p className="text-center">
          <Link href="/admin/map" className="text-sm font-bold text-ink underline underline-offset-2">
            {t.siteMap.manage}
          </Link>
        </p>
      )}
    </>
  );
}
