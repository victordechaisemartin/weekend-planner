export type DataErrorCode =
  | "not_allowed"
  | "not_found"
  | "invalid"
  | "failed"
  | "car_full"
  | "too_many_passengers"
  | "place_full"
  | "too_many_guests"
  | "bad_photo"
  | "in_use"
  | "needs_winner"
  // signing in and joining
  | "bad_login"
  | "email_taken"
  | "weak_password"
  | "not_confirmed"
  | "wrong_code"
  | "expired_code"
  | "no_email"
  | "too_many";

export class DataError extends Error {
  constructor(
    readonly code: DataErrorCode,
    detail?: string
  ) {
    super(detail ?? code);
    this.name = "DataError";
  }
}

export function cleanText(text: string, max: number): string {
  const clean = text.trim();
  if (clean.length > max) throw new DataError("invalid", "Too long");
  return clean;
}

export function cleanName(text: string, max: number): string {
  const clean = cleanText(text, max);
  if (!clean) throw new DataError("invalid", "The name is empty");
  return clean;
}
