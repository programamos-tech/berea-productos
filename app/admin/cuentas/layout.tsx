import type { ReactNode } from "react";
import { AdminSessionAvatar } from "@/components/admin/AdminSessionAvatar";
import { OperatorBackofficeShell } from "@/components/admin/OperatorBackofficeShell";
import { todayYmdInReportStore } from "@/lib/admin-report-range";
import { fetchPlatformCounts } from "@/lib/platform-data";
import { requirePlatformOperator } from "@/lib/platform-operator-actions";

export default async function AdminCuentasLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { session: perm, service } = await requirePlatformOperator();
  const counts = await fetchPlatformCounts(service, todayYmdInReportStore());

  return (
    <OperatorBackofficeShell
      displayName={perm.displayName}
      email={perm.email}
      counts={counts}
      avatar={
        <AdminSessionAvatar displayName={perm.displayName} email={perm.email} />
      }
    >
      {children}
    </OperatorBackofficeShell>
  );
}
