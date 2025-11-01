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
