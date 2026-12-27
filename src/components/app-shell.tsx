"use client";

import { useQuery } from "@apollo/client/react";
import {
  Car,
  IdCard,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Route,
  CalendarClock,
  Settings,
  ShieldAlert,
  Users,
  Wallet,
  History,
  ClipboardList,
  CreditCard,
  Star,
  Bell,
  LifeBuoy,
  ScrollText,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { ME, PENDING_COUNTS } from "@/lib/graphql";
import { cn } from "@/lib/utils";
import { Avatar } from "./ui/misc";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: "drivers" | "vehicles";
}

const NAV: { title: string | null; items: NavItem[] }[] = [
  {
    title: null,
    items: [
      { href: "/", label: "Việc cần xử lý", icon: ListTodo },
      { href: "/overview", label: "Tổng quan", icon: LayoutDashboard },
    ],
  },
  {
    title: "Xét duyệt",
    items: [
      { href: "/verifications/drivers", label: "Tài xế", icon: IdCard, badge: "drivers" },
      { href: "/verifications/vehicles", label: "Phương tiện", icon: Car, badge: "vehicles" },
    ],
  },
  {
    title: "Vận hành",
    items: [
      { href: "/users", label: "Người dùng", icon: Users },
      { href: "/trips", label: "Chuyến đi", icon: Route },
      { href: "/vehicles", label: "Quản lý phương tiện", icon: Car },
      { href: "/journey-history", label: "Lịch sử hành trình", icon: History },
      { href: "/trip-operations", label: "Lịch định kỳ & thay đổi", icon: CalendarClock },
      { href: "/operations/bookings", label: "Đặt chỗ", icon: ClipboardList },
      { href: "/violations", label: "Phản ánh & điểm tuân thủ", icon: ShieldAlert },
      { href: "/operations/reviews", label: "Đánh giá", icon: Star },
      { href: "/support-cases", label: "Yêu cầu hỗ trợ", icon: LifeBuoy },
    ],
  },
  {
    title: "Tài chính",
    items: [
      { href: "/operations/payments", label: "Thu tiền & đối soát", icon: CreditCard },
      { href: "/payouts", label: "Giao dịch ví & Đối soát", icon: Wallet },
      { href: "/driver-fees", label: "Ví phí & Báo cáo tài xế", icon: Wallet },
    ],
  },
  {
    title: "Hệ thống",
    items: [
      { href: "/operations/notifications", label: "Thông báo", icon: Bell },
      { href: "/operations/audit", label: "Nhật ký quản trị", icon: ScrollText },
      { href: "/settings", label: "Cấu hình hệ thống", icon: Settings },
    ],
  },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

async function logout() {
  await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
  // Tải lại toàn trang để xoá cache Apollo của phiên vừa đăng xuất.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/login");
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const menuClose = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLElement>(null);
  const [compact, setCompact] = useState(false);
  const ToggleIcon = compact ? PanelLeftOpen : PanelLeftClose;
  const { data: meData } = useQuery(ME);
  const { data: pending } = useQuery(PENDING_COUNTS);

  const counts = {
    drivers: pending?.adminVerificationCounts.drivers ?? 0,
    vehicles: pending?.adminVerificationCounts.vehicles ?? 0,
  };
  const admin = meData?.me;
  const currentSection = NAV.flatMap((group) => group.items).find((item) => isActive(pathname, item.href));

  function closeMenu() {
    setMenuOpen(false);
    menuTrigger.current?.focus();
  }

  return (
    <div
      className={cn("rs-app-shell min-h-dvh", compact && "rs-app-shell-compact")}
      onKeyDown={(event) => {
        if (!menuOpen || !window.matchMedia("(width < 64rem)").matches) return;
        if (event.key === "Escape") closeMenu();
        if (event.key !== "Tab" || !sidebar.current) return;

        const controls = [...sidebar.current.querySelectorAll<HTMLElement>("a[href], button:not(:disabled)")]
          .filter((control) => control.getClientRects().length > 0);
        const first = controls[0];
        const last = controls.at(-1);
        const active = document.activeElement;
        if (!sidebar.current.contains(active) || (event.shiftKey ? active === first : active === last)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        }
      }}
    >
      <a href="#admin-content" className="sr-only fixed top-3 left-3 z-50 rounded-lg bg-white px-4 py-3 text-brand-900 shadow-lg focus:not-sr-only">Đến nội dung chính</a>
      {menuOpen ? (
        <button
          type="button"
          aria-label="Đóng menu"
          className="fixed inset-0 z-30 bg-brand-900/40 lg:hidden"
          tabIndex={-1}
          onClick={closeMenu}
        />
      ) : null}

      <aside
        ref={sidebar}
        className={cn(
          "rs-app-sidebar fixed inset-y-0 left-0 z-40 flex w-60 max-w-[calc(100vw-2rem)] flex-col border-r border-line bg-white text-ink lg:visible lg:translate-x-0",
          menuOpen ? "visible translate-x-0" : "invisible -translate-x-full",
        )}
      >
        <div className="rs-sidebar-brand flex h-14 shrink-0 items-center justify-between border-b border-line px-4">
          <Link href="/" className="flex items-center gap-2.5" onClick={() => setMenuOpen(false)}>
            <Image
              src="/routeshare-logo.png"
              alt="RouteShare"
              width={32}
              height={32}
              unoptimized
              className="size-8 shrink-0 rounded-lg object-contain"
            />
            <span className="rs-sidebar-label leading-tight">
              <span className="block font-semibold">RouteShare</span>
            </span>
          </Link>
          <button
            ref={menuClose}
            type="button"
            aria-label="Đóng menu"
            className="rounded-lg p-1.5 text-muted hover:bg-gray-100 lg:hidden"
            onClick={closeMenu}
          >
            <X className="size-5" />
          </button>
        </div>

        <nav id="admin-navigation" className="rs-sidebar-scroll min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-2 py-2" aria-label="Điều hướng chính">
          {NAV.map((group, index) => (
            <div key={group.title ?? index} className="rs-sidebar-group mb-2" data-nav-group={group.title ?? "Tổng quan"}>
              {group.title ? (
                <p className="rs-sidebar-label px-3 pb-1 text-[10px] font-semibold tracking-wider text-subtle uppercase">
                  {group.title}
                </p>
              ) : null}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isActive(pathname, item.href);
                  const count = item.badge ? counts[item.badge] : 0;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        title={item.label}
                        aria-label={count > 0 ? `${item.label}, ${count} hồ sơ chờ duyệt` : item.label}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setMenuOpen(false)}
                        className={cn(
                          "rs-nav-link relative flex min-h-9 items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                          active
                            ? "bg-brand-50 text-brand-800"
                            : "text-muted hover:bg-gray-50 hover:text-ink",
                        )}
                      >
                        <item.icon className="size-[18px] shrink-0" aria-hidden />
                        <span className="rs-sidebar-label flex-1">{item.label}</span>
                        {count > 0 ? (
                          <span
                            className={cn("rs-sidebar-count rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums", active ? "bg-brand-700 text-white" : "bg-gray-100 text-muted")}
                            aria-hidden
                          >
                            {count}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-line p-2">
          <div className="rs-sidebar-account flex items-center gap-2 px-2 py-1" title={admin?.email ?? undefined}>
            <Avatar name={admin?.fullName ?? "Quản trị"} />
            <div className="rs-sidebar-label min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-medium">{admin?.fullName ?? "Quản trị viên"}</p>
              <p className="truncate text-xs text-muted">{admin?.email ?? ""}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            aria-label="Đăng xuất"
            title="Đăng xuất"
            className="rs-sidebar-logout mt-1 flex min-h-9 w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm font-medium text-muted transition-colors hover:bg-gray-100 hover:text-ink"
          >
            <LogOut className="size-[18px]" aria-hidden />
            <span className="rs-sidebar-label">Đăng xuất</span>
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex min-h-14 items-center gap-3 border-b border-line bg-white/95 px-4 backdrop-blur sm:px-6">
        <button
          ref={menuTrigger}
          type="button"
          aria-label="Mở menu"
          aria-expanded={menuOpen}
          aria-controls="admin-navigation"
          className="rounded-lg p-3 text-ink hover:bg-brand-50 lg:hidden"
          onClick={() => {
            setMenuOpen(true);
            requestAnimationFrame(() => menuClose.current?.focus());
          }}
        >
          <Menu className="size-5" />
        </button>
        <button
          type="button"
          aria-label={compact ? "Mở rộng menu" : "Thu gọn menu"}
          title={compact ? "Mở rộng menu" : "Thu gọn menu"}
          aria-expanded={!compact}
          aria-controls="admin-navigation"
          className="hidden size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-brand-50 hover:text-ink lg:grid"
          onClick={() => setCompact((value) => !value)}
        >
          <ToggleIcon className="size-5" aria-hidden />
        </button>
        <div className="min-w-0 flex-1 text-sm"><span className="hidden text-muted sm:inline">RouteShare <span className="mx-2 text-subtle">/</span></span><span className="font-medium">{currentSection?.label ?? "Chi tiết"}</span></div>
      </header>

      <main id="admin-content" tabIndex={-1} className="mx-auto w-full max-w-[96rem] px-4 py-5 outline-none sm:px-6">
        <div key={pathname} className="rs-page-enter">{children}</div>
      </main>
    </div>
  );
}
