export type AppErrorCode =
  | 'invalid-credentials'
  | 'not-authorized'
  | 'network'
  | 'timeout'
  | 'server'
  | 'otp-invalid'
  | 'otp-expired'
  | 'duplicate-email'
  | 'duplicate-mobile'
  | 'unknown';

export type AppError = {
  code: AppErrorCode;
  message: string;
};

export function toAppError(error: unknown, fallback = 'Something went wrong. Please try again.'): AppError {
  if (error instanceof Error && error.name === 'TimeoutError') {
    return { code: 'timeout', message: 'The request timed out. Check your connection and try again.' };
  }
  if (error instanceof Error && error.name === 'TypeError' && /network|fetch|internet/i.test(error.message)) {
    return { code: 'network', message: 'Unable to reach the server. Check your internet connection.' };
  }
  if (error instanceof Error && /timeout/i.test(error.message)) {
    return { code: 'timeout', message: 'The request timed out. Please try again.' };
  }
  if (error instanceof Error && /network|fetch|internet connection/i.test(error.message)) {
    return { code: 'network', message: 'Unable to reach the server. Check your internet connection.' };
  }
  return { code: 'unknown', message: fallback };
}

export function supabaseErrorToAppError(error: { message?: string; status?: number; code?: string } | null, fallback = 'Something went wrong. Please try again.'): AppError {
  if (!error) return { code: 'unknown', message: fallback };
  const message = error.message ?? fallback;
  const lower = message.toLowerCase();

  if (/invalid login credentials/i.test(lower)) {
    return { code: 'invalid-credentials', message: 'Incorrect email or password. Please try again.' };
  }
  if (/email not confirmed/i.test(lower)) {
    return { code: 'invalid-credentials', message: 'Your email has not been confirmed yet.' };
  }
  if (/too many requests/i.test(lower)) {
    return { code: 'timeout', message: 'Too many attempts. Please wait a moment and try again.' };
  }
  if (/user already registered/i.test(lower)) {
    return { code: 'duplicate-email', message: 'An account with this email already exists.' };
  }
  if (/network|fetch/i.test(lower)) {
    return { code: 'network', message: 'Unable to reach the server. Check your internet connection.' };
  }
  if (error.status && error.status >= 500) {
    return { code: 'server', message: 'The server is having trouble. Please try again later.' };
  }
  return { code: 'unknown', message: message };
}
