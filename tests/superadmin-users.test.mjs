import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: false,
  root: fileURLToPath(new URL('..', import.meta.url)),
  resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false, watch: null },
});
after(() => vite.close());

const { createManagedUser, listManagedUsers, updateManagedUser, deleteManagedUser } =
  await vite.ssrLoadModule('/src/features/superadmin/api/superadminUsers.ts');

const account = { name: 'Synthetic admin', email: 'admin@example.invalid', role: 'admin_pu' };
const list = users => Response.json({ data: { users, page: 1, limit: 10, total: users.length } });

test('Web creates administrative users only', async (t) => {
  const payload = { ...account, password: 'test-password' };
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(new URL(url).pathname, '/api/superadmin/users');
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(options.body), payload);
    return Response.json({ data: { ...account, id: 17 } });
  });

  await assert.rejects(createManagedUser({ ...payload, role: 'warga' }), /akun administratif/);
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal((await createManagedUser(payload)).id, 17);
  assert.equal(fetch.mock.callCount(), 1);
});

test('GET normalizes canonical and legacy users for edit and delete', async (t) => {
  const seen = [];
  t.mock.method(globalThis, 'fetch', async (url, { method, body }) => {
    const { pathname } = new URL(url);
    seen.push([method, pathname]);
    if (method === 'GET') {
      return list([{ ...account, id: 17 }, { ...account, ID: 42, wilayah: { ID: 0, nama: '', tipe: '' } }]);
    }
    if (method === 'PUT') {
      assert.deepEqual(JSON.parse(body), { name: 'Synthetic update' });
      return Response.json({ data: { ...account, id: 42, name: 'Synthetic update' } });
    }
    return Response.json({ status: 'success' });
  });
  const { users } = await listManagedUsers();
  assert.deepEqual(users.map(user => user.id), [17, 42]);
  assert.equal(users[1].wilayah, null);
  assert.equal((await updateManagedUser(users[1].id, { name: 'Synthetic update' })).id, 42);
  await deleteManagedUser(users[0].id);
  assert.deepEqual(seen, [
    ['GET', '/api/superadmin/users'],
    ['PUT', '/api/superadmin/users/42'],
    ['DELETE', '/api/superadmin/users/17'],
  ]);
});

test('malformed or conflicting IDs never produce a mutation request', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => list([{ ...account, id: 17, ID: 42 }]));
  await assert.rejects(listManagedUsers());
  await assert.rejects(updateManagedUser(undefined, {}));
  assert.throws(() => deleteManagedUser(0));
  assert.equal(fetch.mock.callCount(), 1);
});
