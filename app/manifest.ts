import type { MetadataRoute } from "next";
import { HOME } from "@/lib/routes";
import { weekend } from "@/weekend.config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: weekend.name,
    short_name: weekend.name,
    start_url: HOME,
    display: "standalone",
    orientation: "portrait",
    background_color: "#F5C3BC",
    theme_color: "#EE5427",
    icons: [192, 512].flatMap((size) =>
      (["any", "maskable"] as const).map((purpose) => ({
        src: `/icon-${size}.png`,
        sizes: `${size}x${size}`,
        type: "image/png",
        purpose,
      }))
    ),
  };
}
