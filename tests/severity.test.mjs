import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: false,
  root: fileURLToPath(new URL('..', import.meta.url)),
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('../src', import.meta.url)),
      'react-router-dom': 'react-router',
    },
  },
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false, watch: null },
});
after(() => vite.close());

const {
  canVerifyReportSeverity,
  deriveOperationalPriority,
  matchesSeverityFilter,
  normalizeReportAI,
  normalizeReportSeverity,
  severityDecisionSchema,
  severityHistorySchema,
  severityUpdateResponseSchema,
} = await vite.ssrLoadModule('/src/features/admin-pemdes/api/reportSeverity.ts');

test('maps official severity solely for verified reports', () => {
  const pending = normalizeReportSeverity({
    severity: 'berat', severity_legacy: 'sedang', severity_verification_status: 'pending',
  });
  assert.deepEqual(pending, { severity: null, severityVerificationStatus: 'pending' });
  assert.equal(matchesSeverityFilter(pending, 'belum_dinilai'), true);
  assert.equal(matchesSeverityFilter(pending, 'berat'), false);
  const verified = normalizeReportSeverity({ severity: 'ringan', severity_verification_status: 'verified' });
  assert.equal(matchesSeverityFilter(verified, 'ringan'), true);
  assert.equal(matchesSeverityFilter(verified, 'belum_dinilai'), false);
  assert.equal(normalizeReportSeverity({ severity: 'berat' }).severity, null);
  assert.equal(normalizeReportSeverity({ severity: 'belum_dinilai', severity_verification_status: 'verified' }).severity, null);
});

test('reads YOLO, Groq, fallback, multiple detections and absent AI data', () => {
  const yolo = normalizeReportAI({
    ai_provider: 'yolo', ai_confidence: 0.97, ai_severity_estimate: 'ringan', ai_model: 'yolov11',
    ai_damage_type: 'pothole', ai_confidence_type: 'model_score',
    ai_requested_engine: 'groq', ai_fallback_used: true, ai_fallback_reason: 'timeout',
    ai_detections: [{ class_name: 'pothole', confidence: 0.97 }, { class_name: 'rutting' }, { confidence: 0.9 }],
  });
  assert.equal(yolo.provider, 'yolo');
  assert.equal(yolo.severityEstimate, 'ringan');
  assert.equal(yolo.confidence, 0.97);
  assert.equal(yolo.fallbackReason, 'timeout');
  assert.deepEqual(yolo.detections.map(({ className }) => className), ['pothole', 'rutting']);
  assert.equal(yolo.detections[1].confidence, undefined);

  const groq = normalizeReportAI({
    ai_provider: 'groq', ai_confidence: 0, ai_severity_estimate: null,
    ai_confidence_type: 'self_reported', ai_fallback_used: false,
  });
  assert.equal(groq.provider, 'groq');
  assert.equal(groq.confidence, 0);
  assert.equal(groq.severityEstimate, undefined);
  assert.equal(groq.fallbackUsed, false);
  assert.equal(normalizeReportAI({ ai_model: '', ai_confidence: null, ai_detections: null }), undefined);
});

test('mirrors Backend verification scopes for action visibility', () => {
  const village = { roadAuthority: 'desa', wilayahId: 2 };
  const district = { roadAuthority: 'kabupaten', wilayahId: 2 };
  const provincial = { roadAuthority: 'provinsi', wilayahId: 2 };
  assert.equal(canVerifyReportSeverity({ role: 'admin_pemdes', wilayahId: 2 }, village), true);
  assert.equal(canVerifyReportSeverity({ role: 'admin_pemdes', wilayahId: 3 }, village), false);
  assert.equal(canVerifyReportSeverity({ role: 'admin_pemdes' }, village), false);
  assert.equal(canVerifyReportSeverity({ role: 'admin_pemdes', wilayahId: 2 }, district), false);
  assert.equal(canVerifyReportSeverity({ role: 'admin_pu' }, village), false);
  assert.equal(canVerifyReportSeverity({ role: 'admin_pu' }, district), true);
  assert.equal(canVerifyReportSeverity({ role: 'admin_pu' }, provincial), false);
  assert.equal(canVerifyReportSeverity({ role: 'super_admin' }, provincial), true);
  assert.equal(canVerifyReportSeverity({ role: 'warga', wilayahId: 2 }, village), false);
});

