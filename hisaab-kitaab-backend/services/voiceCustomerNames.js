function normalizeCustomerText(value) {
  return String(value || '')
    .normalize('NFKC')
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();
}

function containsExactName(text, name) {
  const normalizedText = normalizeCustomerText(text);
  const normalizedName = normalizeCustomerText(name);
  return Boolean(normalizedName) && ` ${normalizedText} `.includes(` ${normalizedName} `);
}

function findMentionedCustomerName(text, customers) {
  for (const customer of customers) {
    const customerName = String(customer.name || '').trim();
    if (containsExactName(text, customerName)) return customerName;
  }

  for (const customer of customers) {
    const customerName = String(customer.name || '').trim();
    const firstName = customerName.split(/\s+/)[0];
    if (firstName && containsExactName(text, firstName)) return customerName;
  }

  return '';
}

module.exports = { containsExactName, findMentionedCustomerName };
