import Swal, { type SweetAlertIcon, type SweetAlertOptions, type SweetAlertResult } from "sweetalert2";

type PlainAlertOptions = Pick<SweetAlertOptions,
  "titleText" | "text" | "icon" | "showCancelButton" | "cancelButtonColor" |
  "confirmButtonText" | "confirmButtonColor" | "didClose">;

export function showAlert(options: PlainAlertOptions): Promise<SweetAlertResult>;
export function showAlert(title: string, text: string, icon: SweetAlertIcon): Promise<SweetAlertResult>;
export function showAlert(options: PlainAlertOptions | string, body?: string, severity?: SweetAlertIcon) {
  const { titleText, text, icon, showCancelButton, cancelButtonColor, confirmButtonText, confirmButtonColor, didClose } =
    typeof options === "string" ? { titleText: options, text: body, icon: severity } : options;

  // Only forward text fields and the confirmation settings used by GoalKit.
  const alert = { titleText, text, icon, showCancelButton, cancelButtonColor, confirmButtonText, confirmButtonColor, didClose };
  return Swal.fire(Object.fromEntries(Object.entries(alert).filter(([, value]) => value !== undefined)));
}
