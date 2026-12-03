import React, { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import AOS from "aos";
import { TopNavbar } from "./TopNavbar";
import { Sidebar } from "./Sidebar";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import { LogoutConfirmModal } from "@/components/common/LogoutConfirmModal";
import { useAuth } from "@/features/auth/useAuth";

export function AppShell(): React.JSX.Element {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const { logout } = useAuth();
  const location = useLocation();
  const isMessagesPage = /^\/(?:pemdes|pu|superadmin)\/pesan\/?$/i.test(location.pathname);

  useEffect(() => {
    AOS.init({
      duration: 520,
      easing: "ease-out-cubic",
      once: true,
      offset: 16,
    });
  }, []);

  useEffect(() => {
    if (isMessagesPage) return;
    const raf = window.requestAnimationFrame(() => {
      const main = document.getElementById("main-content");
      if (main) {
        const containers = main.querySelectorAll<HTMLElement>(
          ":scope > div > div > *, :scope > div > section, :scope > div > div > div > *"
        );
        containers.forEach((el, idx) => {
          if (!el.hasAttribute("data-aos")) {
            el.setAttribute("data-aos", "fade-up");
            el.setAttribute("data-aos-delay", String(Math.min(idx * 55, 220)));
          }
        });
      }
      AOS.refreshHard();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isMessagesPage, location.pathname]);

  return (
    <div className="min-h-screen bg-canvas dark:bg-[#07111F] text-navy-deepest antialiased flex flex-col pt-28 pb-12">
      <LogoutConfirmModal
        open={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        onConfirm={logout}
      />

      <div className="fixed inset-x-0 top-0 z-40 pt-6">
        <TopNavbar
          onMenuToggle={() => setMobileMenuOpen((prev) => !prev)}
          onRequestLogout={() => setLogoutModalOpen(true)}
        />
      </div>

      <div className="px-6 md:px-10 py-8 gap-8 md:gap-10 w-[95%] mx-auto relative z-10 flex items-start flex-1">
        <Sidebar
          isOpen={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          onRequestLogout={() => setLogoutModalOpen(true)}
        />

        <main
          className="flex-1 min-w-0 flex flex-col gap-6"
          id="main-content"
          tabIndex={-1}
        >
          <ErrorBoundary>
            <div key={location.pathname} className={isMessagesPage ? "messages-page-enter" : "stagger-page"}>
              <Outlet />
            </div>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
