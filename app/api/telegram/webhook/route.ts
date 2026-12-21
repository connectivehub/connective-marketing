import { handleTelegramUpdate } from "../../../../lib/approvals/telegram-webhook";
import { getStore } from "../../../../lib/store";
import { getAdapters } from "../../../../src/adapters/registry";

// Telegram's webhook for the Nova bot. It answers 401 unless APPROVAL_PROVIDER=telegram and
// the request carries TELEGRAM_WEBHOOK_SECRET.
export async function POST(request: Request): Promise<Response> {
  const { approval, stt } = getAdapters();
  return handleTelegramUpdate(request, {
    approval,
    stt,
    store: getStore(),
    leonChatId: process.env.TELEGRAM_LEON_CHAT_ID,
  });
}
