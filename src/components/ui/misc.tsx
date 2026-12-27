import { CircleAlert, FlaskConical, Inbox } from "lucide-react";
import type { HTMLAttributes, ReactNode } from "react";
import { cn, errorMessage, initials } from "@/lib/utils";
import { Button } from "./button";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rs-card min-w-0 rounded-2xl border border-line bg-white", className)}
      {...props}
    />
  );
}

export function CardHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {description ? <p className="mt-0.5 text-sm text-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  mocked,
  action,
}: {
  title: string;
  description?: string;
  mocked?: boolean;
  action?: ReactNode;
}) {
  return (
    <div className="rs-page-heading mb-5 flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          {mocked ? <MockBadge /> : null}
        </div>
        {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** Đánh dấu trang đang hiển thị dữ liệu mẫu thay vì dữ liệu thật từ backend. */
export function MockBadge() {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-brand-900"
      title="Backend chưa có API cho trang này. Dữ liệu đang hiển thị là dữ liệu mẫu."
    >
      <FlaskConical className="size-3.5" aria-hidden />
      Dữ liệu mẫu
    </span>
  );
}

export function Avatar({
  name,
  src,
  size = "md",
}: {
  name: string;
  src?: string | null;
  size?: "md" | "lg";
}) {
  const base = cn(
    "shrink-0 rounded-full",
    size === "lg" ? "size-14 text-base" : "size-9 text-xs",
  );
  if (src) {
    // Ảnh đến từ Azure Blob (SAS URL) nên không đi qua bộ tối ưu ảnh của Next.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className={cn(base, "object-cover")} />;
  }
  return (
    <span
      aria-hidden
      className={cn(
        base,
        "inline-flex items-center justify-center bg-brand-100 font-semibold text-brand-800",
      )}
    >
      {initials(name)}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-brand-100/70", className)} />;
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-3 p-5" aria-busy="true" aria-label="Đang tải dữ liệu">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-9 w-full" />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="mb-3 inline-flex size-11 items-center justify-center rounded-full bg-brand-50 text-brand-700">
        <Inbox className="size-5" aria-hidden />
      </span>
      <p className="font-medium">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-sm text-muted">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center" role="alert">
      <span className="mb-3 inline-flex size-11 items-center justify-center rounded-full bg-red-50 text-red-600">
        <CircleAlert className="size-5" aria-hidden />
      </span>
      <p className="font-medium">Không tải được dữ liệu</p>
      <p className="mt-1 max-w-sm text-sm text-muted">{errorMessage(error)}</p>
      {onRetry ? (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          Thử lại
        </Button>
      ) : null}
    </div>
  );
}

/** Một dòng "nhãn: giá trị" trong các khối thông tin chi tiết. */
export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2 text-sm">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="text-right font-medium break-words">{children}</dd>
    </div>
  );
}
