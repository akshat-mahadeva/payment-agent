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
