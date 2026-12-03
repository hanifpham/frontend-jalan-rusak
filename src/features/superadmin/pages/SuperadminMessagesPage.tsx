import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import { useDesktopMessages } from '@/components/messages/useDesktopMessages';
import {
  useAdminChatInbox,
  useReportChat,
  useAdminReportDetail,
} from '@/features/admin-pemdes/api/useAdminPemdesData';
import {
  MessagesHeader,
  ConversationList,
  ChatHeader,
  ReportContextBar,
  ChatReplyPanel,
} from '@/components/messages';

export function SuperadminMessagesPage(): React.JSX.Element {
  const isDesktop = useDesktopMessages();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialReportParam = searchParams.get('reportId');

  // 1. Fetch Conversations Inbox from GET /api/admin/chat
  // Backend returns all active chats across all road types for super_admin
  const {
    data: inbox = [],
    isLoading: isInboxLoading,
    error: inboxError,
    refetch: refetchInbox,
  } = useAdminChatInbox();

  // Selected report state
  const [selectedReportId, setSelectedReportId] = useState<number | null>(() => {
    if (initialReportParam) {
      const parsed = parseInt(initialReportParam, 10);
      return !isNaN(parsed) && parsed > 0 ? parsed : null;
    }
    return null;
  });

  const handleSelectConversation = (reportId: number) => {
    setSelectedReportId(reportId);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('reportId', String(reportId));
        return next;
      },
      { replace: true }
    );
  };

  const handleBackToList = () => {
    setSelectedReportId(null);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('reportId');
        return next;
      },
      { replace: true }
    );
  };

  // Auto-select first conversation when inbox loads, if nothing selected
  useEffect(() => {
    if (isDesktop && inbox.length > 0 && selectedReportId === null) {
      const firstId = inbox[0]?.laporan_id;
      if (firstId) setSelectedReportId(firstId);
    } else if (inbox.length > 0 && selectedReportId !== null) {
      const exists = inbox.some((item) => item.laporan_id === selectedReportId);
      if (!exists && !initialReportParam) {
        const firstId = inbox[0]?.laporan_id;
        if (firstId) setSelectedReportId(firstId);
      }
    }
  }, [isDesktop, inbox, selectedReportId, initialReportParam]);

  const activeInboxItem = inbox.find(
    (item) => item.laporan_id === selectedReportId
  );

  // 2. Fetch Chat Thread from GET /api/admin/laporan/:id/chat
  const {
    data: messages = [],
    isLoading: isChatLoading,
    error: chatError,
    refetch: refetchChat,
  } = useReportChat(selectedReportId ?? undefined);

  // 3. Fetch Report Context
  const { data: reportDetailData } = useAdminReportDetail(
    selectedReportId ?? undefined
  );

  const handleRefreshConversation = async () => {
    await Promise.all([refetchChat(), refetchInbox()]);
  };

  return (
    <div className="flex flex-col gap-4 max-w-full min-h-0 -mb-12">
      {/* 1. Page Header & Scope Chips */}
      <MessagesHeader
        title="Pusat Pesan & Komunikasi Seluruh Wilayah"
        subtitle="Komunikasi privat dengan warga pelapor dari seluruh wilayah penugasan dan kewenangan."
        locationLabel="Seluruh Wilayah (Pusat)"
        scopeLabel="Semua Kewenangan • Privat"
      />

      {/* 2. Workspace 2-Kolom */}
      <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] gap-6 items-stretch h-[calc(100vh-246px)] min-h-110 min-w-0">
        {/* Kolom Kiri: Daftar Percakapan */}
        <div
          className={`w-full h-full min-h-0 ${
            selectedReportId !== null ? 'hidden lg:block' : 'block'
          }`}
        >
          <ConversationList
            conversations={inbox}
            selectedReportId={selectedReportId}
            onSelectConversation={handleSelectConversation}
            isLoading={isInboxLoading}
            error={inboxError instanceof Error ? inboxError.message : null}
            onRetry={refetchInbox}
          />
        </div>

        {/* Kolom Kanan: Area Chat */}
        <div
          className={`w-full h-full min-h-0 ${
            selectedReportId === null ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="w-full h-full rounded-[24px] bg-white dark:bg-[#0D1A2D] border border-slate-200/80 dark:border-[rgba(193,232,255,0.12)] shadow-sm p-3 sm:p-5 flex flex-col min-h-0 overflow-hidden">
            {selectedReportId &&
            (activeInboxItem || reportDetailData?.report) ? (
              <>
                <ChatHeader
                  citizenName={
                    activeInboxItem?.nama_warga ||
                    reportDetailData?.report?.reporterName
                  }
                  reportId={selectedReportId}
                  villageName={
                    activeInboxItem?.nama_wilayah || 'Seluruh Wilayah'
                  }
                  profilePhoto={activeInboxItem?.profile_photo}
                  reportDetail={reportDetailData?.report}
                  fallbackTitle={activeInboxItem?.judul_laporan}
                  fallbackStatus={activeInboxItem?.status_laporan}
                  fallbackJenisJalan={
                    activeInboxItem?.jenis_jalan || 'desa'
                  }
                  detailPath={`/superadmin/laporan/${selectedReportId}`}
                  onBackToList={handleBackToList}
                  onRefreshConversation={handleRefreshConversation}
                />

                <ReportContextBar
                  report={reportDetailData?.report}
                  fallbackTitle={activeInboxItem?.judul_laporan}
                  fallbackVillage={
                    activeInboxItem?.nama_wilayah || 'Seluruh Wilayah'
                  }
                  fallbackStatus={activeInboxItem?.status_laporan}
                  fallbackAuthority={
                    activeInboxItem?.jenis_jalan || 'desa'
                  }
                />

                <ChatReplyPanel
                  key={selectedReportId}
                  messages={messages}
                  isLoading={isChatLoading}
                  error={chatError instanceof Error ? chatError.message : null}
                  onRetry={refetchChat}
                  citizenName={
                    activeInboxItem?.nama_warga ||
                    reportDetailData?.report?.reporterName
                  }
                  reportId={selectedReportId}
                  quickReplies={[
                    'Laporan telah ditinjau Superadmin',
                    'Aduan sedang dikoordinasikan dengan instansi terkait',
                    'Terima kasih atas laporan Anda',
                  ]}
                />
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center gap-3 p-8 text-muted">
                <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-white/5 flex items-center justify-center text-slate-400 dark:text-[#8FA4BA]">
                  <MessageSquare className="w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-navy-deepest dark:text-white">
                  Pusat Komunikasi Warga
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#AFC0D4] max-w-sm leading-relaxed">
                  Pilih salah satu percakapan dari daftar di sebelah kiri untuk
                  memantau dan membalas komunikasi warga pelapor.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default SuperadminMessagesPage;
