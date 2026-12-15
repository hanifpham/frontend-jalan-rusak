import { useEffect, useState, type FormEvent } from 'react';
import {
  newPasswordSchema,
  otpApi,
  otpCodeSchema,
  otpEmailSchema,
  otpErrorMessage,
  otpRequestMessage,
} from './otpApi';

export function useOtpAuth(initialEmail: string, onSuccess: (message: string) => void) {
  const [email, setEmail] = useState(initialEmail);
  const [requestedEmail, setRequestedEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [pending, setPending] = useState<'send' | 'submit' | null>(null);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  const hasOtpRequest = requestedEmail !== '' && requestedEmail === email.trim().toLowerCase();

  function changeEmail(value: string) {
    setEmail(value);
    if (value.trim().toLowerCase() !== requestedEmail) {
      setCooldownSeconds(0);
      setRequestedEmail('');
      setOtp('');
      setInfo('');
      setError('');
    }
  }

  async function sendOtp() {
    if (pending || cooldownSeconds > 0) return;
    setError('');
    setInfo('');
    const address = otpEmailSchema.safeParse(email);
    if (!address.success) {
      setError(address.error.issues[0]?.message ?? 'Masukkan alamat email yang valid.');
      return;
    }
    setPending('send');
    try {
      await otpApi.forgotPassword(address.data);
      setRequestedEmail(address.data.toLowerCase());
      setCooldownSeconds(600);
      setOtp('');
      setInfo(otpRequestMessage);
    } catch (err) {
      setError(otpErrorMessage(err, 'forgot-password'));
    } finally {
      setPending(null);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError('');
    const address = otpEmailSchema.safeParse(email);
    const code = otpCodeSchema.safeParse(otp);
    const validPassword = newPasswordSchema.safeParse(password);
    if (!address.success || !hasOtpRequest || !code.success) {
      setError('Minta kode untuk alamat email ini, lalu masukkan 6 digit kode OTP.');
      return;
    }
    if (!validPassword.success) {
      setError(validPassword.error.issues[0]?.message ?? 'Periksa kata sandi Anda.');
      return;
    }

    setPending('submit');
    try {
      await otpApi.resetPassword({ email: address.data, otp: code.data, new_password: password });
      onSuccess('Kata sandi berhasil diatur ulang. Silakan masuk kembali.');
    } catch (err) {
      setError(otpErrorMessage(err, 'reset-password'));
    } finally {
      setPending(null);
    }
  }

  return {
    email, changeEmail, password, setPassword, otp, setOtp, pending, error, info, hasOtpRequest, cooldownSeconds, sendOtp, submit,
    canSubmit: hasOtpRequest && otpCodeSchema.safeParse(otp).success && !pending,
  };
}
