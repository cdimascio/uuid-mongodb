<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cdimascio/uuid-mongodb/master/assets/uuid-mongodb-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/cdimascio/uuid-mongodb/master/assets/uuid-mongodb-lr-logo.png">
    <img src="https://raw.githubusercontent.com/cdimascio/uuid-mongodb/master/assets/uuid-mongodb-lr-logo.png" width="340" alt="uuid-mongodb">
  </picture>
</p>

<h1 align="center">uuid-mongodb</h1>

<p align="center"><strong>Store native UUIDs in MongoDB. Send readable IDs to your API clients.</strong></p>

<p align="center">
  <a href="https://www.npmjs.com/package/uuid-mongodb"><img alt="npm version" src="https://img.shields.io/npm/v/uuid-mongodb?logo=npm&amp;color=cb3837"></a>
  <a href="https://github.com/cdimascio/uuid-mongodb/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/cdimascio/uuid-mongodb/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://www.npmjs.com/package/uuid-mongodb"><img alt="Monthly downloads" src="https://img.shields.io/npm/dm/uuid-mongodb?color=007a4d"></a>
  <a href="#quick-start"><img alt="Node.js 22.13+" src="https://img.shields.io/badge/Node.js-22.13%2B-397a34?logo=nodedotjs&amp;logoColor=white"></a>
  <a href="#compatibility"><img alt="MongoDB Server 8 and 9.0" src="https://img.shields.io/badge/MongoDB%20Server-8%20%7C%209.0-00684a?logo=mongodb&amp;logoColor=white"></a>
  <a href="#compatibility"><img alt="MongoDB Node.js driver 6.9+ or 7.x" src="https://img.shields.io/badge/Node.js%20driver-6.9%2B%20%7C%207.x-116149?logo=mongodb&amp;logoColor=white"></a>
  <a href="#typescript"><img alt="TypeScript declarations included" src="https://img.shields.io/badge/TypeScript-included-3178c6?logo=typescript&amp;logoColor=white"></a>
  <a href="#contributors"><img alt="All Contributors" src="https://img.shields.io/badge/all_contributors-3-orange"></a>
  <a href="https://github.com/cdimascio/uuid-mongodb/blob/master/LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-52616b"></a>
</p>

<p align="center">
  <a href="#when-to-use-uuid-mongodb">Why uuid-mongodb?</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#try-the-examples">Examples</a> ·
  <a href="#nested-documents">Nested documents</a> ·
  <a href="#pagination">Pagination</a> ·
  <a href="#mongoose">Mongoose</a> ·
  <a href="#api">API</a> ·
  <a href="#upgrading-from-v2">Upgrade from v2</a>
</p>

Generate a time-ordered UUID, put it in a URL, and turn the URL parameter back into a MongoDB query.

```js
import { uuid } from 'uuid-mongodb';

const id = uuid.v7();                 // Native MongoDB UUID, BSON subtype 4
const param = id.toString();          // Dashed string for a URL
const filter = { _id: uuid.from(param) };

uuid.equals(id, filter._id);          // true
uuid.timestamp(id);                  // Date encoded in the ID
```

