import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const transcript = (body?.transcript ?? "").toString();
    const history = Array.isArray(body?.history) ? body.history : [];

    // system prompt for interviewer
    const system = {
      role: "system",
      content:
        "You are an intelligent interviewer. Ask one concise, role-specific question at a time. Consider the candidate's transcript and prior conversation. Only one clear question per response.",
    };

    const messages = [
      system,
      ...history.slice(-8),
      {
        role: "user",
        content: `Candidate said: "${transcript}". Ask the next interview question.`,
      },
    ];

    // call OpenAI
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini", // lightweight for Q&A
        messages,
        max_tokens: 120,
        temperature: 0.6,
      }),
    });

    if (!res.ok) {
      const txt = await res.text().catch(() => "no-body");
      console.error("❌ OpenAI API error:", res.status, txt);
      return NextResponse.json(
        { error: "Interview engine failed" },
        { status: 502 }
      );
    }

    const data = await res.json();

    // Defensive extraction of question text
    let question: string | null = null;
    if (data?.choices?.[0]?.message?.content) {
      question = data.choices[0].message.content.trim();
    } else if (data?.choices?.[0]?.text) {
      question = data.choices[0].text.trim();
    }

    if (!question) {
      console.warn("⚠️ Unexpected OpenAI response:", JSON.stringify(data));
      question =
        "Let’s continue — can you describe a challenging technical problem you solved recently?";
    }

    return NextResponse.json({ question });
  } catch (err: any) {
    console.error("🚨 question route error:", err);
    return NextResponse.json(
      { error: err.message ?? "unknown" },
      { status: 500 }
    );
  }
}
