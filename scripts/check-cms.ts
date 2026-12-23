// Self-check for the CMS write guards: node scripts/check-cms.ts
import assert from 'node:assert/strict'
import { pageName, uploadName, sameOrigin } from '../cms/plugin.ts'

assert.equal(pageName('academiq.html'), 'academiq.html')
for (const bad of ['../index.html', 'a/b.html', '.html', 'x.htm', 'X.HTML', '', null]) assert.equal(pageName(bad), null, String(bad))
assert.equal(uploadName('My Cover (1).PNG'), 'my-cover-1.png')
for (const bad of ['../../etc/passwd', 'evil.html', 'x.js', '.png', null]) assert.equal(uploadName(bad), null, String(bad))
assert.equal(uploadName('../../a.png'), 'a.png') // folders are dropped
assert.ok(sameOrigin(undefined, '127.0.0.1:5174'))
assert.ok(sameOrigin('http://127.0.0.1:5174', '127.0.0.1:5174'))
assert.ok(!sameOrigin('https://evil.example', '127.0.0.1:5174'))
assert.ok(!sameOrigin('null', '127.0.0.1:5174'))
console.log('cms guards: ok')
