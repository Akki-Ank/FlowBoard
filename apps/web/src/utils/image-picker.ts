/** Shared browser file-picker helper for image uploads (canvas + profile). */
export function pickImageFile(onPick: (file: File) => void | Promise<void>): void {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.onchange = () => {
    const file = input.files?.[0];
    if (file) void onPick(file);
  };
  input.click();
}
