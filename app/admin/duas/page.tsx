import AdminDuasClient from "../AdminDuasClient";

export const dynamic = "force-dynamic";

export default function AdminDuasPage() {
  return <AdminDuasClient adminUid={process.env.ADMIN_UID ?? ""} />;
}
