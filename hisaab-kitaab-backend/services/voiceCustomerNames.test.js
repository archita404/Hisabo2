const test = require('node:test');
const assert = require('node:assert/strict');
const { containsExactName, findMentionedCustomerName } = require('./voiceCustomerNames');

test('does not match a shorter spoken name inside a different customer name', () => {
  const customers = [{ name: 'Ramesh' }];

  assert.equal(containsExactName('Ram paid 200 taka', 'Ramesh'), false);
  assert.equal(findMentionedCustomerName('Ram paid 200 taka', customers), '');
});

test('matches full names and exact first-name tokens without case sensitivity', () => {
  const customers = [
    { name: 'Ramesh Das' },
    { name: 'Ram Kumar' }
  ];

  assert.equal(findMentionedCustomerName('ram paid 200 taka', customers), 'Ram Kumar');
  assert.equal(findMentionedCustomerName('RAMESH DAS paid 200 taka', customers), 'Ramesh Das');
});

test('recognizes Bengali names using exact token boundaries', () => {
  assert.equal(containsExactName('রাম ২০০ টাকা দিল', 'রাম'), true);
  assert.equal(containsExactName('রামেশ ২০০ টাকা দিল', 'রাম'), false);
});
