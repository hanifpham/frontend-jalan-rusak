# ROADIS Web --- API Contract

> This document tracks verified/target contracts. It is not permission
> to invent endpoints.

## Status

`VERIFIED`, `AUDITED`, `TARGET`, `BACKEND GAP`, `UNKNOWN`.

## Audited existing endpoints

The backend audit identifies `POST /api/register`, `POST /api/login`,
`GET /api/warga/laporan/peta`, `PUT /api/admin/laporan/:id/status`, and
`GET /admin/laporan/:id/chat`. Re-check exact route registration before
frontend integration; treat these as AUDITED until directly verified.

## Auth

Login response conceptually contains id, nama, email, role, wilayah_id,
profile photo and token. Exact JSON must be verified. Public register
forces new users to `warga`, so it must not be used to create admins.

| Route publik terverifikasi | Field JSON | Status sukses | Klien |
| --- | --- | --- | --- |
| `GET /api/captcha` | Respons berisi `data.captcha_id` dan `data.question` | 200 | Mobile |
| `POST /api/register/send-otp` | `email`, `captcha_id`, `captcha_answer` | 200 | Mobile |
| `POST /api/register` | `name`, `email`, `password`, `otp`, `captcha_id`, `captcha_answer` | 201 | Mobile |
| `POST /api/forgot-password` | `email` | 200 | Web dan Mobile |
| `POST /api/reset-password` | `email`, `otp`, `new_password` | 200 | Web dan Mobile |

Setiap permintaan OTP registrasi dan setiap pengajuan registrasi menggunakan
CAPTCHA masing-masing. Respons pengiriman OTP bersifat generik. HTTP
`400` pada verifikasi mencakup OTP salah, kedaluwarsa, atau sudah dipakai.
HTTP `429` menandakan pembatasan permintaan atau percobaan. Registrasi
publik di Mobile membuat akun Warga. Portal Web memakai login administratif
dan pemulihan kata sandi. Form Tambah Pengguna Superadmin hanya menawarkan
Admin Pemdes, Admin PU, dan Superadmin.

## Verified Superadmin user ID

The user list, detail, create, and update responses expose a numeric
`id` for each managed user. Edit and delete send that ID to
`/api/superadmin/users/:id`. Web accepts the former uppercase `ID`
for older Backend builds and rejects missing or conflicting IDs before
sending a mutation. Delete remains a soft delete subject to the existing
role and account protections.

## Target report model

``` ts
type Report = {
  id: number; userId?: number; wilayahId?: number; title: string; description?: string;
  latitude: number; longitude: number; imageUrl?: string; roadName?: string;
  roadAuthority?: RoadAuthority; damageType?: string; severity?: Severity;
  severityScore?: number; priorityScore?: number; status: ReportStatus;
  assignedTo?: string; handlingNote?: string; createdAt: string; updatedAt?: string;
}
```

Target fields are not claims about the current backend.

## Detection target

``` ts
{ className, confidence, bbox, severity, severityScore, modelVersion }
```

Backend audit says no dedicated detection model exists yet → BACKEND
GAP.

## Mutation target

Status update conceptually accepts status, handling note and repair
evidence file. Exact multipart field names are UNKNOWN until verified.

## Verified severity integration · Phase 02B

- `GET /api/admin/laporan` and `GET /api/admin/laporan/:id` expose nullable
  `severity`, `severity_verification_status`, and the separated `ai_*` metadata.
  Only a valid category with status `verified` is shown as official. Old
  `severity_legacy` values are historical.
- `PUT /api/admin/laporan/:id/severity` accepts `{ decision: "confirm_ai", note }`
  or `{ decision: "correct_ai" | "manual_assessment", severity, note }`.
  The server uses its stored estimate for confirmations and requires a note for
  corrections and manual assessments. Authorized re-verification is supported.
- `GET /api/admin/laporan/:id/severity-history` follows report detail access and
  returns audit events in chronological order.
- The pending filter sends `severity=belum_dinilai` for list, map, and export
  requests. Dashboard severity counts use the scoped list totals for this token
  and the three official categories, relying on the Phase 02A storage invariant.
  The PU dashboard restricts these counts to `jenis_jalan=kabupaten`.
- The backend stores `ai_detections` as an array of raw objects. The UI uses
  the observed `class_name` and optional numeric `confidence`. A coordinate
  convention for new photo overlays is still unverified.

## Chat

- `GET /admin/laporan/:id/chat` dan `GET /warga/laporan/:id/chat` mengembalikan event kronologis dalam `messages` dan proyeksi kompatibilitas dalam `data`.
- Event Warga dapat memiliki `citizen_attachment` dengan `path`, `nama`, `mime_type`, dan `size_bytes`. Field `attachment` pada event Admin tetap memakai kontrak sebelumnya.
- Event Warga memuat `needs_reply`; proyeksi `data` memakai `menunggu_balasan_admin` per pesan. Event Admin memakai `chat_id` pesan Warga yang dijawab. Teks maupun gambar mengikuti aturan balasan yang sama.
- `GET /admin/chat` mengembalikan `jumlah_pesan_menunggu_balasan` per laporan dan `menunggu_balasan_admin` bernilai true ketika jumlah itu di atas nol. `PUT /admin/chat/:chat_id` menambahkan balasan pada pesan Warga yang dipilih.
- `POST /warga/laporan/:id/chat` menerima JSON `pesan` seperti sebelumnya atau multipart dengan `pesan` opsional dan satu file `lampiran`. Minimal isi teks atau gambar. JPEG, PNG, dan WebP hingga 5 MiB didukung.
- `GET /chat/attachments/:chat_id` mengirim byte gambar dengan autentikasi JWT dan pemeriksaan akses laporan yang sama dengan histori chat. Route relatif terhadap `/api`; klien mengambil gambar lewat API client lalu menampilkan blob lokal.

## Notification target

`{id, reportId?, title, message, isRead, createdAt?}`. Mark-read
endpoint is a backend gap.

## Environment

`.env.example`: `VITE_API_BASE_URL=http://localhost:8080/api`. Vite
client variables are public; never put JWT secrets, DB passwords or
Cloudinary secrets there.

## Freeze procedure

Inspect route → controller → request binding → response → auth →
permission → model → errors → update this file → implement API hook.
