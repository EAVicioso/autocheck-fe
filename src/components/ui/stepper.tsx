import { Check } from "lucide-react";
import { cn } from "./classes";

export function Stepper({ steps, current, label }: {
  steps: readonly string[];
  current: number;
  label: string;
}) {
  const stackedOnMobile = steps.length > 3;

  return <ol aria-label={label} className={cn("flex", stackedOnMobile && "flex-col sm:flex-row")}>
    {steps.map((step, index) => {
      const completed = index < current;
      const active = index === current;
      return <li key={step} aria-current={active ? "step" : undefined}
        className={cn("flex min-w-0 flex-1 flex-col", stackedOnMobile && "flex-row items-stretch sm:flex-col")}>
        <div aria-hidden="true" className={cn("flex items-center", stackedOnMobile && "flex-col sm:flex-row")}>
          <span className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-full border-2",
            completed || active ? "border-brand-accent bg-brand-accent" : "border-brand-primary bg-brand-primary",
          )}>
            {completed ? <Check className="size-5 stroke-on-brand" strokeWidth={3} />
              : <span className="text-sm font-semibold text-on-brand">{index + 1}</span>}
          </span>
          {index < steps.length - 1 && <span className={cn(
            "h-0.5 flex-1", completed ? "bg-brand-accent" : "bg-subtle",
            stackedOnMobile && "h-auto w-0.5 sm:h-0.5 sm:w-auto",
          )} />}
        </div>
        <span className={cn("mt-2 pr-2 text-sm wrap-anywhere", completed || active ? "font-semibold text-primary" : "text-muted",
          stackedOnMobile && "mb-4 ml-3 sm:mb-0 sm:ml-0")}>
          {step}{completed && <span className="sr-only"> (completado)</span>}
        </span>
      </li>;
    })}
  </ol>;
}
