import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { z } from 'zod';
import { AlertCircle, Eye, EyeOff, LogIn } from 'lucide-react';
import { loginAdmin } from './adminLoginApi';
import { useAuth } from './useAuth';
import { OtpAuthForm } from './OtpAuthForm';
import { getDefaultLandingRoute, isAdminRole, isPathAllowedForRole, webAdminOnlyMessage } from '@/lib/permissions';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'Email wajib diisi')
    .email('Format alamat email tidak valid'),
  password: z
    .string()
    .min(1, 'Kata sandi wajib diisi'),
});

export function LoginPage(): React.JSX.Element {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, logout, isAuthenticated, role } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordReset, setShowPasswordReset] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // If redirected with serverError in location state
  useEffect(() => {
    const stateError = (location.state as { serverError?: string })?.serverError;
    if (stateError) {
      setServerError(stateError);
    }
  }, [location.state]);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (!isAdminRole(role)) {
      logout();
      setServerError(webAdminOnlyMessage);
    } else {
      navigate(getDefaultLandingRoute(role), { replace: true });
    }
  }, [isAuthenticated, role, navigate, logout]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMessage('');
    setServerError(null);
    setFormErrors({});

    const validationResult = loginSchema.safeParse({ email, password });
    if (!validationResult.success) {
      const errors: Record<string, string> = {};
      validationResult.error.errors.forEach((err) => {
        if (err.path[0]) {
          errors[err.path[0] as string] = err.message;
        }
      });
      setFormErrors(errors);
      return;
    }

    setIsLoading(true);
    try {
      const { token, user } = await loginAdmin(email, password);

      const defaultLanding = getDefaultLandingRoute(user.role);
      const rawFrom = (location.state as { from?: { pathname: string } })?.from?.pathname;

      // Only redirect to `from` if it exists, is not login/root, and is authorized for the user's role
      const targetRoute =
        rawFrom && rawFrom !== '/login' && rawFrom !== '/' && isPathAllowedForRole(rawFrom, user.role)
          ? rawFrom
          : defaultLanding;

      setIsRedirecting(true);
      await new Promise((resolve) => setTimeout(resolve, 900));
      login(token, user);
      navigate(targetRoute, { replace: true });
    } catch (err: unknown) {
      if (err instanceof Error) {
        setServerError(err.message);
      } else {
        setServerError('Gagal melakukan proses masuk. Silakan periksa koneksi Anda.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-canvas flex flex-col justify-center items-center p-4 sm:p-6">
      {isRedirecting && (
        <div
          className="fixed inset-0 z-9999 flex flex-col items-center justify-center bg-linear-to-br from-[#0077B6] via-[#005F8D] to-[#023E8A] text-white"
          aria-live="polite"
        >
          <div className="relative flex items-center justify-center">
            <div className="pointer-events-none absolute h-28 w-64 rounded-full bg-sky-200/25 blur-3xl animate-logo-aura" />
            <img
              src="/Logo-ROADIS.png"
              alt="Logo ROADIS"
              className="relative h-28 sm:h-32 w-auto object-contain animate-logo-splash logo-brand-shadow"
            />
          </div>
          <p className="mt-3 text-xs sm:text-sm font-medium tracking-wide text-white/85">
            Berhasil Masuk! Memuat Dashboard...
          </p>
          <div className="mt-5 h-1.5 w-40 overflow-hidden rounded-full bg-white/20">
            <div className="h-full w-2/5 rounded-full bg-linear-to-r from-sky-200 via-white to-sky-200 animate-loading-sweep" />
          </div>
        </div>
      )}

      <div className="w-full max-w-4xl rounded-[28px] md:rounded-[34px] bg-white shadow-2xl border border-slate-200/70 overflow-hidden grid grid-cols-1 md:grid-cols-2 animate-page-enter">
        {/* Mobile Brand Header */}
        <div className="md:hidden bg-linear-to-br from-[#0077B6] via-[#005F8D] to-[#023E8A] text-white px-6 py-7 rounded-b-[36px] text-center">
          <div className="relative mx-auto mb-2 inline-flex items-center justify-center">
            <div className="pointer-events-none absolute h-20 w-44 rounded-full bg-sky-200/20 blur-2xl animate-logo-aura" />
            <img
              src="/Logo-ROADIS.png"
              alt="Logo ROADIS"
              className="relative h-20 w-auto object-contain animate-logo-float logo-brand-shadow"
            />
          </div>
          <h1 className="text-lg font-extrabold tracking-tight">Kabupaten Indramayu</h1>
          <p className="mt-1 text-xs text-white/80">
            Portal Administrasi & Pemantauan Jalan
          </p>
        </div>

        <div className="p-6 sm:p-10 md:p-11 flex flex-col justify-center">
          {showPasswordReset ? (
            <OtpAuthForm
              initialEmail={email}
              onBack={() => setShowPasswordReset(false)}
              onSuccess={(message) => {
                setPassword('');
                setFormErrors({});
                setServerError(null);
                setSuccessMessage(message);
                setShowPasswordReset(false);
              }}
            />
          ) : (
          <>
          <div className="mb-6">
            <h2 className="text-2xl font-extrabold tracking-tight text-navy-deepest">
              Masuk ke Akun
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-muted">
              Masukkan kredensial resmi administrator untuk mengakses dashboard.
            </p>
          </div>

          {serverError && (
            <div
              className="mb-5 p-3.5 rounded-control bg-severity-berat/10 border border-severity-berat/20 flex items-start gap-2.5 text-xs text-severity-berat font-medium"
              role="alert"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          )}
          {successMessage && (
            <p className="mb-5 rounded-control bg-canvas p-3.5 text-sm text-navy-deepest" role="status">
              {successMessage}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="Alamat Email"
              id="login-email"
              type="email"
              required
              autoComplete="email"
              placeholder="nama@indramayukab.go.id"
              value={email}
              error={formErrors.email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
            />

            <Input
              label="Kata Sandi"
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              error={formErrors.password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={isLoading}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="text-muted hover:text-navy-deepest focus:outline-none disabled:opacity-50 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              }
            />

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="md"
                className="w-full"
                isLoading={isLoading}
                leftIcon={<LogIn className="w-4 h-4" />}
              >
                Masuk Sekarang
              </Button>
            </div>
          </form>

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-navy-primary">
            <button type="button" disabled={isLoading} className="hover:underline" onClick={() => setShowPasswordReset(true)}>
              Lupa kata sandi?
            </button>
          </div>

          <p className="mt-6 text-center md:text-left text-[11px] text-muted">
            Akses terbatas untuk personel berwenang Pemkab Indramayu & Dinas PU.
          </p>
          </>
          )}
        </div>

        {/* Right: Curved Brand Panel (Desktop) */}
        <div className="hidden md:flex flex-col items-center justify-center text-center p-10 bg-linear-to-br from-[#0077B6] via-[#005F8D] to-[#023E8A] text-white rounded-l-[110px] relative overflow-hidden">
          <div className="relative mb-3 inline-flex items-center justify-center">
            <div className="pointer-events-none absolute h-28 w-60 rounded-full bg-sky-200/20 blur-3xl animate-logo-aura" />
            <img
              src="/Logo-ROADIS.png"
              alt="Logo ROADIS"
              className="relative h-28 w-auto object-contain animate-logo-float logo-brand-shadow"
            />
          </div>
          <h1 className="text-xl font-extrabold tracking-tight">
            Kabupaten Indramayu
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-white/85 max-w-xs">
            Portal Administrasi & Pemantauan Kerusakan Jalan Kabupaten Indramayu.
          </p>
        </div>
      </div>
    </main>
  );
}
