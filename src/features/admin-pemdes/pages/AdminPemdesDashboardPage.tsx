import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/useAuth';
import { useAdminDashboardStats, useAdminLaporan } from '../api/useAdminPemdesData';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { DashboardStats } from '@/components/dashboard/DashboardStats';
import { ReportTrendCard } from '@/components/dashboard/ReportTrendCard';
import { PriorityReportsCard } from '@/components/dashboard/PriorityReportsCard';
import { RecentReportsCard } from '@/components/dashboard/RecentReportsCard';

export function AdminPemdesDashboardPage(): React.JSX.Element {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedPeriod, setSelectedPeriod] = useState('Bulan Ini');

  // Query verified backend endpoints (GET /api/admin/dashboard & GET /api/admin/laporan)
  const { data: statsData, isLoading: isStatsLoading } = useAdminDashboardStats();
  const {
    data: laporanData,
    isLoading: isLaporanLoading,
    error: laporanError,
  } = useAdminLaporan({ limit: 10 });

  // Dedicated query for priority active reports across the whole dataset
  const { data: priorityData, isLoading: isPriorityLoading } = useAdminLaporan({
    status: 'aktif',
    sort_by: 'priority',
    limit: 5,
  });

  // Use authenticated village assignment if available (Lobener Lor in seeder, or dynamic)
  const villageName =
    user?.wilayahId === 2
      ? 'Lobener Lor'
      : user?.wilayahId
      ? `Wilayah #${user.wilayahId}`
      : 'Sukamaju';
  const userName = user?.nama || 'Admin Pemdes';

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Header Section */}
      <DashboardHeader
        userName={userName}
        villageName={villageName}
        selectedPeriod={selectedPeriod}
        onPeriodChange={setSelectedPeriod}
      />

      {/* 2. 4 Horizontal KPI Cards */}
      <DashboardStats stats={statsData} isLoading={isStatsLoading} />

      {/* 3. Middle Section: Tren Laporan (7 cols) + Perlu Tindakan (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <ReportTrendCard
            trendBulanan={statsData?.tren_bulanan}
            trendMingguan={statsData?.tren_mingguan}
            reports={laporanData?.reports}
            villageName={villageName}
          />
        </div>

        <div className="lg:col-span-5">
          <PriorityReportsCard
            reports={priorityData?.reports || laporanData?.reports}
            isLoading={isPriorityLoading}
            onViewAll={() => {
              navigate('/pemdes/laporan');
            }}
            onFollowUp={() => {
              navigate('/pemdes/laporan');
            }}
            onDetailClick={(id) => {
              navigate(`/pemdes/laporan/${id}`);
            }}
          />
        </div>
      </div>

      {/* 4. Bottom Section: Laporan Terbaru */}
      <RecentReportsCard
        reports={laporanData?.reports ? laporanData.reports.slice(0, 5) : []}
        isLoading={isLaporanLoading}
        error={laporanError instanceof Error ? laporanError.message : null}
        villageName={villageName}
        onViewAll={() => {
          navigate('/pemdes/laporan');
        }}
        onDetailClick={(id) => {
          navigate(`/pemdes/laporan/${id}`);
        }}
      />
    </div>
  );
}

export default AdminPemdesDashboardPage;
