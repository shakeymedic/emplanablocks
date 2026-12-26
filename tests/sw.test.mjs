// B11: how the service worker answers when the server is failing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

async function respond(status, cached) {
    let handler;
    const stored = [];
    const cache = { match: async () => cached, put: (req, res) => { stored.push(res); } };
    const res = { status, ok: status >= 200 && status < 300, type: 'basic', clone() { return this; } };
    vm.runInNewContext(source, {
        self: { location: { origin: 'https://app.test' }, addEventListener: (type, fn) => { if (type === 'fetch') handler = fn; } },
        caches: { open: async () => cache }, fetch: async () => res, setTimeout: () => 0, URL, Request, Promise
    });
    let answer;
    handler({ request: { method: 'GET', url: 'https://app.test/js/app.js', mode: 'cors' }, respondWith: (p) => { answer = p; } });
    return { answer: await answer, res, stored };
}

test('B11: a 5xx answer falls back to the cached file and is not stored', async () => {
    const cached = { status: 200 };
    for (const status of [500, 503]) {
        const r = await respond(status, cached);
        assert.equal(r.answer, cached);
        assert.equal(r.stored.length, 0);
    }
});

test('B11: a 5xx with nothing cached, a 404 and a good answer are passed through', async () => {
    const none = await respond(503, undefined);
    assert.equal(none.answer, none.res);
    const gone = await respond(404, { status: 200 });
    assert.equal(gone.answer, gone.res);
    const good = await respond(200, { status: 200 });
    assert.equal(good.answer, good.res);
    assert.equal(good.stored.length, 1);
});
