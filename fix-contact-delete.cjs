const fs = require("fs");
const cp = require("child_process");

const file = "app/admin/(dashboard)/lien-he/page.tsx";
const original = fs.readFileSync(file, "utf8");

const startMarker = "  const deleteMessage = async (message: ContactMessage) => {";
const endMarker = "  const filteredMessages = useMemo(";

const start = original.indexOf(startMarker);
const end = original.indexOf(endMarker, start);

if (start < 0 || end < 0) {
  console.error("Khong tim thay ham deleteMessage. Chua sua file.");
  process.exit(1);
}

const replacement = `
  const deleteMessage = async (message: ContactMessage) => {
    const confirmed = window.confirm(
      \`Bạn có chắc muốn xóa tin nhắn của "\${message.name}" không?\\n\\nThao tác này không thể hoàn tác.\`
    );

    if (!confirmed) return;

    setDeletingId(message.id);
    setError("");

    try {
      const { data: deletedRows, error: deleteError } = await supabase
        .from("contact_messages")
        .delete()
        .eq("id", message.id)
        .select("id");

      if (deleteError) {
        throw new Error(deleteError.message);
      }

      if (!deletedRows?.some((row) => row.id === message.id)) {
        throw new Error(
          "Supabase không xác nhận xóa bản ghi. Kiểm tra quyền DELETE."
        );
      }

      // Chỉ cập nhật giao diện khi Supabase xác nhận đã xóa.
      setMessages((current) =>
        current.filter((item) => item.id !== message.id)
      );

      setSelectedMessage((current) =>
        current?.id === message.id ? null : current
      );

    } catch (err) {
      const messageText =
        err instanceof Error ? err.message : "Lỗi không xác định";

      console.error("Delete contact message error:", err);
      setError("Không thể xóa tin nhắn: " + messageText);

    } finally {
      setDeletingId(null);
    }
  };

`;

const updated =
  original.slice(0, start) +
  replacement +
  original.slice(end);

const backup = file + ".bak-delete-fix";
fs.writeFileSync(backup, original, "utf8");
fs.writeFileSync(file, updated, "utf8");

console.log("Da cap nhat ham xoa. Dang kiem tra build...");

const result = cp.spawnSync(
  "cmd.exe",
  ["/d", "/s", "/c", "npm.cmd run build"],
  { stdio: "inherit" }
);

if (result.status !== 0) {
  fs.writeFileSync(file, original, "utf8");
  console.error("BUILD LOI - DA KHOI PHUC FILE GOC");
  process.exit(1);
}

console.log("CONTACT DELETE FIX OK");
console.log("Chua push GitHub.");