test('generates decision payloads matching the verified Backend contract', () => {
  assert.deepEqual(severityDecisionSchema.parse({ decision: 'confirm_ai', note: '', severity: 'berat' }),
    { decision: 'confirm_ai', note: '' });
  assert.deepEqual(severityDecisionSchema.parse({ decision: 'correct_ai', severity: 'sedang', note: ' Foto lapangan ' }),
    { decision: 'correct_ai', severity: 'sedang', note: 'Foto lapangan' });
  assert.deepEqual(severityDecisionSchema.parse({ decision: 'manual_assessment', severity: 'berat', note: 'Inspeksi' }),
    { decision: 'manual_assessment', severity: 'berat', note: 'Inspeksi' });
  assert.equal(severityDecisionSchema.safeParse({ decision: 'correct_ai', severity: 'sedang', note: ' ' }).success, false);
  assert.equal(severityDecisionSchema.safeParse({ decision: 'manual_assessment', severity: 'belum_dinilai', note: 'x' }).success, false);
  assert.equal(severityDecisionSchema.safeParse({ severity: 'ringan' }).success, false);
});

test('validates history events and the mutation response', () => {
  const event = {
    id: 1, laporan_id: 2, previous_severity: null, new_severity: 'ringan',
    ai_severity_estimate: 'ringan', decision: 'confirm_ai', admin_id: 7,
    admin_name: 'Petugas', admin_role: 'admin_pu', note: '', verified_at: '2026-12-01T10:00:00.456+07:00',
  };
  assert.deepEqual(severityHistorySchema.parse({ status: 'success', data: [event], total: 1 }).data, [event]);
  assert.deepEqual(severityHistorySchema.parse({ status: 'success', data: [], total: 0 }).data, []);
  assert.equal(severityHistorySchema.safeParse({ status: 'success', data: [{ ...event, verified_at: 'invalid' }], total: 1 }).success, false);
  assert.equal(severityUpdateResponseSchema.safeParse({ status: 'success', data: {
    ID: 2, severity: 'ringan', severity_verification_status: 'verified', severity_verified_by: 7,
    severity_verified_at: '2026-12-01T03:00:00.456Z',
  } }).success, true);
});

test('derives indicative operational priority strictly from verified official severity and status', () => {
  const pendingWithLegacy = deriveOperationalPriority('berat', 'menunggu', 'pending');
  assert.equal(pendingWithLegacy.key, 'perlu_penilaian');
  assert.equal(pendingWithLegacy.label, 'Menunggu Verifikasi');
  assert.equal(pendingWithLegacy.isIndicative, false);

  const nullSeverity = deriveOperationalPriority(null, 'proses', null);
  assert.equal(nullSeverity.key, 'perlu_penilaian');
  assert.equal(nullSeverity.label, 'Menunggu Verifikasi');

  const high = deriveOperationalPriority('berat', 'menunggu', 'verified');
  assert.equal(high.key, 'tinggi');
  assert.equal(high.label, 'Tinggi');
  assert.equal(high.isIndicative, true);

  const medium = deriveOperationalPriority('sedang', 'proses', 'verified');
  assert.equal(medium.key, 'sedang');
  assert.equal(medium.label, 'Sedang');
  assert.equal(medium.isIndicative, true);

  const low = deriveOperationalPriority('ringan', 'menunggu', 'verified');
  assert.equal(low.key, 'rendah');
  assert.equal(low.label, 'Rendah');
  assert.equal(low.isIndicative, true);

  const closedDone = deriveOperationalPriority('berat', 'selesai', 'verified');
  assert.equal(closedDone.key, 'tidak_aktif');
  assert.equal(closedDone.label, 'Tidak Aktif');

  const closedRejected = deriveOperationalPriority('sedang', 'ditolak', 'verified');
  assert.equal(closedRejected.key, 'tidak_aktif');
  assert.equal(closedRejected.label, 'Tidak Aktif');
});

