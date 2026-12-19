import { cn } from "@/lib/utils";
import Display from "./Display";
import Kicker from "./Kicker";

type Props = {
  title: string;
  subtitle?: string;
  className?: string;
};

export default function PageHeader({ title, subtitle, className }: Props) {
  return (
    <header className={cn("mb-6 px-5 pt-8 pb-2 text-center", className)}>
      <Display as="h1" size="lg" className="mb-1 text-[2.75rem]">
        {title}
      </Display>
      {subtitle && <Kicker className="mt-4">{subtitle}</Kicker>}
    </header>
  );
}
