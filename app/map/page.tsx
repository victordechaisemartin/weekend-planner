"use client";

import { useState } from "react";
import TravelTab from "@/components/features/map/TravelTab";
import VenueTab from "@/components/features/map/VenueTab";
import PageHeader from "@/components/ui/PageHeader";
import Tabs from "@/components/ui/Tabs";
import { useToast } from "@/components/ui/Toast";
import { t } from "@/lib/i18n";
import { weekend } from "@/weekend.config";

type Tab = "travel" | "venue";

const TABS: { value: Tab; label: string }[] = [
  ...(weekend.pages.includes("cars") ? [{ value: "travel" as const, label: `🚗 ${t.map.travel}` }] : []),
  ...(weekend.pages.includes("siteMap")
    ? [{ value: "venue" as const, label: `${weekend.emoji} ${t.map.site}` }]
    : []),
];

export default function MapPage() {
  const { toast, show } = useToast();
  const [tab, setTab] = useState<Tab | undefined>(TABS[0]?.value);

  return (
    <div className="bg-cream">
      <PageHeader
        title={t.map.title}
        subtitle={tab === "venue" ? weekend.place.name : t.map.subtitle}
        className="pb-3 pt-6"
      />
      <div className="space-y-4 px-4 pb-8">
        {tab && TABS.length > 1 && <Tabs tabs={TABS} value={tab} onChange={setTab} />}
        {tab === "travel" && <TravelTab onMessage={show} />}
        {tab === "venue" && <VenueTab onMessage={show} />}
      </div>
      {toast}
    </div>
  );
}
