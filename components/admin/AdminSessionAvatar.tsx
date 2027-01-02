import { AdminUserAvatar } from "@/components/admin/AdminUserAvatar";

/** Avatar de la sesión en la barra; usa la misma semilla que Equipo (el correo). */
export function AdminSessionAvatar({
  displayName,
  email,
}: {
  displayName: string;
  email: string;
}) {
  return (
    <AdminUserAvatar
      displayName={displayName}
      seed={(email || displayName).toLowerCase()}
      size={48}
      bare
      className="max-lg:!size-11"
    />
  );
}
