/**
 * WHATWG HTML autofill token validation for WCAG 2.2 SC 1.3.5 (H98 / F107).
 * Reference: https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#autofill
 */

const SIMPLE_TOKENS = new Set(["on", "off"]);

const ADDRESS_TYPE_TOKENS = new Set(["shipping", "billing"]);

const CONTACT_TYPE_TOKENS = new Set(["home", "work", "mobile", "fax", "pager"]);

const GENERAL_FIELD_TOKENS = new Set([
  "name",
  "honorific-prefix",
  "given-name",
  "additional-name",
  "family-name",
  "honorific-suffix",
  "nickname",
  "username",
  "new-password",
  "current-password",
  "one-time-code",
  "organization-title",
  "organization",
  "street-address",
  "address-line1",
  "address-line2",
  "address-line3",
  "address-level4",
  "address-level3",
  "address-level2",
  "address-level1",
  "country",
  "country-name",
  "postal-code",
  "cc-name",
  "cc-given-name",
  "cc-additional-name",
  "cc-family-name",
  "cc-number",
  "cc-exp",
  "cc-exp-month",
  "cc-exp-year",
  "cc-csc",
  "cc-type",
  "transaction-currency",
  "transaction-amount",
  "language",
  "bday",
  "bday-day",
  "bday-month",
  "bday-year",
  "sex",
  "url",
  "photo",
]);

const CONTACT_FIELD_TOKENS = new Set([
  "tel",
  "tel-country-code",
  "tel-national",
  "tel-area-code",
  "tel-local",
  "tel-local-prefix",
  "tel-local-suffix",
  "tel-extension",
  "email",
  "impp",
]);

/**
 * Validates an HTML autocomplete attribute value against the WHATWG autofill grammar.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidAutoComplete(value) {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;

  const tokens = trimmed.toLowerCase().split(/\s+/);

  if (tokens.length === 1 && SIMPLE_TOKENS.has(tokens[0])) {
    return true;
  }

  let index = 0;

  // Optional section-* token
  if (
    index < tokens.length &&
    tokens[index].startsWith("section-") &&
    tokens[index].length > "section-".length
  ) {
    index += 1;
  }

  // Optional address type token (shipping | billing)
  if (index < tokens.length && ADDRESS_TYPE_TOKENS.has(tokens[index])) {
    index += 1;
  }

  // Optional contact type token (only valid before a contact field token)
  let hasContactType = false;
  if (index < tokens.length && CONTACT_TYPE_TOKENS.has(tokens[index])) {
    hasContactType = true;
    index += 1;
  }

  // Required field name token
  if (index >= tokens.length) return false;
  const fieldToken = tokens[index];
  const isValidField = hasContactType
    ? CONTACT_FIELD_TOKENS.has(fieldToken)
    : GENERAL_FIELD_TOKENS.has(fieldToken) ||
      CONTACT_FIELD_TOKENS.has(fieldToken);

  if (!isValidField) return false;
  index += 1;

  // Optional trailing webauthn token
  if (index < tokens.length && tokens[index] === "webauthn") {
    index += 1;
  }

  return index === tokens.length;
}

function isDevOrTestEnvironment() {
  if (typeof import.meta !== "undefined" && import.meta.env) {
    if (import.meta.env.MODE === "test" || import.meta.env.DEV) {
      return true;
    }
    if (import.meta.env.PROD) {
      return false;
    }
  }
  return (
    typeof process === "undefined" || process.env?.NODE_ENV !== "production"
  );
}

/**
 * Logs a dev/test warning when an invalid WHATWG autocomplete token is provided.
 * @param {string} componentName
 * @param {unknown} value
 */
export function warnInvalidAutoComplete(componentName, value) {
  if (value === undefined || value === null) return;
  if (!isDevOrTestEnvironment()) return;
  if (!isValidAutoComplete(value)) {
    console.warn(
      `[${componentName}] Invalid autoComplete token ${JSON.stringify(
        value
      )}. Use a standard WHATWG HTML autocomplete value (WCAG 2.2 SC 1.3.5 / F107).`
    );
  }
}