> **Upgrading from v2?** [Check the changes to JSON output, formatting and runtime requirements](#upgrading-from-v2). Existing subtype 4 data can stay in place.

## When to use uuid-mongodb

If you just need random IDs, MongoDB's [native UUID class](https://www.mongodb.com/docs/drivers/node/current/data-formats/bson/) already handles generation, storage and conversion to strings. **uuid-mongodb** builds on that same class. It adds helpers for time-based queries, nested API payloads and data written by older drivers.

| Task | MongoDB Node.js driver alone | uuid-mongodb v3 |
| --- | --- | --- |
| Generate a random UUID | `new UUID()` | `uuid.v4()` |
| Store a UUID as BSON subtype 4 | Insert the UUID directly | Same native UUID |
| Convert a UUID to a string | `id.toString()` | `id.toString()` |
| Generate a time-ordered UUIDv7 | Supply v7 bytes or text | `uuid.v7()` |
| Read a UUIDv7 timestamp | Decode the timestamp bytes | `uuid.timestamp(id)` |
| [Query a UUIDv7 time range](#query-a-uuidv7-time-range) | Construct the boundary IDs | `uuid.between(uuid.v7Min(start), uuid.v7Min(end))` |
| [Convert nested UUIDs to strings](#nested-documents) | Native UUIDs serialize to JSON automatically | `uuid.stringifyIds(doc)` also converts subtype 4 Binary values in a document copy |
| Parse selected fields in an API payload | Walk the fields and construct UUIDs | `uuid.parseIds(body, { paths: ['books.*.id'] })` |
| [Read legacy subtype 3 UUIDs](#reading-legacy-data) | Handle the original writer's byte order | `convert(value, { from: 'javaLegacy' })` |
| Format UUID text | Dashed or compact hex | Dashed, compact, braces or parentheses |
| [Type nested conversions](#typescript) | Define the transformed types | Infer them from the input and literal paths |

## Quick start

Install the package alongside your MongoDB driver.

```sh
npm install uuid-mongodb@3 mongodb
```

CommonJS works too, with `const { uuid } = require('uuid-mongodb')`.

### Compatibility

MongoDB Server and the `mongodb` npm package have independent version numbers. For **MongoDB Server 9.0**, use the **7.x Node.js driver**. No change to stored UUIDs is needed.

| Component | Versions |
| --- | --- |
| MongoDB Server | Tested on 8 and 9.0 |
| Node.js driver (`mongodb`) | Requires 6.9+ in the 6.x line or 7.x |
| Node.js | Requires 22.13+ · CI runs on 22, 24 and 26 |
| Mongoose (optional) | Examples tested with 9.x |

## Try the examples

**No database required for the first two examples.** From a fresh checkout, install the development dependencies and run the first example.

```sh
git clone https://github.com/cdimascio/uuid-mongodb.git
cd uuid-mongodb
npm ci
npm run example
```

Look for `"storedType": "UUID"` in the output. The example turns a compact book ID into a native BSON UUID, then returns a dashed string in the API response. Each command builds the local code automatically.

| Command | What you'll see | Server |
| --- | --- | --- |
| [`npm run example`](https://github.com/cdimascio/uuid-mongodb/blob/master/examples/quick-start.js) | UUIDv7 timestamps, deterministic v5 IDs, four text formats and nested JSON | None |
| [`npm run example:migration`](https://github.com/cdimascio/uuid-mongodb/blob/master/examples/migration.js) | Three different legacy byte orders decoded to the same UUID | None |
| [`npm run example:mongodb`](https://github.com/cdimascio/uuid-mongodb/blob/master/examples/mongodb.js) | Insert a user, look it up by a string ID and convert nested book IDs | MongoDB |
| [`npm run example:pagination`](https://github.com/cdimascio/uuid-mongodb/blob/master/examples/pagination.js) | Read two pages without duplicate orders and count IDs in a one-millisecond window | MongoDB |
| [`npm run example:mongoose`](https://github.com/cdimascio/uuid-mongodb/blob/master/examples/mongoose.js) | Create a UUID reference, populate a manager and serialize a lean result | MongoDB |

The database examples connect to `mongodb://127.0.0.1:27017` by default. They write sample records to the `uuid_examples` database and remove those records on exit. Use a development server. To choose another host, set `MONGODB_URI` before running the command.

```sh
MONGODB_URI=mongodb://127.0.0.1:27018 npm run example:mongodb
```

## Insert a document and find it by a string ID

Store the UUID directly. When an ID arrives in a URL, convert it back to the same BSON type before querying. A string and a binary UUID with identical text are different MongoDB keys.

```js
import { MongoClient } from 'mongodb';
import { uuid } from 'uuid-mongodb';

const client = new MongoClient('mongodb://127.0.0.1:27017');
try {
  const users = client.db('demo').collection('users');
  const { insertedId } = await users.insertOne({
    _id: uuid.v7(),
    name: 'Mary',
    books: [{ id: uuid.v4(), title: 'Dune' }],
  });

  const routeParam = insertedId.toString();
  const user = await users.findOne({ _id: uuid.from(routeParam) });
  console.log(uuid.stringifyIds(user));
} finally {
  await client.close();
}
```

Example output

```json
{
  "_id": "01950c13-8a1b-749c-9f8d-31ad48f99b12",
  "name": "Mary",
  "books": [
    { "id": "393967e0-8de1-41e8-9eb6-529269fb1459", "title": "Dune" }
  ]
}
```

### Handle untrusted input

Use `tryParse` to distinguish a malformed ID from a valid ID that doesn't match a user.

```js
app.get('/users/:id', async (req, res) => {
  const id = uuid.tryParse(req.params.id);
  if (!id) return res.sendStatus(400);

  const user = await users.findOne({ _id: id });
  if (!user) return res.sendStatus(404);
  res.json(uuid.stringifyIds(user));
});
```

## Nested documents

`stringifyIds` walks plain objects and arrays. It returns a copy with native UUIDs and 16-byte subtype 4 binaries converted to lowercase dashed strings. Other values, including dates, buffers, ObjectIds, decimals and legacy binaries, keep their original types. Use `JSON.stringify` separately if you need JSON text.

```js
const response = uuid.stringifyIds({
  _id: uuid.v7(),
  books: [{ id: uuid.v4(), title: 'Dune' }],
});

// Only these two fields become UUIDs. A title that looks like an ID stays text.
const document = uuid.parseIds(response, { paths: ['_id', 'books.*.id'] });
```

A `*` matches each element of an array. Missing fields and nulls are left alone. Invalid selected IDs and mismatched containers throw. A dot always separates path segments, so keys containing dots are skipped. Neither helper modifies the input.

For large results, convert one document at a time. This keeps the entire result set out of memory.

```js
for await (const user of users.find().map(uuid.stringifyIds)) {
  process.stdout.write(JSON.stringify(user) + '\n');
}
```

## Choosing a UUID

| Generate | Use when |
| --- | --- |
| `uuid.v7()` | You want IDs that sort by generation millisecond. The timestamp is visible to anyone with the ID. |
| `uuid.v4()` | You want random IDs without an embedded timestamp. |
| `uuid.v5(name, namespace)` | The same name and namespace must always produce the same ID, for example during imports. |
| `uuid.v1()` | You need compatibility with an existing v1 system. |

For repeatable imports, keep the namespace fixed. This example uses the DNS namespace and a domain name. Changing either input produces a different ID.

```js
const dns = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';
const catalog = uuid.v5('books.example.org', dns);
uuid.equals(catalog, uuid.v5('books.example.org', dns)); // true
uuid.version(catalog); // 5
```

## Pagination

Use the last ID from one page as the exclusive cursor for the next. Keep the sort direction consistent.

```js
async function page(cursor) {
  const filter = cursor == null ? {} : { _id: uuid.after(cursor) };
  const rows = await users.find(filter).sort({ _id: 1 }).limit(26).toArray();
  return {
    users: uuid.stringifyIds(rows.slice(0, 25)),
    next: rows.length > 25 ? rows[24]._id.toString() : null,
  };
}
```

For descending pages, pair `uuid.before(cursor)` with `sort({ _id: -1 })`. These comparisons follow BSON key order. UUIDv1 and v4 keys do **not** sort chronologically. Even [UUIDv7](https://www.rfc-editor.org/rfc/rfc9562.html#section-5.7) can differ from insertion order across machines or within one millisecond.

<details>
<summary>Sort by an explicit creation date with an ID tie-breaker</summary>

Create an index on `{ createdAt: 1, _id: 1 }`. Include both values in the cursor. Given the last row's `createdAt` as a Date and `id` as a string, fetch the next page with

```js
const rows = await users.find({
  $or: [
    { createdAt: { $gt: createdAt } },
    { createdAt, _id: uuid.after(id) },
  ],
}).sort({ createdAt: 1, _id: 1 }).limit(25).toArray();
```

</details>

### Query a UUIDv7 time range

For a collection using **only v7 keys**, find IDs generated during a UTC day. The lower bound is inclusive and the upper bound exclusive.

```js
const start = uuid.v7Min(new Date('2026-01-01T00:00:00Z'));
const end = uuid.v7Min(new Date('2026-01-02T00:00:00Z'));
const orders = await collection.find({ _id: uuid.between(start, end) }).toArray();
```

## Mongoose

Use [`Schema.Types.UUID`](https://mongoosejs.com/docs/schematypes.html#uuid) for IDs and references. A string default lets Mongoose cast the value with its own driver. Use `lean()` or `toObject()` before walking a document.

```js
import { Schema, model } from 'mongoose';
import { uuid } from 'uuid-mongodb';

const User = model('User', new Schema({
  _id: { type: Schema.Types.UUID, default: () => uuid.v7().toString() },
  name: String,
  manager: { type: Schema.Types.UUID, ref: 'User' },
}));

const user = await User.findById(id).populate('manager').lean();
const response = uuid.stringifyIds(user);
```

See the [complete Mongoose example](https://github.com/cdimascio/uuid-mongodb/blob/master/examples/mongoose.js) for connection, inserts, population and cleanup.

## TypeScript

`UUID` is the driver's type. The document helpers infer nested fields from the input and literal paths.

```ts
import { uuid, type UUID, type StringifyUUIDs } from 'uuid-mongodb';

interface User {
  _id: UUID;
  books: { id: UUID }[];
  createdAt: Date;
}

function toResponse(user: User): StringifyUUIDs<User> {
  return uuid.stringifyIds(user); // _id and books[].id become strings
}

function fromResponse(body: StringifyUUIDs<User>): User {
  return uuid.parseIds(body, { paths: ['_id', 'books.*.id'] });
}
```

Use a TypeScript module resolver that supports package exports, such as `NodeNext`. A dynamically constructed `string[]` of paths produces `unknown` because the converted fields are only known at runtime.

## API

The main module exposes these functions on `uuid` and as named exports. [Legacy conversion](#reading-legacy-data) has its own entry point. `UUIDInput` accepts a UUID string in any format below, a native UUID, a 16-byte subtype 4 Binary, or a 16-byte Buffer or Uint8Array.

| Function | Result |
| --- | --- |
| `v1()` · `v4()` · `v5(name, namespace)` · `v7()` | [Generate a native UUID](#choosing-a-uuid). A v5 name can be a string or Uint8Array. |
| `stringifyIds(value)` | A copy with UUIDs converted to text, typed as `StringifyUUIDs<T>`. |
| `parseIds(value, { paths })` | Convert [selected fields](#nested-documents) to UUIDs, typed as `ParseUUIDs<T, Paths>` for a literal path tuple. |
| `from(input)` | A native UUID. Invalid input, including an empty string, throws. |
| `tryParse(value)` | UUID or `null`. |
| `isValid(value)` | Checks supported shape, byte length and BSON subtype. Accepts all 128-bit values. |
| `isValid(value, { version: 7 })` | Also checks RFC version and variant. |
| `version(input)` | RFC version number, 0 for Nil or 15 for Max. Throws for unrecognized layouts. |
| `equals(a, b)` · `isNil(input)` | Compare UUID bytes or check for all zeroes. |
| `format(input, style)` | Lowercase UUID text. Defaults to `D`. |
| `toBytes(input)` | An independent 16-byte Buffer. |
| `toBase64(input)` · `fromBase64(text)` | Encode or decode padded standard Base64 explicitly. |
| `timestamp(input)` | Generation Date for a v7 UUID. |
| `v7Min(dateOrMillis)` | Smallest v7 UUID at a given unsigned 48-bit Unix millisecond. |
| `after(id)` · `before(id)` | MongoDB `$gt` or `$lt` filter. |
| `between(start, end)` | MongoDB `$gte` and `$lt` filter. |

`from` reads upper- or lowercase hex. Every `format` output round-trips.

| Style | Example |
| --- | --- |
| `D` | `393967e0-8de1-11e8-9eb6-529269fb1459` |
| `N` | `393967e08de111e89eb6529269fb1459` |
| `B` | `{393967e0-8de1-11e8-9eb6-529269fb1459}` |
| `P` | `(393967e0-8de1-11e8-9eb6-529269fb1459)` |

Use the `UUIDFormat` type for the four styles above. Base64 is explicit because a Base64 string can represent arbitrary binary data.

```js
const id = uuid.v4();
const compact = uuid.format(id, 'N');
const encoded = uuid.toBase64(id);
uuid.equals(compact, uuid.fromBase64(encoded)); // true
uuid.toBytes(id).length;                       // 16
uuid.isNil('00000000-0000-0000-0000-000000000000'); // true
```

Catch `UUIDError` and check `error.code` for `INVALID_UUID`, `INVALID_FORMAT`, `INVALID_TIMESTAMP` or `INVALID_REPRESENTATION`.

## Upgrading from v2

**Existing subtype 4 data can stay in place.** The main change is what your application receives. v2 added custom methods to a BSON Binary. v3 returns the driver's native UUID, which is a Binary subclass. Its default JSON representation is a dashed string.

### Feature comparison

| Capability | v2 | v3 |
| --- | --- | --- |
| Generate v1 and v4 UUIDs | ✅ | ✅ |
| Read dashed UUID strings and subtype 4 Binary | ✅ | ✅ |
| Store standard BSON subtype 4 | ✅ | ✅ |
| Format as D, N, B or P | ✅ On the instance | ✅ With `uuid.format` |
| Parse all four text formats and raw bytes | — | ✅ |
| Base64 JSON output | Default | Explicit with `uuid.toBase64` |
| Global serialization mode | `MUUID.mode()` | Removed |
| Native MongoDB UUID instances | — | ✅ |
| Generate deterministic v5 and time-ordered v7 UUIDs | — | ✅ |
| Validate, compare and parse without throwing | — | ✅ |
| Convert nested documents and selected paths | — | ✅ |
| Extract v7 timestamps and query time ranges | — | ✅ |
| Build cursor filters for pagination | — | ✅ |
| Decode Java, C# and Python legacy UUIDs | — | ✅ |
| Infer TypeScript document transformations | — | ✅ |

### Changes to make before upgrading

1. Use Node.js 22.13+ and install a compatible `mongodb` peer dependency alongside the package.
2. Replace global mode and custom formatting calls using the table below.
3. Check API responses, caches and message payloads for consumers that expect Base64. Keep those fields encoded explicitly until both ends agree on the format.

| v2 | v3 |
| --- | --- |
| `const MUUID = require('uuid-mongodb')` | Still works for `v1`, `v4` and `from`. ESM can use `import { uuid } from 'uuid-mongodb'`. |
| `MUUID.mode('relaxed')` | Remove the call. Native UUIDs serialize as dashed strings. |
| `MUUID.mode('canonical')` | Use `uuid.toBase64(id)` on fields that must retain v2's default JSON representation. |
| `id.toString('N')` | `uuid.format(id, 'N')`. Native `toString('hex')` also returns compact hex. |
| `MUUID.from('')` | Throws. Call a generator explicitly for a new ID. |
| `MUUID` type | Import `type UUID` from `uuid-mongodb` or `mongodb`. |

For example, these two responses use the same database ID. Choose the one your client expects.

```js
const id = uuid.from('393967e0-8de1-11e8-9eb6-529269fb1459');
const existingClient = { id: uuid.toBase64(id) };
const newClient = { id: id.toString() };
uuid.equals(uuid.fromBase64(existingClient.id), newClient.id); // true
```

### Reading legacy data

Use the separate migration entry point for [legacy BSON UUID representations](https://specifications.readthedocs.io/en/latest/bson-binary-uuid/uuid/). Subtype 3 alone cannot identify byte order. Confirm the original writer's settings against a known ID first.

```js
import { inspect, convert } from 'uuid-mongodb/migration';

inspect(document.ownerId); // e.g. { kind: 'legacy', subtype: 3, length: 16 }

// Only when the writer used C# legacy byte order
const ownerId = convert(document.ownerId, { from: 'csharpLegacy' });
```

`inspect(value).kind` reports `standard`, `legacy`, `string`, `bytes`, `base64` or `invalid`. Binary inputs also report their subtype and length.

`convert` accepts `javaLegacy`, `csharpLegacy` or `pythonLegacy` for subtype 3, `base64` for encoded strings, and `standard` for normal UUID inputs. The migration module exports these choices as the TypeScript type `Representation`. The only supported target is `standard`. Conversion returns a new subtype 4 UUID and performs no writes. MongoDB `_id` values are immutable. Plan a copy and reference migration if the primary key itself must change.

## Development

```sh
npm ci
npm run lint
npm run coverage
```

CI requires 95% line and function coverage and 90% branch coverage across the compiled library. Run `npm run benchmark` to compare local generation rates, BSON size and serialization rates for ObjectIds, UUIDs and strings. This microbenchmark excludes database and network operations.

To include integration tests, set `MONGODB_URI` to a disposable MongoDB instance. The tests create and drop a uniquely named collection in `uuid_examples`. CI also runs [all five examples](#try-the-examples) for every Node.js and driver combination.

Inspired by [mongo-uuid](https://github.com/srcagency/mongo-uuid).

## Contributors

Thanks goes to these wonderful people ([emoji key](https://allcontributors.org/docs/en/emoji-key)):

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore -->
<table>
 <tr><td align="center"><a href="https://github.com/cdimascio"><img src="https://avatars1.githubusercontent.com/u/4706618?v=4" width="100px;" alt="Carmine DiMascio"/><br /><sub><b>Carmine DiMascio</b></sub></a><br /><a href="https://github.com/cdimascio/uuid-mongodb/commits?author=Carmine-DiMascio" title="Code">💻</a></td><td align="center"><a href="https://glassechidna.com.au"><img src="https://avatars1.githubusercontent.com/u/482276?v=4" width="100px;" alt="Benjamin Dobell"/><br /><sub><b>Benjamin Dobell</b></sub></a><br /><a href="https://github.com/cdimascio/uuid-mongodb/commits?author=Benjamin-Dobell" title="Code">💻</a></td>
<td align="center"><a href="https://github.com/bytenik"><img src="https://avatars0.githubusercontent.com/u/441347?v=4" width="100px;" alt="David Pfeffer"/><br /><sub><b>David Pfeffer</b></sub></a><br /><a href="https://github.com/cdimascio/uuid-mongodb/commits?author=bytenik" title="Code">💻</a></td></tr></table>

<!-- ALL-CONTRIBUTORS-LIST:END -->

This project follows the [all-contributors](https://github.com/all-contributors/all-contributors) specification. Contributions of any kind welcome!

## License

[MIT](./LICENSE)

<a href="https://www.buymeacoffee.com/m97tA5c" target="_blank"><img src="https://bmc-cdn.nyc3.digitaloceanspaces.com/BMC-button-images/custom_images/orange_img.png" alt="Buy Me A Coffee" style="height: auto !important;width: auto !important;" ></a>
