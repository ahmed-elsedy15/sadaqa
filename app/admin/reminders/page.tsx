import AdminReminderClient from "../AdminReminderClient";
export const dynamic = "force-dynamic";
export default function RemindersAdminPage() { return <AdminReminderClient adminUid={process.env.ADMIN_UID ?? ""} />; }
