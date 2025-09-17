import { NextResponse } from "next/server"

export async function POST(req: Request) {
  try {
    const { text } = await req.json()
    if (!text) return NextResponse.json({ error: "text required" }, { status: 400 })

    const res = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini-tts",
        voice: "alloy",
        input: text,
      }),
    })

    if (!res.ok) {
      const txt = await res.text().catch(() => "")
      console.error("TTS error:", txt)
      return NextResponse.json({ fallback: text }, { status: 502 })
    }

    const buf = Buffer.from(await res.arrayBuffer())
    return new NextResponse(buf, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(buf.length),
      },
    })
  } catch (err: any) {
    console.error("TTS route error:", err)
    return NextResponse.json({ fallback: "" }, { status: 500 })
  }
}
