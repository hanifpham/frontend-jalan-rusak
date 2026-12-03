import { z } from 'zod';
import { apiClient } from '@/services/api/client';
import { isApiError } from '@/services/api/errors';

export const otpEmailSchema = z.string().trim().email('Masukkan alamat email yang valid.');
export const otpCodeSchema = z.string().regex(/^[0-9]{6}$/, 'Masukkan 6 digit kode OTP.');
export const newPasswordSchema = z.string()
  .refine((value) => Array.from(value).length >= 6, 'Kata sandi minimal 6 karakter.')
  .refine((value) => new TextEncoder().encode(value).length <= 72, 'Kata sandi terlalu panjang.');

export const otpRequestMessage = 'Jika alamat email memenuhi syarat, kode OTP akan dikirim.';

type Action = 'forgot-password' | 'reset-password';

const successSchema = z.object({ status: z.literal('success') });
const publicRequest = { auth: false } as const;

export const otpApi = {
  async forgotPassword(email: string) {
    successSchema.parse(await apiClient.post<unknown>('/forgot-password', { email }, publicRequest));
  },
  async resetPassword(input: { email: string; otp: string; new_password: string }) {
    successSchema.parse(await apiClient.post<unknown>('/reset-password', input, publicRequest));
  },
};

export function otpErrorMessage(error: unknown, action: Action): string {
  if (isApiError(error)) {
    if (error.status === 429) {
      const limited = action === 'reset-password' ? 'percobaan' : 'permintaan';
      return `Terlalu banyak ${limited} OTP. Coba lagi nanti.`;
    }
    if (error.status === 0) return 'Koneksi ke ROADIS gagal. Periksa jaringan dan coba lagi.';
    if (error.status === 400 && action === 'reset-password') {
      return 'Kode OTP salah, kedaluwarsa, atau sudah digunakan. Periksa kode atau minta kode baru.';
    }
  }

  return action === 'reset-password'
    ? 'Kata sandi gagal diatur ulang. Coba lagi nanti.'
    : 'Permintaan kode OTP gagal. Coba lagi nanti.';
}
