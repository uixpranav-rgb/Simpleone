// Self-check for the CMS write guards: node scripts/check-cms.ts
import assert from 'node:assert/strict'
import { shape, uploadName, sameOrigin } from '../cms/plugin.ts'

const two = { cases: [{ slug: 'a' }, { slug: 'b' }] }
assert.equal(shape(two), shape({ cases: [{ slug: 'b' }, { slug: 'a' }] })) // the order may change
for (const bad of [{ cases: [{ slug: 'a' }] }, {}, null]) assert.notEqual(shape(bad), shape(two))
assert.equal(uploadName('My Cover (1).PNG'), 'my-cover-1.png')
for (const bad of ['../../etc/passwd', 'evil.html', 'x.js', '.png', null]) assert.equal(uploadName(bad), null, String(bad))
assert.equal(uploadName('../../a.png'), 'a.png') // folders are dropped
assert.ok(sameOrigin(undefined, '127.0.0.1:5174'))
assert.ok(sameOrigin('http://127.0.0.1:5174', '127.0.0.1:5174'))
assert.ok(!sameOrigin('https://evil.example', '127.0.0.1:5174'))
assert.ok(!sameOrigin('null', '127.0.0.1:5174'))
console.log('cms guards: ok')
