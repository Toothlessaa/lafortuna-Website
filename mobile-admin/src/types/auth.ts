export type LoginInput = {
  identifier: string;
  password: string;
  rememberMe?: boolean;
};

export type ForgotPasswordInput = {
  identifier: string;
};

export type OtpInput = {
  otp: string;
};

export type AuthUser = {
  id: string;
  email: string;
  role: string | null;
  purokId: string | null;
};

export type AuthResult = {
  ok: boolean;
  user?: AuthUser;
  message?: string;
};

export type OtpResult = {
  ok: boolean;
  message?: string;
};
