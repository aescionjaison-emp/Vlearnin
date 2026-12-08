export interface CountryPhoneRule {
  code: string;
  label: string;
  minDigits: number;
  maxDigits: number;
  placeholder: string;
}

export const COUNTRY_PHONE_RULES: CountryPhoneRule[] = [
  { code: "+91", label: "IN (+91)", minDigits: 10, maxDigits: 10, placeholder: "9845012345" },
  { code: "+1", label: "US/CA (+1)", minDigits: 10, maxDigits: 10, placeholder: "4155550199" },
  { code: "+44", label: "UK (+44)", minDigits: 10, maxDigits: 10, placeholder: "7911123456" },
  { code: "+971", label: "UAE (+971)", minDigits: 9, maxDigits: 9, placeholder: "501234567" },
  { code: "+65", label: "SG (+65)", minDigits: 8, maxDigits: 8, placeholder: "81234567" },
  { code: "+61", label: "AU (+61)", minDigits: 9, maxDigits: 9, placeholder: "412345678" },
  { code: "+49", label: "DE (+49)", minDigits: 10, maxDigits: 11, placeholder: "15123456789" },
  { code: "+33", label: "FR (+33)", minDigits: 9, maxDigits: 9, placeholder: "612345678" },
  { code: "+81", label: "JP (+81)", minDigits: 10, maxDigits: 10, placeholder: "9012345678" },
  { code: "+60", label: "MY (+60)", minDigits: 9, maxDigits: 10, placeholder: "123456789" },
];

const DISPOSABLE_OR_FAKE_DOMAINS = new Set([
  "mailinator.com",
  "tempmail.com",
  "temp-mail.org",
  "10minutemail.com",
  "guerrillamail.com",
  "yopmail.com",
  "throwawaymail.com",
  "trashmail.com",
  "fakeinbox.com",
  "getnada.com",
  "sharklasers.com",
  "dispostable.com",
  "maildrop.cc",
  "example.com",
  "example.org",
  "example.net",
  "test.com",
  "fake.com",
  "abc.com",
  "xyz.com",
  "asdf.com",
  "demo.com",
  "none.com",
  "mail.test",
]);

const FAKE_LOCAL_PARTS = new Set([
  "fake",
  "asdf",
  "qwerty",
  "1234",
  "12345",
  "123456",
  "none",
  "na",
  "null",
  "dummy",
  "temp",
]);

export function getCountryPhoneRule(code: string): CountryPhoneRule {
  return COUNTRY_PHONE_RULES.find((c) => c.code === code) || COUNTRY_PHONE_RULES[0];
}

export function sanitizePhoneDigits(raw: string, countryCode: string): string {
  const rule = getCountryPhoneRule(countryCode);
  return raw.replace(/\D/g, "").slice(0, rule.maxDigits);
}

export function validatePhoneByCountry(countryCode: string, digits: string): string | null {
  const rule = getCountryPhoneRule(countryCode);
  const clean = digits.replace(/\D/g, "");
  if (!clean) {
    return "Please enter your phone number.";
  }
  if (!/^\d+$/.test(clean)) {
    return "Phone number must contain only numbers.";
  }
  if (clean.length < rule.minDigits || clean.length > rule.maxDigits) {
    return rule.minDigits === rule.maxDigits
      ? `Phone number for ${rule.label} must be exactly ${rule.minDigits} digits.`
      : `Phone number for ${rule.label} must be ${rule.minDigits}–${rule.maxDigits} digits.`;
  }
  if (/^(\d)\1+$/.test(clean)) {
    return "Please enter a valid, real phone number.";
  }
  if (countryCode === "+91" && !/^[6-9]\d{9}$/.test(clean)) {
    return "Indian mobile numbers (+91) must be 10 digits starting with 6, 7, 8, or 9.";
  }
  return null;
}

export function validateRealEmail(email: string, options?: { isRegister?: boolean }): string | null {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed) return "Please enter your email address.";
  if (trimmed.includes("..") || trimmed.startsWith(".") || trimmed.endsWith(".")) {
    return "Please enter a valid email address.";
  }
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return "Please enter a valid email address (e.g. name@domain.com).";
  }
  const [localPart, domain] = trimmed.split("@");
  if (!localPart || !domain || domain.startsWith("-") || domain.endsWith("-")) {
    return "Please enter a valid email domain.";
  }
  if (DISPOSABLE_OR_FAKE_DOMAINS.has(domain)) {
    return "Temporary or fake email domains are not allowed. Use a real email address.";
  }
  if (options?.isRegister && (FAKE_LOCAL_PARTS.has(localPart) || /^(.)\1{3,}$/.test(localPart))) {
    return "Please enter your real email address (fake/placeholder emails are not accepted).";
  }
  return null;
}

export function getPasswordChecks(password: string) {
  return {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };
}

export function validateStrongPassword(password: string): string | null {
  const checks = getPasswordChecks(password);
  if (!checks.minLength) return "Password must be at least 8 characters long.";
  if (!checks.hasUpper) return "Password must include at least 1 uppercase letter (A-Z).";
  if (!checks.hasLower) return "Password must include at least 1 lowercase letter (a-z).";
  if (!checks.hasNumber) return "Password must include at least 1 number (0-9).";
  if (!checks.hasSpecial) return "Password must include at least 1 special character (e.g. @, #, $, !).";
  return null;
}
