import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: false,
  root: fileURLToPath(new URL('..', import.meta.url)),
  esbuild: { jsx: 'automatic' },
  resolve: { alias: {
    '@': fileURLToPath(new URL('../src', import.meta.url)),
    'react-router-dom': 'react-router',
  } },
  plugins: [{
    name: 'test-router-context',
    resolveId: (id) => id === 'virtual:test-router' ? '\0test-router' : undefined,
    load: (id) => id === '\0test-router' ? "export { MemoryRouter } from 'react-router-dom';" : undefined,
  }],
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false, watch: null },
});

const storage = new Map();
const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  },
});
after(async () => {
  await vite.close();
  if (previousStorage) Object.defineProperty(globalThis, 'localStorage', previousStorage);
  else delete globalThis.localStorage;
});

const { otpApi, otpCodeSchema, otpErrorMessage, otpRequestMessage } =
  await vite.ssrLoadModule('/src/features/auth/otpApi.ts');
const { MemoryRouter } = await vite.ssrLoadModule('virtual:test-router');
const { OtpAuthForm } = await vite.ssrLoadModule('/src/features/auth/OtpAuthForm.tsx');
const { LoginPage } = await vite.ssrLoadModule('/src/features/auth/LoginPage.tsx');
const { loginAdmin } = await vite.ssrLoadModule('/src/features/auth/adminLoginApi.ts');
const { authStore } = await vite.ssrLoadModule('/src/features/auth/authStore.ts');
const { ProtectedRoute } = await vite.ssrLoadModule('/src/features/auth/ProtectedRoute.tsx');
const { RoleGuard } = await vite.ssrLoadModule('/src/features/auth/RoleGuard.tsx');
const { setAuthToken, setUnauthorizedHandler } =
  await vite.ssrLoadModule('/src/services/api/client.ts');
const { getDefaultLandingRoute, isPathAllowedForRole } =
  await vite.ssrLoadModule('/src/lib/permissions.ts');

const email = 'admin@example.invalid';
const otp = '012345';
const adminRoutes = [
  ['admin_pemdes', '/pemdes/beranda'],
  ['admin_pu', '/pu/beranda'],
  ['super_admin', '/superadmin/beranda'],
];

function renderAt(path, component) {
  return renderToStaticMarkup(React.createElement(MemoryRouter, { initialEntries: [path] }, component));
}

test('/login keeps email, password and recovery with no public registration entry point', async () => {
  const html = renderAt('/login', React.createElement(LoginPage));
  assert.match(html, /type="email"/);
  assert.match(html, /type="password"/);
  assert.match(html, /Masuk Sekarang/);
  assert.match(html, /Lupa kata sandi\?/i);
  assert.doesNotMatch(html, /daftar akun|registrasi warga|(?:href|action)="[^"]*\/(?:register|daftar)\b/i);

  const router = await readFile(new URL('../src/app/router.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(router, /\bpath\s*=\s*["'][^"']*\b(?:register|daftar|registrasi|sign-?up)\b/i);
  assert.deepEqual(Object.keys(otpApi).sort(), ['forgotPassword', 'resetPassword']);
});

test('sends the verified forgot/reset password DTOs without a session token', async (t) => {
  const paths = [];
  setAuthToken('existing-session');
  t.after(() => setAuthToken(null));
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const path = new URL(url).pathname;
    const body = JSON.parse(options.body);
    assert.equal(options.headers.get('Authorization'), null);
    paths.push([options.method, path, body]);
    return Response.json({ status: 'success' });
  });

  await otpApi.forgotPassword(email);
  await otpApi.resetPassword({ email, otp, new_password: 'password-baru' });
  assert.deepEqual(paths, [
    ['POST', '/api/forgot-password', { email }],
    ['POST', '/api/reset-password', { email, otp, new_password: 'password-baru' }],
  ]);
});

