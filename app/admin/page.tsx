import AdminDashboardClient from "./AdminDashboardClient";

export const dynamic = "force-dynamic";

export default function AdminPage() {
  return <AdminDashboardClient adminUid={process.env.ADMIN_UID ?? ""} />;
}
