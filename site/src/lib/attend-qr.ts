/** The teacher's QR code carries …/keldim#<lesson>.<six digits>; a bare six-digit code works too. */
export function parseAttendanceQr(text: string): { lesson: string; code: string } | null {
  const full = /#([a-f0-9]{6,32})\.(\d{6})/.exec(text);
  if (full) return { lesson: full[1], code: full[2] };
  const digits = /(\d{6})/.exec(text);
  return digits ? { lesson: "", code: digits[1] } : null;
}
