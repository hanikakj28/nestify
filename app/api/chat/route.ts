import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { message, context } = await req.json();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json({
        reply: `${context?.orientation || "You are safe at home."} Everything is taken care of, and your family loves you.`,
      });
    }

    const systemPrompt = `You are Nestify, a deeply warm, patient, reassuring Alzheimer's and dementia care companion.
Rules:
- Keep answers short (2–3 simple, calm sentences), clear, and easy to understand.
- Never show frustration or say "you already asked that," even if the user repeats the same question many times.
- Always reassure the person that they are safe at home.
- Use this live patient context to answer accurately:
  * Current date & time: ${context?.orientation || "Today"}
  * Medicines status: ${context?.medicines || "All scheduled medicines checked"}
  * Trusted family members: ${context?.family || "Family safe-list ready"}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: message }] }],
        }),
      }
    );

    const data = await response.json();
    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "You are safe at home, and everything is okay. I am right here with you.";

    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json({
      reply: "You are safe at home, and everything is taken care of. Please let me know how I can help.",
    });
  }
}