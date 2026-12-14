import axiosClient from "@/api/axiosClient";
import { setAuth, clearAuth, getRefreshToken, type AuthUser } from "@/lib/auth-store";

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
  mobile: string;
  /** Picks the illustrated avatar assigned at sign-up. */
  gender: "male" | "female";
};

export type LoginInput = {
  email: string;
  password: string;
};

function persistFromResponse(data: unknown) {
  const payload = data as { token?: string; refreshToken?: string; user?: AuthUser };
  if (payload?.token && payload?.user) setAuth(payload.token, payload.user, payload.refreshToken);
}

// Sign-up verifies the email first: send-otp mails a 6-digit code (no account
// yet), verify-otp checks it and creates + signs in the account. The code is
// never in any response; verificationId ties the code to this browser.
export type SignupOtpSession = {
  email: string;
  maskedEmail: string;
  verificationId: string;
  /** Seconds the code stays valid. */
  expiresIn: number;
  /** Seconds before another code can be requested. */
  resendIn: number;
  attemptsAllowed: number;
};

export async function sendSignupOtp(
  data: RegisterInput & { confirmPassword: string; acceptTerms: boolean },
): Promise<SignupOtpSession> {
  const res = await axiosClient.post("/auth/register/send-otp", data);
  return res.data;
}

export async function resendSignupOtp(data: { email: string; verificationId: string }): Promise<SignupOtpSession> {
  const res = await axiosClient.post("/auth/register/resend-otp", data);
  return res.data;
}

export async function verifySignupOtp(data: { email: string; otp: string; verificationId: string }) {
  const res = await axiosClient.post("/auth/register/verify-otp", data);
  persistFromResponse(res.data);
  return res.data;
}

export async function login(data: LoginInput) {
  const res = await axiosClient.post("/auth/login", data);
  persistFromResponse(res.data);
  return res.data;
}

export function logout() {
  const refreshToken = getRefreshToken();
  clearAuth();
  if (refreshToken) {
    axiosClient.post("/auth/logout", { refreshToken }).catch(() => {});
  }
}

export async function requestPasswordReset(data: { email: string }) {
  const res = await axiosClient.post("/auth/forgot-password", data);
  return res.data;
}

export async function resetPassword(data: { email: string; otp: string; newPassword: string }) {
  const res = await axiosClient.post("/auth/reset-password", data);
  return res.data;
}
