import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { MoreVertical, type LucideIcon } from "lucide-react";

export interface RowActionItem {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
  destructive?: boolean;
}

interface DataTableRowActionsProps {
  primary?: RowActionItem;
  secondary?: RowActionItem;
  overflow?: RowActionItem[];
}

export function DataTableRowActions({
  primary,
  secondary,
  overflow,
}: DataTableRowActionsProps) {
  const PrimaryIcon = primary?.icon;
  const SecondaryIcon = secondary?.icon;

  return (
    <div
      className="inline-flex items-center gap-1"
      onClick={(e) => e.stopPropagation()}
    >
      {primary && PrimaryIcon && (
        <button
          type="button"
          title={primary.label}
          aria-label={primary.label}
          disabled={primary.disabled}
          onClick={primary.onClick}
          className="size-6.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
        >
          <PrimaryIcon className="size-3" />
        </button>
      )}

      {secondary && SecondaryIcon && (
        <button
          type="button"
          title={secondary.label}
          aria-label={secondary.label}
          disabled={secondary.disabled}
          onClick={secondary.onClick}
          className="size-6.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
        >
          <SecondaryIcon className="size-3" />
        </button>
      )}

      {overflow && overflow.length > 0 && (
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              aria-label="More actions"
              className="size-6.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer"
            >
              <MoreVertical className="size-3.5" />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={4}
              className="z-50 min-w-[168px] rounded-xl bg-popover border border-border p-1 shadow-xl animate-in fade-in zoom-in-95 duration-100"
            >
              {overflow.map((item) => {
                const Icon = item.icon;
                return (
                  <DropdownMenu.Item
                    key={item.label}
                    disabled={item.disabled}
                    onSelect={item.onClick}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold outline-none cursor-pointer transition-colors data-[disabled]:opacity-40 data-[disabled]:pointer-events-none ${
                      item.destructive
                        ? "text-destructive focus:bg-destructive/10"
                        : "text-foreground focus:bg-muted"
                    }`}
                  >
                    <Icon className="size-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </DropdownMenu.Item>
                );
              })}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      )}
    </div>
  );
}
