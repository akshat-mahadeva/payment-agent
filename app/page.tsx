"use client";

import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithApprovalResponses,
  type ToolUIPart,
} from "ai";
import { CheckIcon, XIcon } from "lucide-react";
import {
  Confirmation,
  ConfirmationRequest,
  ConfirmationAccepted,
  ConfirmationRejected,
  ConfirmationActions,
  ConfirmationAction,
} from "@/components/ai-elements/confirmation";
import { Response } from "@/components/ai-elements/response";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Link from "next/link";

type PaymentInput = {
  amount: number;
  recipient: string;
  confirm?: boolean;
};

type PaymentToolUIPart = ToolUIPart<{
  payment: {
    input: PaymentInput;
    output: { success: boolean; message: string };
  };
}>;

const PaymentChat = () => {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, addToolApprovalResponse } = useChat({
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
    transport: new DefaultChatTransport({
      api: "/api/payment",
    }),
  });

  return (
    <div className="max-w-4xl w-full mx-auto p-6 relative h-[600px] rounded-md border flex flex-col gap-6">
      <div className="flex flex-1 flex-col gap-4 space-y-4">
        {messages.length === 0 && (
          <div className="my-auto p-5 text-center">
            <h1 className="text-xl font-semibold font-sans mb-2">
              AI-Powered Payment Processing
            </h1>
            <p className="text-sm text-muted-foreground">
              This chat is powered by an AI agent that uses a payment tool to
              process payments. Built with{" "}
              <Link
                href={"https://v6.ai-sdk.dev/docs/introduction"}
                className="hover:underline text-blue-500"
              >
                AI SDK 6 beta
              </Link>{" "}
              , this chat is an example of how AI can be used to automate tasks.
            </p>
          </div>
        )}
        {messages.map((message) => (
          <div key={message.id}>
            {message.parts.map((part, index) => {
              // handle payment tool parts
              if (part.type === "tool-payment") {
                const paymentPart = part as PaymentToolUIPart;
                return (
                  <div key={index} className=" my-2 flex flex-col gap-2 w-fit">
                    {paymentPart?.approval && (
                      <Confirmation
                        approval={paymentPart.approval}
                        state={paymentPart.state}
                      >
                        <div>
                          <ConfirmationRequest>
                            This tool wants to process a payment:
                            <br />
                            Amount: <code>${paymentPart.input?.amount}</code>
                            <br />
                            Recipient:{" "}
                            <code>{paymentPart.input?.recipient}</code>
                            <br />
                            Do you approve this action?
                          </ConfirmationRequest>
                          <ConfirmationAccepted>
                            <CheckIcon className="size-4 mb-2 text-blue-500" />
                            <span>You approved this tool execution</span>
                          </ConfirmationAccepted>
                          <ConfirmationRejected>
                            <XIcon className="size-4 text-destructive mb-2" />
                            <span>You rejected this tool execution</span>
                          </ConfirmationRejected>
                        </div>
                        <ConfirmationActions>
                          <ConfirmationAction
                            variant="outline"
                            onClick={() =>
                              addToolApprovalResponse({
                                id: paymentPart.approval!.id,
                                approved: false,
                              })
                            }
                          >
                            Reject
                          </ConfirmationAction>
                          <ConfirmationAction
                            variant="default"
                            onClick={() =>
                              addToolApprovalResponse({
                                id: paymentPart.approval!.id,
                                approved: true,
                              })
                            }
                          >
                            Approve
                          </ConfirmationAction>
                        </ConfirmationActions>
                      </Confirmation>
                    )}

                    {paymentPart?.output && (
                      <Response>
                        {paymentPart.output.success
                          ? paymentPart.output.message
                          : `Error: ${paymentPart.output.message}`}
                      </Response>
                    )}
                  </div>
                );
              }

              // handle text parts
              if (part.type === "text" && message.role === "assistant") {
                return (
                  <Response key={index} className=" text-sm">
                    {part.text}
                  </Response>
                );
              }

              if (part.type === "text" && message.role === "user") {
                return (
                  <div
                    className=" p-2 bg-primary text-primary-foreground rounded-lg w-fit px-4 text-sm"
                    key={index}
                  >
                    {part.text}
                  </div>
                );
              }

              return null;
            })}
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (input.trim()) {
            sendMessage({ text: input });
            setInput("");
          }
        }}
        className="flex items-center gap-2"
      >
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={status !== "ready"}
          placeholder="Say something..."
        />
        <div>
          <Button type="submit" disabled={status !== "ready"}>
            Submit
          </Button>
        </div>
      </form>
    </div>
  );
};

export default PaymentChat;