test('recovery presents safe errors and keeps the existing session on a public failure', async (t) => {
  let loggedOut = false;
  setUnauthorizedHandler(() => { loggedOut = true; });
  t.after(() => setUnauthorizedHandler(authStore.logout));
  const fetch = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ error: 'Email tidak terdaftar' }, { status: 401 }));
  await assert.rejects(() => otpApi.forgotPassword(email), (error) => {
    assert.equal(otpErrorMessage(error, 'forgot-password'), 'Permintaan kode OTP gagal. Coba lagi nanti.');
    return true;
  });
  assert.equal(loggedOut, false);
  assert.match(otpRequestMessage, /^Jika alamat email memenuhi syarat/);

  fetch.mock.mockImplementation(async () => new Response('Too many requests', { status: 429 }));
  await assert.rejects(() => otpApi.resetPassword({ email, otp, new_password: 'password-uji' }),
    (error) => /Terlalu banyak percobaan OTP/.test(otpErrorMessage(error, 'reset-password')));

  fetch.mock.mockImplementation(async () => Response.json({ status: 'error' }, { status: 400 }));
  await assert.rejects(() => otpApi.resetPassword({ email, otp, new_password: 'password-uji' }),
    (error) => /salah, kedaluwarsa, atau sudah digunakan/.test(otpErrorMessage(error, 'reset-password')));
});

test('requires exactly six digits and starts password recovery with submission disabled', () => {
  assert.equal(otpCodeSchema.parse(otp), otp);
  for (const invalid of ['', '12345', '1234567', '12345a', '１２３４５６', '123456\n']) {
    assert.equal(otpCodeSchema.safeParse(invalid).success, false);
  }
  const html = renderToStaticMarkup(React.createElement(OtpAuthForm, {
    initialEmail: email, onBack() {}, onSuccess() {},
  }));
  assert.match(html, /<button[^>]*type="submit"[^>]*disabled=""/);
  assert.match(html, /Kirim OTP ke Email/);
  assert.doesNotMatch(html, /CAPTCHA|Daftar Sekarang/i);
});

for (const [role, ownPath] of adminRoutes) {
  test(`logs in ${role} and permits only its own guarded dashboard`, async (t) => {
    t.mock.method(globalThis, 'fetch', async (url, options) => {
      assert.equal(new URL(url).pathname, '/api/login');
      assert.equal(options.method, 'POST');
      assert.deepEqual(JSON.parse(options.body), { email, password: 'password-uji' });
      return Response.json({ token: 'test-admin-session', user: { id: 9, nama: 'Admin Uji', email, role } });
    });
    const { token, user } = await loginAdmin(email, 'password-uji');
    assert.equal(token, 'test-admin-session');
    assert.equal(user.role, role);
    assert.equal(getDefaultLandingRoute(role), ownPath);
    authStore.setSession(token, user);
    t.after(() => authStore.logout());

    for (const [allowedRole, path] of adminRoutes) {
      const html = renderAt(path, React.createElement(ProtectedRoute, null,
        React.createElement(RoleGuard, { allowedRoles: [allowedRole] }, 'Dashboard administratif')));
      assert.equal(html.includes('Dashboard administratif'), role === allowedRole);
      assert.equal(html.includes('Hak Akses Ditolak'), role !== allowedRole);
      assert.equal(isPathAllowedForRole(path, role), role === allowedRole);
    }
  });
}

test('rejects Warga and unknown roles when logging in or opening a protected page', async (t) => {
  t.after(() => authStore.logout());
  for (const role of ['warga', 'unknown-role', undefined]) {
    const user = { id: 9, email, role };
    const fetch = t.mock.method(globalThis, 'fetch', async () =>
      Response.json({ token: 'test-disallowed-session', user }));
    await assert.rejects(() => loginAdmin(email, 'password-uji'), /Akses Ditolak/);
    fetch.mock.restore();
    assert.equal(authStore.getState().isAuthenticated, false);

    authStore.setSession('test-existing-session', user);
    const html = renderAt('/pemdes/beranda',
      React.createElement(ProtectedRoute, null, 'Dashboard administratif'));
    assert.doesNotMatch(html, /Dashboard administratif/);
    authStore.logout();
  }
});
