import { adminCreateFailedMessage } from "@/lib/admin-create-failed-messages";

export function kitFormErrorMessage(code: string | undefined): string | null {
  if (!code) return null;
  switch (code) {
    case "validation":
      return "Revisa el nombre del kit (mínimo 2 caracteres).";
    case "items":
      return "Agrega al menos un producto al kit antes de guardar.";
    case "migration":
      return "No se pudo guardar el kit. Escríbenos para revisarlo.";
    case "image":
      return "No se recibió la imagen. Elígela de nuevo y guarda el kit.";
    case "image_upload":
      return "No se pudo subir la foto. Prueba con otra o guarda el kit sin foto.";
    case "db":
      return adminCreateFailedMessage("kit");
    case "db_update":
      return "No se pudieron guardar los cambios. Inténtalo otra vez.";
    case "not_found":
      return "No se encontró el kit.";
    case "delete":
      return "No se pudo eliminar el kit (puede estar usado en ventas).";
    default:
      return "Ocurrió un error al guardar el kit.";
  }
}
