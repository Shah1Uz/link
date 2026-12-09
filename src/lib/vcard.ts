export interface VCardInput {
  fullName: string;
  username?: string | null;
  role?: string | null;
  bio?: string | null;
  phone?: string | null;
  email?: string | null;
  bioUrl?: string | null;
  socials?: Array<{ platform: string; url: string; handle?: string | null }>;
  note?: string | null;
}

function escapeVCardValue(val: string): string {
  return val
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function splitName(fullName: string): { first: string; last: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return { first: parts[0] || "BioSpace", last: "" };
  }
  return {
    first: parts[0],
    last: parts.slice(1).join(" "),
  };
}

/**
 * Generates an RFC-6350 / vCard 3.0 file compatible with iOS Safari Contacts,
 * Android Google/Samsung Contacts, macOS, and Windows.
 */
export function buildVCardString(input: VCardInput): string {
  const fullName = input.fullName.trim() || input.username || "BioSpace Contact";
  const { first, last } = splitName(fullName);

  const lines: string[] = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${escapeVCardValue(last)};${escapeVCardValue(first)};;;`,
    `FN:${escapeVCardValue(fullName)}`,
    `ORG:BioSpace`,
  ];

  if (input.role && input.role.trim()) {
    lines.push(`TITLE:${escapeVCardValue(input.role.trim())}`);
  }

  if (input.phone && input.phone.trim()) {
    lines.push(`TEL;TYPE=CELL,VOICE:${input.phone.trim().replace(/[^\d+\-() ]/g, "")}`);
  }

  if (input.email && input.email.trim()) {
    lines.push(`EMAIL;TYPE=INTERNET,PREF:${escapeVCardValue(input.email.trim())}`);
  }

  if (input.bioUrl && input.bioUrl.trim()) {
    lines.push(`URL;TYPE=WORK:${input.bioUrl.trim()}`);
  }

  if (Array.isArray(input.socials)) {
    for (const s of input.socials) {
      if (!s.url) continue;
      const platform = (s.platform || "social").toLowerCase().replace(/[^a-z0-9_-]/g, "");
      const handle = s.handle ? `;x-user=${escapeVCardValue(s.handle)}` : "";
      lines.push(`X-SOCIALPROFILE;type=${platform}${handle}:${s.url}`);
    }
  }

  const noteParts: string[] = [];
  if (input.username) noteParts.push(`BioSpace: @${input.username}`);
  if (input.bio && input.bio.trim()) noteParts.push(input.bio.trim());
  if (input.note && input.note.trim()) noteParts.push(input.note.trim());
  if (noteParts.length > 0) {
    lines.push(`NOTE:${escapeVCardValue(noteParts.join(" · "))}`);
  }

  lines.push("END:VCARD");
  return `${lines.join("\r\n")}\r\n`;
}

export function sanitizeVCardFilename(name: string): string {
  const clean = name
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${clean || "biospace-contact"}.vcf`;
}
