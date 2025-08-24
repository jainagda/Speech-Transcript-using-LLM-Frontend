"use client";
import React, { useEffect, useRef, useState } from "react";

type Props = { onTranscript: (text: string) => void };

export default function Recorder({ onTranscript }: Props) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (!SpeechRecognition) return;
    const rec = new SpeechRecognition();
    rec.lang = "en-US";
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e: any) => {
      let finalText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const transcript = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          finalText += transcript + " ";
        }
      }
      if (finalText.trim()) onTranscript(finalText.trim());
    };
    rec.onend = () => { setListening(false); };
    recognitionRef.current = rec;
    return () => { try { rec.stop(); } catch {} };
  }, [onTranscript]);

  const start = () => {
    if (!recognitionRef.current) {
      alert("SpeechRecognition not supported. Type messages manually.");
      return;
    }
    recognitionRef.current.start();
    setListening(true);
  };

  const stop = () => {
    try { recognitionRef.current?.stop(); } catch {}
    setListening(false);
  };

  return (
    <div className="flex items-center gap-2">
      <button onClick={start} className="px-3 py-1 rounded bg-black text-white disabled:opacity-50" disabled={listening}>Start Mic</button>
      <button onClick={stop} className="px-3 py-1 rounded bg-gray-200" >Stop</button>
      <span className="text-sm">{listening ? "Listening..." : "Idle"}</span>
    </div>
  );
}