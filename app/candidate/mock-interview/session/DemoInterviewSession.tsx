"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"

// --- Simple browser TTS helper ---
const speak = (text: string) => {
  const utterance = new SpeechSynthesisUtterance(text)
  speechSynthesis.speak(utterance)
}

export default function InterviewSession() {
  const [inCall, setInCall] = useState(false)
  const [messages, setMessages] = useState<{ from: "ai" | "user"; text: string }[]>([
    { from: "ai", text: "Welcome! Click Start Call when ready." },
  ])
  const [input, setInput] = useState("")
  const [candidateName] = useState("Shaan") // dynamic later
  const [stream, setStream] = useState<MediaStream | null>(null)

  const videoRef = useRef<HTMLVideoElement>(null)

  // Start webcam when inCall = true
  useEffect(() => {
    if (inCall) {
      navigator.mediaDevices.getUserMedia({ video: true, audio: false })
        .then(s => {
          setStream(s)
          if (videoRef.current) {
            videoRef.current.srcObject = s
          }
        })
        .catch(err => console.error("Webcam error:", err))

      // AI greets candidate
      const greet = `Hello ${candidateName}, welcome to your interview. Are you ready to begin?`
      setMessages(prev => [...prev, { from: "ai", text: greet }])
      speak(greet)
    } else {
      // stop camera when call ends
      stream?.getTracks().forEach(track => track.stop())
      setStream(null)
    }
  }, [inCall])

  const handleSend = () => {
    if (!input.trim()) return
    const userMsg = input.trim()
    setMessages(prev => [...prev, { from: "user", text: userMsg }])
    setInput("")

    // AI flow (mock Q&A)
    setTimeout(() => {
      let aiReply = ""
      if (userMsg.toLowerCase().includes("yes")) {
        aiReply = "Great! Let's begin. Can you tell me about your experience with React and Next.js?"
      } else {
        aiReply = "Thanks for sharing. Can you also describe how you handle debugging complex issues?"
      }
      setMessages(prev => [...prev, { from: "ai", text: aiReply }])
      speak(aiReply)
    }, 1000)
  }

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="p-4 border-b border-gray-700 flex justify-between items-center">
        <h1 className="text-xl font-bold">Mock Interview Session</h1>
        <div className="space-x-2">
          {!inCall ? (
            <Button onClick={() => setInCall(true)}>Start Call</Button>
          ) : (
            <Button variant="destructive" onClick={() => setInCall(false)}>End Call</Button>
          )}
        </div>
      </header>

      {/* Main */}
      <main className="flex flex-1">
        {/* Video + AI Avatar */}
        <div className="flex-1 grid grid-cols-2 gap-4 p-4">
          <div className="bg-gray-800 rounded-2xl flex items-center justify-center">
            {inCall ? (
              <video ref={videoRef} autoPlay playsInline className="rounded-2xl w-full h-full object-cover" />
            ) : (
              <p>Camera Off</p>
            )}
          </div>
          <div className="bg-gray-800 rounded-2xl flex items-center justify-center">
            {inCall ? (
              <div className="flex flex-col items-center">
                <div className="w-24 h-24 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 animate-pulse" />
                <p className="mt-2">AI Interviewer</p>
              </div>
            ) : (
              <p>AI Not Connected</p>
            )}
          </div>
        </div>

        {/* Chat Box */}
        <div className="w-80 border-l border-gray-700 flex flex-col">
          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`p-2 rounded-xl max-w-[75%] ${msg.from === "user" ? "bg-blue-600 ml-auto" : "bg-gray-700"}`}
              >
                {msg.text}
              </div>
            ))}
          </div>
          <div className="p-2 border-t border-gray-700 flex space-x-2">
            <input
              type="text"
              className="flex-1 p-2 rounded bg-gray-800 border border-gray-600"
              placeholder="Type your response..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <Button onClick={handleSend}>Send</Button>
          </div>
        </div>
      </main>
    </div>
  )
}
