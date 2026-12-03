import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useOtpAuth } from './useOtpAuth';

interface OtpAuthFormProps {
  initialEmail: string;
  onBack: () => void;
  onSuccess: (message: string) => void;
}

export function OtpAuthForm({ initialEmail, onBack, onSuccess }: OtpAuthFormProps) {
  const form = useOtpAuth(initialEmail, onSuccess);
  const busy = form.pending !== null;

  return (
    <>
      <div className="mb-5">
        <h2 className="text-2xl font-extrabold tracking-tight text-navy-deepest">
          Atur Ulang Kata Sandi
        </h2>
        <p className="mt-1.5 text-sm text-muted">
          Minta kode OTP melalui email untuk membuat kata sandi baru.
        </p>
      </div>
      <form className="space-y-3" onSubmit={form.submit} noValidate>
        <Input label="Alamat Email" type="email" autoComplete="email" required disabled={busy}
          value={form.email} onChange={(event) => form.changeEmail(event.target.value)} />

        <Button variant="outline" isLoading={form.pending === 'send'}
          disabled={busy} onClick={() => void form.sendOtp()}>
          {form.hasOtpRequest ? 'Kirim Ulang OTP' : 'Kirim OTP ke Email'}
        </Button>

        {form.info && <p className="text-sm text-navy-deepest" role="status">{form.info}</p>}
        {form.hasOtpRequest && (
          <>
            <Input label="Kode OTP" inputMode="numeric" autoComplete="one-time-code" required
              disabled={busy} maxLength={6} value={form.otp}
              onChange={(event) => form.setOtp(event.target.value.replace(/[^0-9]/g, ''))} />
            <Input label="Kata Sandi Baru" type="password"
              autoComplete="new-password" required disabled={busy}
              value={form.password} onChange={(event) => form.setPassword(event.target.value)} />
          </>
        )}
        {form.error && <p className="text-sm font-medium text-severity-berat" role="alert">{form.error}</p>}

        <Button className="w-full" type="submit" disabled={!form.canSubmit} isLoading={form.pending === 'submit'}>
          Simpan Kata Sandi Baru
        </Button>
        <button type="button" onClick={onBack} disabled={busy}
          className="text-sm font-semibold text-navy-primary hover:underline disabled:opacity-50">
          Kembali ke Masuk
        </button>
      </form>
    </>
  );
}
