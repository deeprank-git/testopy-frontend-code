import { Check } from "lucide-react";
import { Toaster, toast } from "sonner";

// The quiet "Welcome back!" after signing in (and its sign-up twin). It has
// its own Sonner toaster so it can look and move differently from the app's
// other toasts, which stay as they are (root Toaster, rich colours):
// white card, hairline border, small purple tick, 2 s, sitting just below
// the navbar (72 px on desktop, 64 px dashboard header / mobile) so it never
// covers the avatar or nav. Animation overrides live in styles.css
// (.session-toaster).

const TOASTER_ID = "session";

export function SessionToaster() {
  return (
    <Toaster
      id={TOASTER_ID}
      className="session-toaster"
      position="top-right"
      duration={2000}
      visibleToasts={1}
      offset={{ top: 84, right: 24 }}
      mobileOffset={{ top: 72, right: 12 }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-max max-w-[calc(100vw-24px)] items-center gap-2.5 rounded-[12px] border border-[#e9e7f2] bg-white px-3.5 py-2.5 text-[13.5px] font-medium text-[#11152e] shadow-[0_1px_2px_rgb(17_21_46/0.04),0_8px_24px_-12px_rgb(76_45_180/0.18)] sm:min-w-[200px]",
          icon: "m-0 flex shrink-0",
          title: "leading-snug",
        },
      }}
    />
  );
}

/** Shows the sign-in confirmation once; a repeat call while it's up replaces it. */
export function showSessionToast(message = "Welcome back!") {
  toast(message, {
    id: "session-welcome",
    toasterId: TOASTER_ID,
    icon: (
      <span className="grid h-5 w-5 place-items-center rounded-full bg-primary/10 text-primary">
        <Check className="h-3 w-3" strokeWidth={3} />
      </span>
    ),
  });
}