test('ReportDetailHeader renders concise non-redundant priority badges across all states', async () => {
  const { MemoryRouter } = await vite.ssrLoadModule('react-router');
  const { ReportDetailHeader } = await vite.ssrLoadModule('/src/components/reports/ReportDetailHeader.tsx');

  const pendingHtml = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(ReportDetailHeader, {
        reportId: 42,
        reportTitle: 'Jalan Berlubang Utama',
        createdAt: '2026-12-01T08:00:00Z',
        villageName: 'Lobener Lor',
        status: 'menunggu',
        severity: null,
        severityVerificationStatus: 'pending',
        roadAuthority: 'desa',
      }),
    ),
  );
  assert.match(pendingHtml, /#42/);
  assert.match(pendingHtml, /Menunggu Verifikasi/);
  assert.doesNotMatch(pendingHtml, /Prioritas:\s*—/);
  assert.doesNotMatch(pendingHtml, /Prioritas (Tinggi|Sedang|Rendah)/);

  const verifiedMedHtml = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(ReportDetailHeader, {
        reportId: 42,
        reportTitle: 'Jalan Berlubang Utama',
        villageName: 'Lobener Lor',
        status: 'proses',
        severity: 'sedang',
        severityVerificationStatus: 'verified',
        roadAuthority: 'desa',
      }),
    ),
  );
  assert.match(verifiedMedHtml, />Prioritas</);
  assert.match(verifiedMedHtml, />Sedang</);
  assert.doesNotMatch(verifiedMedHtml, /Prioritas Sedang/);

  const verifiedHighHtml = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(ReportDetailHeader, {
        reportId: 42,
        reportTitle: 'Jalan Berlubang Utama',
        villageName: 'Lobener Lor',
        status: 'menunggu',
        severity: 'berat',
        severityVerificationStatus: 'verified',
        roadAuthority: 'desa',
      }),
    ),
  );
  assert.match(verifiedHighHtml, />Tinggi</);
  assert.doesNotMatch(verifiedHighHtml, /Prioritas Tinggi/);

  const verifiedLowHtml = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(ReportDetailHeader, {
        reportId: 42,
        reportTitle: 'Jalan Berlubang Utama',
        villageName: 'Lobener Lor',
        status: 'menunggu',
        severity: 'ringan',
        severityVerificationStatus: 'verified',
        roadAuthority: 'desa',
      }),
    ),
  );
  assert.match(verifiedLowHtml, />Rendah</);
  assert.doesNotMatch(verifiedLowHtml, /Prioritas Rendah/);

  const closedHtml = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(ReportDetailHeader, {
        reportId: 42,
        reportTitle: 'Jalan Berlubang Utama',
        villageName: 'Lobener Lor',
        status: 'selesai',
        severity: 'sedang',
        severityVerificationStatus: 'verified',
        roadAuthority: 'desa',
      }),
    ),
  );
  assert.match(closedHtml, /Tidak Aktif/);
});

