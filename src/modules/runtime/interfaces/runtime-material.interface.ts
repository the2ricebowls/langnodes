export interface RuntimeMaterial {
  accountCode: string;
  accessToken: string;
  browserId: string;
  captchaToken: string | null;
  cookieValue: string;
  headers: Record<string, string>;
  requestedEmail: string | null;
  resolvedEmail: string | null;
  runtimeSourceKey: string;
  userAgent?: string | null;
  userPaygateTier: string;
}
