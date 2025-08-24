"use client";
import React, { useEffect, useState } from "react";
import { getSocket } from "../lib/socket";
import Recorder from "./Recorder";

type Message = { role: "patient" | "doctor"; text: string; time: number };

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [role, setRole] = useState<"patient"|"doctor">("patient");
  const [input, setInput] = useState("");
  const [processing, setProcessing] = useState(false);
  const [emailTo, setEmailTo] = useState("");
  const [patientName, setPatientName] = useState("");
  const [doctorName, setDoctorName] = useState("");

  useEffect(() => {
    const sock = getSocket();
    const onMessage = (msg: Message) => setMessages(prev => [...prev, msg]);
    sock.on("chat_message", onMessage);
    return () => { sock.off("chat_message", onMessage); };
  }, []);

  const send = () => {
    if (!input.trim()) return;
    const sock = getSocket();
    const msg: Message = { role, text: input.trim(), time: Date.now() };
    sock.emit("chat_message", msg);
    setMessages(prev => [...prev, msg]);
    setInput("");
  };

  const handleTranscript = (t: string) => {
    setInput(prev => (prev ? prev + " " : "") + t);
  };

  const processSummary = async () => {
    try {
      setProcessing(true);
      const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";
      const res = await fetch(baseUrl + "/api/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_name: patientName || "Patient",
          doctor_name: doctorName || "Doctor",
          email_to: emailTo || null,
          transcript: messages.map(m => `[${new Date(m.time).toLocaleTimeString()}] ${m.role.toUpperCase()}: ${m.text}`).join("\n")
        })
      });
      const data = await res.json();
      alert("Processed! Summary ID: " + data.id + "\nCheck server logs for email status.");
    } catch (e:any) {
      alert("Failed: " + e.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">Patient–Doctor Chat</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
        <input className="border p-2 rounded" placeholder="Patient name" value={patientName} onChange={e=>setPatientName(e.target.value)} />
        <input className="border p-2 rounded" placeholder="Doctor name" value={doctorName} onChange={e=>setDoctorName(e.target.value)} />
        <input className="border p-2 rounded md:col-span-2" placeholder="Email to send summary (optional)" value={emailTo} onChange={e=>setEmailTo(e.target.value)} />
      </div>

      <div className="flex items-center gap-2 mb-2">
        <label className="text-sm">You are:</label>
        <select value={role} onChange={e=>setRole(e.target.value as any)} className="border p-1 rounded">
          <option value="patient">Patient</option>
          <option value="doctor">Doctor</option>
        </select>
        <Recorder onTranscript={handleTranscript} />
      </div>

      <div className="border rounded p-3 h-80 overflow-y-auto mb-3 bg-white">
        {messages.map((m,i)=>(
          <div key={i} className="mb-2">
            <span className={"text-xs text-gray-500 mr-2"}>{new Date(m.time).toLocaleTimeString()}</span>
            <span className={m.role==="patient" ? "font-semibold text-blue-700" : "font-semibold text-green-700"}>{m.role.toUpperCase()}:</span>
            <span className="ml-2">{m.text}</span>
          </div>
        ))}
        {messages.length===0 && <div className="text-gray-400">No messages yet. Use your mic or type below.</div>}
      </div>

      <div className="flex items-center gap-2">
        <input
          value={input}
          onChange={e=>setInput(e.target.value)}
          onKeyDown={e=>{ if (e.key==="Enter") send(); }}
          placeholder="Type message..."
          className="border p-2 rounded flex-1"
        />
        <button onClick={send} className="px-3 py-2 rounded bg-blue-600 text-white">Send</button>
        <button onClick={processSummary} disabled={processing || messages.length===0} className="px-3 py-2 rounded bg-purple-600 text-white disabled:opacity-50">
          {processing ? "Processing..." : "Summarize & Email"}
        </button>
      </div>
    </div>
  );
}