test('ReportDetectionCard renders YOLO, Groq, fallback, empty states without dashes', async () => {
  const { ReportDetectionCard } = await vite.ssrLoadModule('/src/components/reports/ReportDetectionCard.tsx');

  const yoloHtml = renderToStaticMarkup(
    React.createElement(ReportDetectionCard, {
      ai: {
        provider: 'yolo',
        model: 'yolov11n',
        damageType: 'Lubang Jalan',
        severityEstimate: 'berat',
        confidence: 0.924,
        confidenceType: 'model_score',
        fallbackUsed: false,
        detections: [{ className: 'pothole', confidence: 0.924 }],
      },
    }),
  );
  assert.match(yoloHtml, /YOLO/);
  assert.match(yoloHtml, /yolov11n/);
  assert.match(yoloHtml, /Tanpa fallback/);
  assert.match(yoloHtml, /Lihat Rincian Deteksi \(1\)/);
  assert.match(yoloHtml, /bukan keputusan resmi/);

  const groqHtml = renderToStaticMarkup(
    React.createElement(ReportDetectionCard, {
      ai: {
        provider: 'groq',
        model: 'llama-4-scout',
        damageType: 'Retak Buaya',
        severityEstimate: 'sedang',
        confidence: 0.85,
        confidenceType: 'self_reported',
        requestedEngine: 'yolo',
        fallbackUsed: true,
        fallbackReason: 'Confidence YOLO rendah',
        detections: [],
      },
    }),
  );
  assert.match(groqHtml, /Groq/);
  assert.match(groqHtml, /Fallback digunakan/);
  assert.match(groqHtml, /Confidence YOLO rendah/);
  assert.match(groqHtml, /Dilaporkan oleh model/);

  const partialHtml = renderToStaticMarkup(
    React.createElement(ReportDetectionCard, {
      ai: { detections: [] },
    }),
  );
  assert.match(partialHtml, /Belum tersedia/);
  assert.doesNotMatch(partialHtml, />—</);
});

test('ReportImageCard preserves Cloudinary URL with object-contain and renders empty state', async () => {
  const { ReportImageCard } = await vite.ssrLoadModule('/src/components/reports/ReportImageCard.tsx');

  const cloudinaryUrl = 'https://res.cloudinary.com/demo/image/upload/v1/roadis/sample.jpg';
  const imageHtml = renderToStaticMarkup(
    React.createElement(ReportImageCard, {
      imageUrl: cloudinaryUrl,
      title: 'Retak Melintang',
    }),
  );
  assert.ok(imageHtml.includes(cloudinaryUrl));
  assert.match(imageHtml, /object-contain/);
  assert.doesNotMatch(imageHtml, /object-cover/);
  assert.match(imageHtml, /Perbesar Foto/);

  const emptyHtml = renderToStaticMarkup(
    React.createElement(ReportImageCard, {
      title: 'Tanpa Foto',
    }),
  );
  assert.match(emptyHtml, /Foto Tidak Tersedia/);
});

