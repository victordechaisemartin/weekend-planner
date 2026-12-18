import type { ComponentType } from "react";
import { BedIcon, HouseIcon, TentIcon, VanIcon, type IconProps } from "@/components/ui/icons";
import type { SleepingKind } from "./weekend";

export const SLEEPING_EMOJI: Record<SleepingKind, string> = {
  tent: "⛺",
  van: "🚐",
  room: "🏠",
  other: "🛏️",
};

export const SLEEPING_ICON: Record<SleepingKind, ComponentType<IconProps>> = {
  tent: TentIcon,
  van: VanIcon,
  room: HouseIcon,
  other: BedIcon,
};
