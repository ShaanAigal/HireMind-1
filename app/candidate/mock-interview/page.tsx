
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

// --- Minimal shared UI primitives (Tailwind, dark mode) ---
function Button(
  props: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "default" | "outline" | "ghost";
    size?: "sm" | "md" | "lg";
  }
) {
  const { className = "", variant = "default", size = "md", ...rest } = props;
  const variants: Record<string, string> = {
    default: "bg-indigo-600 hover:bg-indigo-500 text-white",
    outline:
      "border border-gray-700 text-gray-200 hover:bg-gray-800/60 bg-transparent",
    ghost: "text-gray-300 hover:bg-gray-800/60",
  };
  const sizes: Record<string, string> = {
    sm: "px-3 py-1.5 text-sm rounded-lg",
    md: "px-4 py-2 text-base rounded-xl",
    lg: "px-6 py-3 text-lg rounded-2xl",
  };
  return (
    <button
      className={`${variants[variant]} ${sizes[size]} ${className} inline-flex items-center justify-center font-medium transition-colors focus:outline-none disabled:opacity-50 disabled:pointer-events-none shadow-md`}
      {...rest}
    />
  );
}

function Card({ className = "", ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-2xl border border-gray-800 bg-gray-900 text-gray-100 shadow ${className}`}
      {...props}
    />
  );
}
function CardHeader({ className = "", ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`p-5 border-b border-gray-800 ${className}`} {...props} />;
}
function CardTitle({ className = "", ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={`text-xl font-semibold ${className}`} {...props} />;
}
function CardContent({ className = "", ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`p-5 ${className}`} {...props} />;
}
function Input(
  props: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }
) {
  const { className = "", label, ...rest } = props;
  return (
    <label className="block space-y-1">
      {label && <span className="text-sm text-gray-300">{label}</span>}
      <input
        className={`w-full px-3 py-2 rounded-xl border border-gray-800 bg-gray-800 text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${className}`}
        {...rest}
      />
    </label>
  );
}
function Textarea(
  props: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }
) {
  const { className = "", label, ...rest } = props;
  return (
    <label className="block space-y-1">
      {label && <span className="text-sm text-gray-300">{label}</span>}
      <textarea
        className={`w-full px-3 py-2 rounded-xl border border-gray-800 bg-gray-800 text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${className}`}
        {...rest}
      />
    </label>
  );
}
function Progress({ value }: { value: number }) {
  return (
    <div className="w-full h-2 rounded-full bg-gray-800">
      <div
        className="h-2 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-[width] duration-300"
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

// --- Types ---
interface Step1Form {
  name: string;
  role: string;
  jobDescription?: string;
  resumeFile?: File | null;
}

// --- Audio level meter (Web Audio API) ---
function useAudioMeter(stream: MediaStream | null) {
  const [level, setLevel] = useState(0); // 0..1
  const rafRef = useRef<number | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  useEffect(() => {
    if (!stream) {
      setLevel(0);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);
    analyserRef.current = analyser;

    const data = new Uint8Array(analyser.fftSize);
    const loop = () => {
      analyser.getByteTimeDomainData(data);
      // Compute RMS
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      setLevel(Math.min(1, rms * 2));
      rafRef.current = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      try {
        source.disconnect();
        analyser.disconnect();
        ctx.close();
      } catch {}
    };
  }, [stream]);

  return level;
}

// --- Permissions & Device Test Component ---
function DeviceTest({
  onReady,
}: {
  onReady: (result: {
    ok: boolean;
    videoDeviceId?: string;
    audioDeviceId?: string;
  }) => void;
}) {
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);
  const [audioStream, setAudioStream] = useState<MediaStream | null>(null);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedCam, setSelectedCam] = useState<string | undefined>(undefined);
  const [selectedMic, setSelectedMic] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<string>("Idle – click Test devices");
  const videoRef = useRef<HTMLVideoElement>(null);

  const audioLevel = useAudioMeter(audioStream);

  const stopStreams = () => {
    videoStream?.getTracks().forEach((t) => t.stop());
    audioStream?.getTracks().forEach((t) => t.stop());
    setVideoStream(null);
    setAudioStream(null);
  };

  useEffect(() => {
    return () => stopStreams();
  }, []);

  const enumerate = async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      setVideoDevices(devices.filter((d) => d.kind === "videoinput"));
      setAudioDevices(devices.filter((d) => d.kind === "audioinput"));
    } catch (e) {
      console.error(e);
    }
  };

  const testDevices = async () => {
    stopStreams();
    setStatus("Requesting permissions…");
    try {
      const constraints: MediaStreamConstraints = {
        video: selectedCam ? { deviceId: { exact: selectedCam } } : true,
        audio: selectedMic ? { deviceId: { exact: selectedMic } } : true,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      // Split out audio for meter stability
      const videoTracks = stream.getVideoTracks();
      const audioTracks = stream.getAudioTracks();

      let vStream: MediaStream | null = null;
      let aStream: MediaStream | null = null;

      if (videoTracks.length) {
        vStream = new MediaStream([videoTracks[0]]);
        setVideoStream(vStream);
      }
      if (audioTracks.length) {
        aStream = new MediaStream([audioTracks[0]]);
        setAudioStream(aStream);
      }

      await enumerate();
      setStatus("✅ Devices working. You can see video and audio levels.");
      onReady({
        ok: true,
        videoDeviceId: videoTracks[0]?.getSettings().deviceId,
        audioDeviceId: audioTracks[0]?.getSettings().deviceId,
      });
    } catch (err: any) {
      console.error(err);
      setStatus(
        `❌ ${err?.name || "Error"}: ${err?.message || "Unable to access devices."}`
      );
      onReady({ ok: false });
    }
  };

  useEffect(() => {
    if (videoRef.current && videoStream) {
      videoRef.current.srcObject = videoStream;
      videoRef.current.play().catch(() => {});
    }
  }, [videoStream]);

  const audioPct = useMemo(() => Math.round(audioLevel * 100), [audioLevel]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm text-gray-300">Select Camera</label>
          <select
            value={selectedCam}
            onChange={(e) => setSelectedCam(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-gray-800 bg-gray-800 text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Default</option>
            {videoDevices.map((d) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label || `Camera ${d.deviceId.slice(0, 6)}`}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-sm text-gray-300">Select Microphone</label>
          <select
            value={selectedMic}
            onChange={(e) => setSelectedMic(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-gray-800 bg-gray-800 text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Default</option>
            {audioDevices.map((d) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label || `Mic ${d.deviceId.slice(0, 6)}`}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button onClick={testDevices} className="">Test devices</Button>
        <span className="text-sm text-gray-400">{status}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <div>
          <div className="text-sm mb-2 text-gray-300">Camera preview</div>
          <div className="aspect-video rounded-xl overflow-hidden border border-gray-800 bg-black">
            <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
          </div>
        </div>
        <div>
          <div className="text-sm mb-2 text-gray-300">Microphone level</div>
          <div className="rounded-xl border border-gray-800 bg-gray-900 p-4">
            <div className="text-xs text-gray-400 mb-2">Speak to test your mic</div>
            <Progress value={audioPct} />
            <div className="mt-2 text-xs text-gray-400">Level: {audioPct}%</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Main Wizard Page ---
export default function Page() {
  const router = useRouter();
  const [step, setStep] = useState(0); // 0: details, 1: permissions, 2: instructions
  const [form, setForm] = useState<Step1Form>({
    name: "",
    role: "",
    jobDescription: "",
    resumeFile: null,
  });
  const [devicesOK, setDevicesOK] = useState(false);

  const next = () => setStep((s) => Math.min(2, s + 1));
  const back = () => setStep((s) => Math.max(0, s - 1));

  const canNextFromStep0 = form.name.trim().length > 1 && form.role.trim().length > 1;

  const startInterview = () => {
    // For now, route to a placeholder path (we'll implement the live session later)
    router.push("/candidate/mock-interview/session");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-black to-gray-950 text-gray-100">
      <div className="max-w-5xl mx-auto px-5 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Mock Interview Setup</h1>
          <p className="text-gray-400 mt-1">Follow the steps to prepare for your AI-powered mock interview.</p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <CardTitle>Step {step + 1} of 3</CardTitle>
              <div className="w-64"><Progress value={((step + 1) / 3) * 100} /></div>
            </div>
          </CardHeader>
          <CardContent>
            {step === 0 && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <Input
                    label="Your Name"
                    placeholder="e.g., Shaan Aigal"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  />
                  <Input
                    label="Target Job Role"
                    placeholder="e.g., Frontend Developer"
                    value={form.role}
                    onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                  />
                </div>
                <Textarea
                  label="Job Description (optional)"
                  rows={6}
                  placeholder="Paste JD or leave blank"
                  value={form.jobDescription}
                  onChange={(e) => setForm((f) => ({ ...f, jobDescription: e.target.value }))}
                />
                <div className="space-y-2">
                  <span className="text-sm text-gray-300">Resume (optional)</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="block w-full text-sm text-gray-300 file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-600 file:px-4 file:py-2 file:text-white hover:file:bg-indigo-500"
                    onChange={(e) =>
                      setForm((f) => ({ ...f, resumeFile: e.target.files?.[0] || null }))
                    }
                  />
                  {form.resumeFile && (
                    <div className="text-xs text-gray-400">Selected: {form.resumeFile.name}</div>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-400">Provide your details to personalize the interview.</div>
                  <Button disabled={!canNextFromStep0} onClick={next}>
                    Continue
                  </Button>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-lg font-semibold">Permissions Required</h3>
                  <p className="text-sm text-gray-400">
                    We need access to your <strong className="text-gray-200">camera</strong> and <strong className="text-gray-200">microphone</strong> to conduct the interview.
                    Test your devices below, verify video preview and audio levels, then proceed.
                  </p>
                </div>

                <DeviceTest
                  onReady={(r) => {
                    setDevicesOK(r.ok);
                  }}
                />

                <div className="flex items-center justify-between">
                  <Button variant="outline" onClick={back}>Back</Button>
                  <Button disabled={!devicesOK} onClick={next}>
                    Proceed
                  </Button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-lg font-semibold">Final Instructions</h3>
                  <ul className="list-disc pl-6 text-sm text-gray-300 space-y-2 mt-2">
                    <li>Find a quiet, well-lit place. Ensure your face is clearly visible.</li>
                    <li>Keep your answers concise and structured (STAR method is great).</li>
                    <li>Do not refresh or switch tabs during the interview.</li>
                    <li>Have your resume handy for reference. No external assistance/tools.</li>
                    <li>Speak clearly at a natural pace. You can ask to repeat a question.</li>
                  </ul>
                </div>

                <div className="rounded-xl border border-gray-800 bg-gray-900 p-4 text-sm text-gray-400">
                  <div>Interview for: <span className="text-gray-200 font-medium">{form.role || "(role)"}</span></div>
                  <div>Candidate: <span className="text-gray-200 font-medium">{form.name || "(name)"}</span></div>
                  {form.resumeFile && (
                    <div>Resume: <span className="text-gray-200">{form.resumeFile.name}</span></div>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <Button variant="outline" onClick={back}>Back</Button>
                  <Button onClick={startInterview} className="bg-purple-600 hover:bg-purple-500">
                    Start Interview
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
