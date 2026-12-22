import { Check } from "lucide-react";

interface StepItem {
  labelEn: string;
  labelBn: string;
}

interface StepperWizardProps {
  steps: StepItem[];
  currentStep: number;
  language?: "en" | "bn";
  onStepClick?: (index: number) => void;
}

export function StepperWizard({
  steps,
  currentStep,
  language = "en",
  onStepClick,
}: StepperWizardProps) {
  return (
    <nav aria-label="Application steps" className="w-full overflow-x-auto pb-1">
      <ol className="flex items-center justify-between gap-2 min-w-[520px]">
        {steps.map((step, idx) => {
          const isCompleted = idx < currentStep;
          const isActive = idx === currentStep;
          const canClick = Boolean(onStepClick && idx < currentStep);
          return (
            <li key={step.labelEn} className="flex-1 flex items-center gap-2">
              <button
                type="button"
                disabled={!canClick}
                onClick={() => canClick && onStepClick?.(idx)}
                className={`flex items-center gap-2 text-left shrink-0 ${canClick ? "cursor-pointer" : "cursor-default"}`}
              >
                <span
                  className={`size-7 rounded-full grid place-items-center text-[11px] font-extrabold transition-colors ${
                    isCompleted || isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {isCompleted ? <Check className="size-3.5" /> : idx + 1}
                </span>
                <span
                  className={`text-[11px] font-bold whitespace-nowrap ${
                    isActive ? "text-primary" : isCompleted ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {language === "bn" ? step.labelBn : step.labelEn}
                </span>
              </button>
              {idx < steps.length - 1 && (
                <div
                  className={`h-0.5 flex-1 rounded-full ${
                    idx < currentStep ? "bg-primary" : "bg-border"
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
