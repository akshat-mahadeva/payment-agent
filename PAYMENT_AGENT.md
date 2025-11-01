# Payment Agent — Workflow & Quick Reference

This document explains how the payment agent in this project works and contains concise code snippets to remind you how to make it run end-to-end.

## Overview

The payment agent uses an LLM-driven agent loop (a ToolLoopAgent) that can call a payment tool. The tool requires approval for execution (configured via `needsApproval: true`), and the frontend UI provides an approval flow where the user can Accept or Reject the payment.

Key files:

- `app/api/payment/route.ts` — sets up the ToolLoopAgent and exposes an API route for agent streaming responses.
- `tools/payment/index.ts` — defines the `paymentTool` (zod input/output schemas, `execute` handler, and `needsApproval`).
- `components/payment/index.tsx` — React client component: chat UI, rendering of `tool-payment` parts, approval buttons, and sending approval responses back to the agent.

## How it works (step-by-step)

1. User sends a chat message (for example: "Send $50 to Alice").
2. The agent (ToolLoopAgent) processes the message. Based on the instructions it may decide to call the `payment` tool with structured input (e.g., `{ amount: 50, recipient: "Alice" }`).
3. Because `paymentTool` is configured with `needsApproval: true`, the agent will produce a tool-part in the assistant output that is flagged for approval. The UI receives this as a `tool-payment` part with an `approval` object and renders a confirmation UI.
4. The user either Approves or Rejects the action through the UI. The frontend calls `addToolApprovalResponse({ id, approved: true|false })` which sends the approval back to the agent runtime.
5. If approved, the agent runs the tool's `execute` function. The tool returns a structured output (success/message). The UI then displays the tool output back to the user.
6. The agent continues the conversation (subject to `stopWhen` — the example uses `stepCountIs(10)` to cap steps).

## Important behavior details / contract

- Input shape: the tool expects an object like `{ amount: number, recipient: string, confirm?: boolean }` (the `confirm` can be supplied by the UI approval flow, but the tool's input schema enforces `amount` and `recipient`.)
- Output: `{ success: boolean, message: string }`.
- Error modes: invalid inputs (amount <= 0, missing recipient) -> returns success: false and an error message.
- Approval: `needsApproval: true` prevents the tool from executing until the user explicitly approves.

## Minimal reference snippets

### API route — `app/api/payment/route.ts`

This wires a `ToolLoopAgent` and exposes a streaming response for the UI.

```ts
import { paymentTool } from "@/tools/payment";
import { openai } from "@ai-sdk/openai";
import {
  UIMessage,
  createAgentUIStreamResponse,
  ToolLoopAgent,
  stepCountIs,
} from "ai";

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const paymentAgent = new ToolLoopAgent({
    model: openai("gpt-4o"),
    instructions:
      "You are a helpful payment assistant that processes payments.",
    tools: {
      payment: paymentTool,
    },
    stopWhen: stepCountIs(10),
  });

  return createAgentUIStreamResponse({
    agent: paymentAgent,
    messages,
  });
}
```

### Payment tool — `tools/payment/index.ts`

Defines the tool, input/output schemas, and execute logic.

```ts
import { tool } from "ai";
import z from "zod";

export const processPayment = async (
  amount: number,
  recipient: string
): Promise<boolean> => {
  // Simulate payment processing logic
  if (amount <= 0 || !recipient) {
    return false;
  }
  // Real integration would go here (call payment provider, DB update, etc.)
  return true;
};

export const paymentTool = tool({
  description: "Process a payment",
  inputSchema: z.object({
    amount: z.number(),
    recipient: z.string(),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string(),
  }),
  // Only require approval for large transactions
  needsApproval: true,
  execute: async ({ amount, recipient }) => {
    const success = await processPayment(amount, recipient);
    return {
      success,
      message: success
        ? `Payment of $${amount} to ${recipient} has been processed successfully.`
        : "Failed to process payment.",
    };
  },
});
```

### Frontend UI snippet — `components/payment/index.tsx`

Shows how the UI handles `tool-payment` parts and approval responses.

```tsx
// key pieces
const { messages, sendMessage, status, addToolApprovalResponse } = useChat({
  sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  transport: new DefaultChatTransport({ api: "/api/payment" }),
});

// rendering tool part
if (part.type === "tool-payment") {
  const paymentPart = part as PaymentToolUIPart;
  // show input
  // show approval UI when paymentPart.approval is present
  // on Approve:
  addToolApprovalResponse({ id: paymentPart.approval!.id, approved: true });
}
```

## Example flow (short)

1. User: "Please pay $75 to `Sam` for the invoice."
2. Agent: emits a `tool-payment` part with input `{ amount: 75, recipient: "Sam" }` and an `approval` token.
3. Frontend shows approval dialog. User clicks Approve.
4. Frontend calls `addToolApprovalResponse({ id, approved: true })`.
5. Agent runs `paymentTool.execute`, returns `{ success: true, message: "Payment of $75 to Sam has been processed successfully." }`.
6. Frontend displays the message to the user.

## How to test locally

1. Start the Next.js dev server (from project root):

```bash
npm run dev
```

2. Open the app page that includes the `PaymentChat` component (where `components/payment/index.tsx` is used). Type something like:

```
Please send $20 to Alice
```

3. Approve the payment when the UI prompts.

You should see the tool output message: "Payment of $20 to Alice has been processed successfully." (or an error message for invalid inputs).

## Quick troubleshooting

- If approvals never show up, ensure the UI receives `tool-payment` parts: check the `messages` array in the browser devtools, or add console logs.
- If `paymentTool` runs immediately with no approval, verify `needsApproval: true` in `tools/payment/index.ts` and that the agent & UI support approvals.
- To debug agent decisions, temporarily set more verbose logging in your agent runtime or inspector for the `ai` SDK.

## Next steps / enhancements (optional)

- Integrate a real payment provider in `processPayment` with error handling and retries.
- Add server-side authorization checks before executing the tool.
- Persist tool execution attempts and results to a database for audit trail.

---

File created: `paymentAgent.md` — this contains the workflow, contract, snippets, and quick test steps to help you remember how the pieces fit together.
