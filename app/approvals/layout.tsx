import type { ReactNode } from "react";

export const metadata = {
  title: "Approvals",
  description: "Approve or reject drafts waiting on Leon",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function ApprovalsLayout({ children }: { children: ReactNode }) {
  return children;
}
