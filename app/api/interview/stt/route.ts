import { NextResponse } from "next/server"

export async function POST(req: Request) {
  try {
    const formData = await req.formData()
    const file = formData.get("file") as Blob | null

    if (!file) {
      return NextResponse.json({ error: "file not provided" }, { status: 400 })
    }

    const fd = new FormData()
    // OpenAI Whisper prefers wav/mp3, but webm usually works
    fd.append("file", file, "speech.webm")
    fd.append("model", "whisper-1")

    const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: fd,
    })

    if (!res.ok) {
      const txt = await res.text().catch(() => "")
      console.error("STT error:", txt)
      return NextResponse.json({ error: "transcription failed" }, { status: 502 })
    }

    const data = await res.json()
    return NextResponse.json({ text: data.text ?? "" })
  } catch (err: any) {
    console.error("STT route error:", err)
    return NextResponse.json({ error: err.message ?? "unknown" }, { status: 500 })
  }
}
