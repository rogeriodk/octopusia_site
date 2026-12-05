"use client";

import type { ReactNode } from "react";
import { openChat, type ChatRequest } from "../lib/chat-events";

export default function ChatButton({ className, children, request }: { className?: string; children: ReactNode; request?: ChatRequest }) {
  return (
    <button type="button" className={className} onClick={() => openChat(request)}>
      {children}
    </button>
  );
}
