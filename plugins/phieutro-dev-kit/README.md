# Phiếu Trọ Dev Kit Plugin (`phieutro-dev-kit`)

Gói cài đặt chuẩn hoá ngày đầu tiên (Day-1) cho dự án `phieutro-clone` (tương thích cả **Antigravity** lẫn **Claude Code**):

1. **MCP TypeScript LSP (`phieutro-ts-lsp`)**: Tìm kiếm theo symbol AST (`ts_lsp_find_symbol`, `ts_lsp_definition`, `ts_lsp_references`, `ts_lsp_file_symbols`) thay vì grep chuỗi dễ nhiễu, kèm `.lsp.json` cho `typescript-language-server`.
2. **Path-Scoped Skills**:
   - `billing-and-vietqr` (`src/utils/**`, `src/constants/banks.ts`)
   - `state-and-sync` (`src/context/**`, `src/types/**`)
   - `expo-screens-and-modals` (`src/app/**`, `src/components/pt/**`)
   - `subsystem-scout` (quy trình subagent chỉ-đọc khảo sát trước khi sửa)
3. **Subagent Chỉ-Đọc (`agents/subsystem-mapper.md`)**: Vẽ bản đồ subsystem mà không sửa file và không tạo file index.
4. **Hooks (`hooks.json`)**:
   - `PreToolUse` (`deny-generated-guard.mjs`): Chặn đọc/sửa file build & tự sinh (`node_modules/`, `.expo/`, `dist/`, `ios/`, `android/`, `package-lock.json`, `expo-env.d.ts`).
   - `Stop` (`stop-md-reminder.mjs`): Nhắc cập nhật `AGENTS.md` ở cuối phiên làm việc khi có thay đổi trong `src/`.
