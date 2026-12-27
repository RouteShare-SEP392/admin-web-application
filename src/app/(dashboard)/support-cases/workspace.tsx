"use client";

import { gql } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import { useState } from "react";
import { ME } from "@/lib/graphql";
import { ConversationReports } from "./conversation-reports";
import { CaseDetail } from "./case-detail";
import { CATALOG, CatalogEditor, type Catalog } from "./catalog";
import { SUPPORT_CASE_STATUS as states, type Admin, type SupportCaseRow as Row } from "@/lib/support-case";

const QUEUE = gql`
  query AdminSupportCases(
    $after: ID
    $status: String
    $priority: Int
    $issue: String
    $assignee: ID
  ) {
    adminSupportCases(
      after: $after
      status: $status
      priority: $priority
      issue: $issue
      assignee: $assignee
    ) {
      id
      issueLabel
      status
      priority
      createdAt
      assignedAdminId
      bookingId
      tripId
      subject {
        departure
        pickup
        dropoff
        role
      }
    }
  }
`;
const ADMINS = gql`
  query SupportAssignableAdmins {
    supportAssignableAdmins {
      id
      name
    }
  }
`;
const date = (s: string) =>
  new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(s));
const field = "min-w-0 max-w-full rounded-lg border border-line bg-white px-3 py-2";

export function SupportWorkspace({ initialCaseId, initialReportId }: { initialCaseId?: string; initialReportId?: string }) {
  const { data: session } = useQuery(ME);
  const { data: catalog } = useQuery<{ adminSupportCatalog: Catalog }>(CATALOG);
  const { data: adminData } = useQuery<{ supportAssignableAdmins: Admin[] }>(
    ADMINS,
  );
  const [view, setView] = useState<"queue" | "catalog" | "conversations">(initialReportId ? "conversations" : "queue");
  const [selected, setSelected] = useState(initialCaseId);
  const [status, setStatus] = useState("");
  const [safety, setSafety] = useState(false);
  const [mine, setMine] = useState(false);
  const [assigned, setAssigned] = useState("");
  const [issue, setIssue] = useState("");
  const [after, setAfter] = useState<string>();
  const [trail, setTrail] = useState<(string | undefined)[]>([]);
  const { data, loading, error, refetch } = useQuery<{
    adminSupportCases: Row[];
  }>(QUEUE, {
    variables: {
      after,
      status: status || null,
      priority: safety ? 1 : null,
      issue: issue || null,
      assignee: mine ? session?.me.id : assigned || null,
    },
    fetchPolicy: "network-only",
    skip: view !== "queue" || (mine && !session?.me.id),
  });
  const rows = loading || error ? [] : data?.adminSupportCases ?? [];
  const admins = adminData?.supportAssignableAdmins ?? [];
  const reset = () => {
    setSelected(undefined);
    setAfter(undefined);
    setTrail([]);
  };
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Yêu cầu hỗ trợ</h1>
      <nav aria-label="Quản lý hỗ trợ" className="flex flex-wrap gap-2">
        <button
          className={field}
          aria-pressed={view === "queue"}
          onClick={() => setView("queue")}
        >
          Hàng đợi
        </button>
        <button
          className={field}
          aria-pressed={view === "catalog"}
          onClick={() => setView("catalog")}
        >
          Danh mục
        </button>
        <button className={field} aria-pressed={view === "conversations"}
          onClick={() => setView("conversations")}>Báo cáo hội thoại</button>
      </nav>
      {view === "catalog" ? (
        <CatalogEditor />
      ) : view === "conversations" ? (
        <ConversationReports userId={session?.me.id} initialId={initialReportId} />
      ) : selected ? (
        <>
          <button className={field} onClick={() => setSelected(undefined)}>← Danh sách yêu cầu</button>
          <CaseDetail
            key={selected}
            id={selected}
            userId={session?.me.id}
            refresh={() => void refetch()}
            open={setSelected}
            catalog={catalog?.adminSupportCatalog}
            admins={admins}
            adminsLoaded={Boolean(adminData)}
          />
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Trạng thái"
              className={field}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                reset();
              }}
            >
              <option value="">Hồ sơ đang mở</option>
              {Object.entries(states).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            <select
              aria-label="Loại vấn đề"
              className={field}
              value={issue}
              onChange={(e) => {
                setIssue(e.target.value);
                reset();
              }}
            >
              <option value="">Tất cả vấn đề</option>
              {catalog?.adminSupportCatalog.issues.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
            <label>
              <input
                type="checkbox"
                checked={safety}
                onChange={(e) => {
                  setSafety(e.target.checked);
                  reset();
                }}
              />{" "}
              Chỉ hồ sơ ưu tiên
            </label>
            <select
              aria-label="Người phụ trách"
              className={field}
              value={mine ? "mine" : assigned}
              onChange={(e) => {
                setMine(e.target.value === "mine");
                setAssigned(e.target.value === "mine" ? "" : e.target.value);
                reset();
              }}
            >
              <option value="">Tất cả người phụ trách</option>
              {session?.me.id ? (
                <option value="mine">Tôi phụ trách</option>
              ) : null}
              {admins
                .filter((admin) => admin.id !== session?.me.id)
                .map((admin) => (
                  <option key={admin.id} value={admin.id}>
                    {admin.name}
                  </option>
                ))}
            </select>
            <button className={field} onClick={() => void refetch()}>
              Tải lại
            </button>
          </div>
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-4 ">
            <div className="overflow-x-auto rounded-2xl border border-line bg-white">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr>
                    <th className="p-3">Vấn đề</th>
                    <th className="p-3">Trạng thái</th>
                    <th className="p-3">Tiếp nhận</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-t border-line">
                      <td className="p-3">
                        <button
                          className="text-left font-semibold text-brand-700"
                          aria-pressed={selected === row.id}
                          onClick={() => setSelected(row.id)}
                        >
                          {row.issueLabel}
                        </button>
                        {row.priority ? <p>Ưu tiên</p> : null}
                        <p>
                          {row.subject.role === "DRIVER"
                            ? "Tài xế"
                            : "Hành khách"}{" "}
                          · {date(row.subject.departure)}
                        </p>
                      </td>
                      <td className="p-3">
                        {states[row.status]}
                        <p>
                          {row.assignedAdminId
                            ? row.assignedAdminId === session?.me.id
                              ? "Tôi phụ trách"
                              : (admins.find(
                                  (admin) => admin.id === row.assignedAdminId,
                                )?.name ?? "Đã có người phụ trách")
                            : "Chưa phân công"}
                        </p>
                      </td>
                      <td className="p-3">{date(row.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {loading ? (
                <p role="status" className="p-3">
                  Đang tải…
                </p>
              ) : null}
              {error ? (
                <p role="alert" className="p-3">
                  Không tải được hàng đợi.
                </p>
              ) : null}
              {!loading && !error && !rows.length ? (
                <p className="p-3">Không có hồ sơ phù hợp.</p>
              ) : null}
              <div className="flex gap-3 p-3">
                {trail.length ? (
                  <button
                    onClick={() => {
                      setSelected(undefined);
                      setAfter(trail.at(-1));
                      setTrail(trail.slice(0, -1));
                    }}
                  >
                    Trang trước
                  </button>
                ) : null}
                {rows.length === 25 ? (
                  <button
                    onClick={() => {
                      setSelected(undefined);
                      setTrail([...trail, after]);
                      setAfter(rows.at(-1)?.id);
                    }}
                  >
                    Trang sau
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
