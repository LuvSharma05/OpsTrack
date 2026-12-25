// Escapes characters that have a special meaning in regular expressions, so user
// input is matched as plain text. Without this, a search like ".*" would match
// everything, and crafted patterns could make the database do very slow work.
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = escapeRegex;
