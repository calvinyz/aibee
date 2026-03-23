import { convertToModelMessages, streamText, UIMessage } from "ai";
import { anthropic } from "@ai-sdk/anthropic";

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  try {
    const modelMessages = convertToModelMessages(messages);

    const result = streamText({
      model: anthropic(process.env.ANTHROPIC_MODEL!),
      system: process.env.SYSTEM_PROMPT!,
      messages: modelMessages,
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error("Chat error:", (error as Error).message);
    return new Response("Internal Server Error", { status: 500 });
  }
}
