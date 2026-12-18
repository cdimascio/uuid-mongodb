import assert from 'node:assert/strict';
import { Binary } from 'mongodb';
import { convert, inspect } from 'uuid-mongodb/migration';

// The same UUID as written by three legacy drivers. The subtype alone
// cannot tell us which byte order was used.
const expected = '00112233-4455-6677-8899-aabbccddeeff';
const samples = {
  javaLegacy: '7766554433221100ffeeddccbbaa9988',
  csharpLegacy: '33221100554477668899aabbccddeeff',
  pythonLegacy: '00112233445566778899aabbccddeeff',
};

for (const [from, hex] of Object.entries(samples)) {
  const input = new Binary(Buffer.from(hex, 'hex'), Binary.SUBTYPE_UUID_OLD);
  assert.equal(inspect(input).kind, 'legacy');
  const id = convert(input, { from });
  assert.equal(id.toString(), expected);
  assert.equal(inspect(id).kind, 'standard');
  process.stdout.write(`${from}  ${hex} -> ${id}\n`);
}
