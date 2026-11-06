const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;

export function stripEmails(value) {
  return String(value || '').replace(EMAIL_RE, ' ');
}

export const REMOTE_RE =
  /\b(?:remote(?:ly|[-\s]?first)?|remot[oa]s?|teletrabajo|work\s+from\s+(?:home|anywhere)|wfh|anywhere|worldwide|100\s*%\s*(?:remote|remot[oa])|fully\s+remote)\b/i;

export const ONSITE_RE =
  /(?<!\bno\s)(?<!\bwithout\s)\b(?:on[\s-]?site|onsites?|in[\s-]?office|in[\s-]?person|office(?:[-\s]?(?:based|first|only))?|oficina|hybrid|h[ií]brid[oa]s?|presencial(?:es)?|semipresencial|partially\s+remote|partial\s+remote|part\s+remote|semi[\s-]?remote|teletrabajo\s+parcial|modelo\s+h[ií]brido|asistencia\s+(?:a\s+la\s+)?oficina|(?:[1-5]|one|two|three|four|five)\s*(?:-|to)?\s*[1-5]?\s*days?\s*(?:per|a|each)\s*week[^.\n]{0,60}\b(?:in|at)\b[^.\n]{0,40}\boffice\b|(?:[1-5]|one|two|three|four|five)\s*days?\s*(?:per|a)\s*week[^.\n]{0,40}\boffice\b|(?:[1-5]|one|two|three|four|five)\s*days?\s*(?:in|at)\s*(?:the\s+)?office\b)\b/i;

export const HARD_STACK_RE =
  /\b(?:java(?!script)|csharp|kotlin|swift|php|laravel|ruby(?:\s+on\s+rails)?|rails|angular|vue(?:\.js)?|svelte|flutter|golang|rust|scala|salesforce|sap|wordpress|drupal)|(?:^|[^a-z0-9])c#|(?:^|[^a-z0-9])c\+\+|(?:^|[^a-z0-9])\.net\b|(?:^|[^a-z0-9])dotnet\b/i;

export function isRemoteOnly(text) {
  const value = stripEmails(text);
  return !ONSITE_RE.test(value);
}


export function hasNonRemoteLocation(text) {
  const value = stripEmails(text);
  const match = value.match(/\b(?:location|ubicaci[oó]n|based in|based at)\s*:?\s*([^\n.;]{2,80})/i);
  if (!match) return false;
  const location = match[1].trim();
  return !/\b(?:remote|remoto|anywhere|worldwide|global|europe|europa|spain|españa|alicante|valencia|uk|united kingdom|london|usa|united states|canada|canadá|switzerland|suiza|suisse|schweiz)\b/i.test(location);
}
