import { Ban, Check, Lock, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { USER_STATUS, type Tone } from "@/lib/labels";
import type { UserStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const TONES: Record<Tone, string> = {
  pending: "bg-amber-50 text-amber-800 ring-amber-200",
  good: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  bad: "bg-red-50 text-red-700 ring-red-200",
  active: "bg-blue-50 text-blue-700 ring-blue-200",
  neutral: "bg-gray-100 text-gray-700 ring-gray-200",
};

const DOTS: Record<Tone, string> = {
  pending: "bg-amber-500",
  good: "bg-emerald-500",
  bad: "bg-red-500",
  active: "bg-blue-500",
  neutral: "bg-gray-400",
};

export function Badge({
  tone = "neutral",
  icon: Icon,
  children,
  className,
}: {
  tone?: Tone;
  /** Thay chấm màu khi chấm dễ bị hiểu nhầm. */
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        TONES[tone],
        className,
      )}
    >
      {Icon ? (
        <Icon className="size-3.5" aria-hidden />
      ) : (
        <span className={cn("size-1.5 rounded-full", DOTS[tone])} aria-hidden />
      )}
      {children}
    </span>
  );
}

const USER_STATUS_ICON: Record<UserStatus, LucideIcon> = {
  ACTIVE: Check,
  SUSPENDED: Lock,
  DEACTIVATED: Ban,
};

/** Tình trạng tài khoản. Dùng icon vì chấm xanh trông như dấu đang trực tuyến. */
export function UserStatusBadge({ status, short = false }: { status: UserStatus; short?: boolean }) {
  const { label, shortLabel, tone } = USER_STATUS[status];
  return <Badge tone={tone} icon={USER_STATUS_ICON[status]}>{short ? shortLabel : label}</Badge>;
}

export function StatusBadge({ meta }: { meta: { label: string; tone: Tone } }) {
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}