test('ReportInformationCard renders grouped primary and administrative details cleanly', async () => {
  const { ReportInformationCard } = await vite.ssrLoadModule('/src/components/reports/ReportInformationCard.tsx');

  const infoHtml = renderToStaticMarkup(
    React.createElement(ReportInformationCard, {
      report: {
        id: 77,
        title: 'Aspal Ambles Depan Balai Desa',
        description: 'Kerusakan sekitar 2 meter mengganggu kendaraan.',
        latitude: -6.34,
        longitude: 108.33,
        status: 'menunggu',
        createdAt: '2026-12-01T08:00:00Z',
        roadAuthority: 'desa',
        damageType: 'Ambles',
        severity: null,
        severityVerificationStatus: 'pending',
        reporterName: 'Budi Santoso',
        villageName: 'Lobener Lor',
      },
    }),
  );
  assert.match(infoHtml, /Informasi Utama/);
  assert.match(infoHtml, /Informasi Administratif/);
  assert.match(infoHtml, /#77/);
  assert.match(infoHtml, /Budi Santoso/);
  assert.match(infoHtml, /Desa Lobener Lor/);
  assert.match(infoHtml, /Belum ditugaskan/);
});

test('PriorityBadge renders identical non-redundant labels in compact and detail variants', async () => {
  const { PriorityBadge } = await vite.ssrLoadModule('/src/components/ui/Badge.tsx');

  const cases = [
    { props: { severity: 'berat', status: 'menunggu', verificationStatus: 'verified' }, expected: 'Tinggi' },
    { props: { severity: 'sedang', status: 'proses', verificationStatus: 'verified' }, expected: 'Sedang' },
    { props: { severity: 'ringan', status: 'menunggu', verificationStatus: 'verified' }, expected: 'Rendah' },
    { props: { severity: null, status: 'menunggu', verificationStatus: 'pending' }, expected: 'Menunggu Verifikasi' },
    { props: { severity: 'berat', status: 'menunggu', verificationStatus: 'pending' }, expected: 'Menunggu Verifikasi' },
    { props: { severity: 'berat', status: 'selesai', verificationStatus: 'verified' }, expected: 'Tidak Aktif' },
    { props: { severity: 'ringan', status: 'ditolak', verificationStatus: 'verified' }, expected: 'Tidak Aktif' },
  ];

  for (const { props, expected } of cases) {
    for (const variant of ['compact', 'detail']) {
      const html = renderToStaticMarkup(React.createElement(PriorityBadge, { ...props, variant }));
      assert.ok(html.includes(`>${expected}<`), `expected ${expected} for variant=${variant}`);
      assert.doesNotMatch(html, /Prioritas (Tinggi|Sedang|Rendah)/);
      assert.doesNotMatch(html, /Prioritas:\s*—/);
    }
  }
});

test('ReportSeverityUpdateCard and ReportStatusUpdateCard render expected workflow controls', async () => {
  const { ReportSeverityUpdateCard } = await vite.ssrLoadModule('/src/components/reports/ReportSeverityUpdateCard.tsx');
  const { ReportStatusUpdateCard } = await vite.ssrLoadModule('/src/components/reports/ReportStatusUpdateCard.tsx');

  const wrap = (element) =>
    React.createElement(
      QueryClientProvider,
      { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
      element,
    );

  const pendingSeverityHtml = renderToStaticMarkup(
    wrap(
      React.createElement(ReportSeverityUpdateCard, {
        reportId: 12,
        officialSeverity: null,
        verificationStatus: 'pending',
        estimate: 'sedang',
        isAuthorized: true,
      }),
    ),
  );
  assert.match(pendingSeverityHtml, /Konfirmasi AI/);
  assert.match(pendingSeverityHtml, /Koreksi AI/);
  assert.match(pendingSeverityHtml, /Penilaian manual/);
  assert.match(pendingSeverityHtml, /Simpan Verifikasi/);

  const verifiedSeverityHtml = renderToStaticMarkup(
    wrap(
      React.createElement(ReportSeverityUpdateCard, {
        reportId: 12,
        officialSeverity: 'berat',
        verificationStatus: 'verified',
        verifiedBy: 3,
        verifiedAt: '2026-12-01T08:00:00Z',
        estimate: 'sedang',
        isAuthorized: true,
      }),
    ),
  );
  assert.match(verifiedSeverityHtml, /Terverifikasi/);
  assert.match(verifiedSeverityHtml, /Berat/);
  assert.match(verifiedSeverityHtml, /Verifikasi Ulang/);

  const statusFormHtml = renderToStaticMarkup(
    wrap(
      React.createElement(ReportStatusUpdateCard, {
        reportId: 12,
        initialStatus: 'proses',
        initialHandlingNote: 'Penambalan sementara',
        initialAssignedTo: 'Tim Sarpras Desa',
      }),
    ),
  );
  assert.match(statusFormHtml, /Menunggu/);
  assert.match(statusFormHtml, /Proses/);
  assert.match(statusFormHtml, /Selesai/);
  assert.match(statusFormHtml, /Ditolak/);
  assert.match(statusFormHtml, /Tim Sarpras Desa/);
  assert.match(statusFormHtml, /Simpan Perubahan Status/);

  const lockedStatusHtml = renderToStaticMarkup(
    wrap(
      React.createElement(ReportStatusUpdateCard, {
        reportId: 12,
        initialStatus: 'selesai',
        initialHandlingNote: 'Selesai diperbaiki',
      }),
    ),
  );
  assert.match(lockedStatusHtml, /Status Final/);
});
