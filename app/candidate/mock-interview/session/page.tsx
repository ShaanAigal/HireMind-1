"use client"

import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"

/**
 * Frontend session page.
 * - Start Call -> starts camera (video only)
 * - Start Talking -> records audio via MediaRecorder -> uploads to /api/interview/stt
 * - /api/interview/question generates next question (context-aware)
 * - /api/interview/tts returns audio/mp3; if it fails we fallback to browser TTS
 */

async function playServerTTS(text: string) {
  try {
    const res = await fetch("/api/interview/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    })
    // if server returned audio
    const ct = res.headers.get("content-type") || ""
    if (res.ok && ct.startsWith("audio")) {
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const audio = new Audio(url)
      await audio.play().catch((err) => {
        console.warn("Audio.play() failed (will fallback to browser TTS):", err)
        // fallback to browser TTS below
        speakBrowserTTS(text)
      })
      return
    }

    // if server returned a JSON fallback (or bad content-type), attempt browser TTS
    const json = await res.json().catch(() => null)
    if (json?.fallback) {
      speakBrowserTTS(json.fallback)
      return
    }
    // final fallback
    speakBrowserTTS(text)
  } catch (err) {
    console.error("playServerTTS error:", err)
    speakBrowserTTS(text)
  }
}

function speakBrowserTTS(text: string) {
  try {
    const synth = window.speechSynthesis
    // ensure voices loaded
    let voices = synth.getVoices()
    if (!voices || voices.length === 0) {
      // Some browsers load voices asynchronously
      synth.onvoiceschanged = () => {
        const u = new SpeechSynthesisUtterance(text)
        u.lang = "en-US"
        synth.speak(u)
      }
    } else {
      const u = new SpeechSynthesisUtterance(text)
      u.lang = "en-US"
      synth.speak(u)
    }
  } catch (e) {
    console.error("Browser TTS failed:", e)
  }
}

export default function InterviewSession() {
  const [inCall, setInCall] = useState(false)
  const [messages, setMessages] = useState<{ from: "ai" | "user"; text: string }[]>(
    [{ from: "ai", text: "Welcome! Click Start Call when ready." }]
  )
  const [candidateName] = useState("Shaan") // later use real candidate name
  const [isRecording, setIsRecording] = useState(false)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const chatScrollRef = useRef<HTMLDivElement | null>(null)

  // Autoscroll when messages change
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight
    }
  }, [messages])

  // Start/stop camera on inCall
  useEffect(() => {
    let camStream: MediaStream | null = null
    if (inCall) {
      navigator.mediaDevices
        .getUserMedia({ video: true, audio: false })
        .then((s) => {
          camStream = s
          if (videoRef.current) videoRef.current.srcObject = s
        })
        .catch((err) => {
          console.error("getUserMedia(video) error:", err)
          setMessages((prev) => [
            ...prev,
            { from: "ai", text: "⚠️ Unable to access camera. Please check permissions." },
          ])
        })

      // greet
      const greet = `Hello ${candidateName}, welcome to your interview. Are you ready to begin?`
      setMessages((prev) => [...prev, { from: "ai", text: greet }])
      // user gesture (Start Call click) allowed to play audio; try server TTS first
      playServerTTS(greet)
    } else {
      // stop tracks
      if (videoRef.current && videoRef.current.srcObject) {
        const s = videoRef.current.srcObject as MediaStream
        s.getTracks().forEach((t) => t.stop())
        videoRef.current.srcObject = null
      }
      if (camStream) {
        (camStream as MediaStream).getTracks().forEach((t) => t.stop())
      }
    }
    // cleanup on unmount
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const s = videoRef.current.srcObject as MediaStream
        s.getTracks().forEach((t) => t.stop())
        videoRef.current.srcObject = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inCall])

  // Utility to append message safely
  const pushMessage = (m: { from: "ai" | "user"; text: string }) =>
    setMessages((p) => [...p, m])

  // Handle sending typed reply (kept for manual testing)
  const handleSendTyped = async (text: string) => {
    if (!text || !text.trim()) return
    pushMessage({ from: "user", text: text.trim() })
    await handleAIResponse(text.trim())
  }

  // MediaRecorder mimeType selection helper
  function getSupportedMimeType() {
    const candidates = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/ogg;codecs=opus",
      "audio/ogg",
    ]
    for (const m of candidates) {
      if ((window as any).MediaRecorder && (window as any).MediaRecorder.isTypeSupported && (window as any).MediaRecorder.isTypeSupported(m)) {
        return m
      }
    }
    return ""
  }

  // START recording audio, then when stopped upload to /api/interview/stt
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      audioChunksRef.current = []
      const mimeType = getSupportedMimeType()
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
      mediaRecorderRef.current = recorder

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data)
      }

      recorder.onstop = async () => {
        try {
          const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" })
          const fd = new FormData()
          fd.append("file", audioBlob, "speech.webm")

          // call STT route
          const sttResp = await fetch("/api/interview/stt", { method: "POST", body: fd })
          if (!sttResp.ok) {
            const txt = await sttResp.text().catch(() => "no body")
            console.error("STT API returned error:", txt)
            pushMessage({ from: "ai", text: "⚠️ STT failed. Please try again." })
            return
          }
          const json = await sttResp.json()
          const candidateText = json?.text ?? json?.transcript ?? ""
          if (!candidateText) {
            pushMessage({ from: "ai", text: "⚠️ Could not transcribe audio. Try again." })
            return
          }

          pushMessage({ from: "user", text: candidateText })
          await handleAIResponse(candidateText)
        } catch (e) {
          console.error("onstop handler error:", e)
          pushMessage({ from: "ai", text: "⚠️ An error occurred during upload/transcription." })
        } finally {
          // stop local audio tracks
          stream.getTracks().forEach((t) => t.stop())
        }
      }

      recorder.start()
      setIsRecording(true)
    } catch (err) {
      console.error("startRecording error:", err)
      pushMessage({ from: "ai", text: "⚠️ Microphone access failed. Please check permissions." })
    }
  }

  const stopRecording = () => {
    try {
      mediaRecorderRef.current?.stop()
    } catch (e) {
      console.warn("stopRecording error:", e)
    } finally {
      setIsRecording(false)
    }
  }

  // Ask server for next question (context-aware). Also robustly parse response.
  const handleAIResponse = async (userTranscript: string) => {
    try {
      // pass history as chat-style messages for context
      const history = messages.map((m) => ({
        role: m.from === "user" ? "user" : "assistant",
        content: m.text,
      }))

      const res = await fetch("/api/interview/question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: userTranscript, history }),
      })

      if (!res.ok) {
        const body = await res.text().catch(() => "no-body")
        console.error("Question API error:", body)
        pushMessage({ from: "ai", text: "⚠️ Interview engine failed to respond. Please try again." })
        return
      }

      const data = await res.json().catch(() => ({} as any))

      // robust extraction: try different response shapes
      const question =
        data?.question ??
        data?.text ??
        data?.output ??
        data?.choices?.[0]?.message?.content ??
        data?.choices?.[0]?.text ??
        data?.result?.output_text ??
        null

      if (!question) {
        console.warn("Question API returned unexpected shape:", data)
        pushMessage({ from: "ai", text: "I didn't get a proper question back — let's continue." })
        // fallback question
        const fallback = "Can you describe a challenging problem you solved recently?"
        pushMessage({ from: "ai", text: fallback })
        await playServerTTS(fallback)
        return
      }

      pushMessage({ from: "ai", text: question })
      await playServerTTS(question)
    } catch (err) {
      console.error("handleAIResponse error:", err)
      pushMessage({ from: "ai", text: "⚠️ Error contacting interview server." })
      // fallback TTS
      speakBrowserTTS("Sorry, I couldn't fetch the next question. Please try again.")
    }
  }

  // Small UI handlers for start/end call
  const startCall = () => setInCall(true)
  const endCall = () => {
    setInCall(false)
    // if recording in progress, stop
    try {
      mediaRecorderRef.current?.stop()
      setIsRecording(false)
    } catch { }
  }

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="p-4 border-b border-gray-700 flex justify-between items-center">
        <h1 className="text-xl font-bold">Mock Interview Session</h1>
        <div className="space-x-2">
          {!inCall ? (
            <Button onClick={startCall}>Start Call</Button>
          ) : (
            <Button variant="destructive" onClick={endCall}>End Call</Button>
          )}
        </div>
      </header>

      <main className="flex flex-1">
        {/* Video + AI Avatar */}
        <div className="flex-1 grid grid-cols-2 gap-4 p-4">
          <div className="bg-gray-800 rounded-2xl flex items-center justify-center">
            {inCall ? (
              <video ref={videoRef} autoPlay playsInline muted className="rounded-2xl w-full h-full object-cover" />
            ) : (
              <p>Camera Off</p>
            )}
          </div>

          <div className="bg-gray-800 rounded-2xl flex flex-col items-center justify-center">
            {inCall ? (
              <>
                <div className="w-24 h-24 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 animate-pulse" />
                <p className="mt-2">AI Interviewer</p>
              </>
            ) : (
              <p>AI Not Connected</p>
            )}
          </div>
        </div>

        {/* Chat Box */}
        <div className="w-80 border-l border-gray-700 flex flex-col">
          <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-2 space-y-2">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`p-2 rounded-xl max-w-[75%] ${msg.from === "user" ? "bg-blue-600 ml-auto" : "bg-gray-700"}`}
              >
                {msg.text}
              </div>
            ))}
          </div>

          <div className="p-2 border-t border-gray-700 flex flex-col space-y-2">
            <div className="flex space-x-2">
              <input className="flex-1 p-2 rounded bg-gray-800 border border-gray-600" placeholder="Type your response..." onKeyDown={(e) => {
                if (e.key === "Enter") handleSendTyped((e.target as HTMLInputElement).value)
              }} />
              <Button onClick={() => {
                const el = document.querySelector<HTMLInputElement>('input[placeholder="Type your response..."]')
                if (el) handleSendTyped(el.value)
              }}>Send</Button>
            </div>

            <div className="flex space-x-2">
              {!isRecording ? (
                <Button onClick={startRecording} className="bg-green-600">🎤 Start Talking</Button>
              ) : (
                <Button onClick={stopRecording} className="bg-red-600">⏹ Stop</Button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
