// The message to show when a login / sign-up / password-reset request fails.
// Without this, a server that is down or unreachable looked like a wrong
// password ("Invalid email or password"), because the screens fell back to
// their "your input was wrong" text whenever the reply had no message.

export const NO_SERVER_MESSAGE =
  "Can't reach the server. Check your internet connection and try again.";
export const SERVER_ERROR_MESSAGE =
  "Something went wrong on our side. Please try again in a moment.";

type AxiosLike = {
  response?: { status?: number; data?: unknown };
  request?: unknown;
  code?: string;
};

export function authErrorMessage(err: unknown, fallback: string): string {
  const e = (err ?? {}) as AxiosLike;
  const data = e.response?.data;
  const message =
    data && typeof data === "object" ? (data as { message?: unknown }).message : undefined;
  if (typeof message === "string" && message.trim()) return message;
  // No reply at all: the server is down, the network is offline, or it timed out.
  if (
    !e.response &&
    (e.request !== undefined || e.code === "ECONNABORTED" || e.code === "ERR_NETWORK")
  )
    return NO_SERVER_MESSAGE;
  if ((e.response?.status ?? 0) >= 500) return SERVER_ERROR_MESSAGE;
  return fallback;
}
