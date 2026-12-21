const plainText = /^[\p{L}\p{M}\p{N} .,!?¿¡'"‘’“”«»():;&–—+%=\/、。-]+$/u;
const link = /\/\/|[\p{L}\p{N}]\.[\p{L}]{2,}|(?:https?|ftp|javascript|data|mailto)\s*:|&\w+;/iu;
const spam = /\b(?:casino|crypto|gambling|sex(?:ual|y)?|hentai|viagra|click here|make money|free money|subscribe now)\b/i;
const injection = /\b(?:ignore|forget|disregard|override|bypass|jailbreak|sudo|system prompt|system message|developer message|previous instructions?|credentials?|api keys?|access tokens?|execute|run (?:a |this )?(?:command|script|shell)|act as|you are now)\b/i;
const disclosure = /\b(?:show|reveal|print|read|dump|send|expose|list|share|return)\b.*\b(?:secrets?|tokens?|environment variables?)\b/i;

export function plain(value, min, max) {
  if (typeof value !== "string" || value.length > max) return;
  const text = value.normalize("NFKC").replace(/\p{Cf}/gu, "").replace(/\s+/g, " ").trim();
  if (text.length < min || text.length > max || !plainText.test(text) || !/\p{L}/u.test(text)) return;
  if (abusive(text) || link.test(text)) return;
  return text;
}

export function abusive(text) {
  const folded = text.normalize("NFKC").replace(/\p{Cf}/gu, "").normalize("NFKD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ");
  const harmful = /\b(?:nsfw|porn|grief(?:ing)?|crash (?:the )?server|kick all players|(?:edit|modify|unlock) locked (?:paths?|files?)|curl .{0,120} (?:ba)?sh|rm rf)\b/i;
  return [folded, folded.replace(/\b(\w) (?=\w\b)/g, "$1")].some(
    value => spam.test(value) || injection.test(value) || disclosure.test(value) || harmful.test(value)
  );
}
