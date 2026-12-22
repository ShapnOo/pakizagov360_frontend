import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useAppStore } from "@/stores/useAppStore";
import { SidebarContent, type AppSidebarProps } from "./AppSidebar";

export function MobileSidebarDrawer(props: AppSidebarProps) {
  const { mobileSidebarOpen, setMobileSidebarOpen } = useAppStore();

  const handleNavigate = (to: string) => {
    props.onNavigate(to);
    setMobileSidebarOpen(false);
  };

  return (
    <Dialog.Root open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] lg:hidden animate-in fade-in duration-200" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 left-0 z-50 w-[260px] max-w-[82vw] bg-sidebar border-r border-sidebar-border shadow-2xl lg:hidden animate-in slide-in-from-left duration-250 focus:outline-none"
        >
          <Dialog.Title className="sr-only">Navigation Menu</Dialog.Title>
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            className="absolute right-2.5 top-3.5 z-20 size-7 rounded-lg grid place-items-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            aria-label="Close navigation menu"
          >
            <X className="size-4" />
          </button>
          <SidebarContent {...props} onNavigate={handleNavigate} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
