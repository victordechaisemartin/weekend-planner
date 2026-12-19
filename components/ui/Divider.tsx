import { cn } from "@/lib/utils";

export default function Divider({ className }: { className?: string }) {
  return (
    <div className={cn("my-4 flex items-center", className)} aria-hidden>
      <svg viewBox="0 0 100 8" className="w-full h-2 text-tomato" preserveAspectRatio="none">
        <path
          d="M0,4 Q5,1 10,4 Q15,7 20,4 Q25,1 30,4 Q35,7 40,4 Q45,1 50,4 Q55,7 60,4 Q65,1 70,4 Q75,7 80,4 Q85,1 90,4 Q95,7 100,4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}
