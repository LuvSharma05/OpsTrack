// Unit tests for the status transition rules. No database or HTTP needed.
const { assertValidTransition } = require('../src/services/incidentService');

const allowed = [
  ['open', 'investigating'],
  ['investigating', 'resolved'],
  ['resolved', 'open'],
];

const rejected = [
  ['open', 'resolved'], // cannot skip investigating
  ['investigating', 'open'], // cannot go backwards
  ['resolved', 'investigating'], // a resolved incident can only be reopened
  ['open', 'open'], // same status
  ['investigating', 'investigating'],
  ['resolved', 'resolved'],
];

describe('assertValidTransition', () => {
  test.each(allowed)('allows %s -> %s', (from, to) => {
    expect(() => assertValidTransition(from, to)).not.toThrow();
  });

  test.each(rejected)('rejects %s -> %s with 409', (from, to) => {
    expect(() => assertValidTransition(from, to)).toThrow(expect.objectContaining({ statusCode: 409 }));
  });

  test('the message names the allowed next status', () => {
    expect(() => assertValidTransition('open', 'resolved')).toThrow(/Allowed from open: investigating/);
  });
});
