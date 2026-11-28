import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "../types";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function useSpeechRecognition(lang: Lang) {
  const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  const supported = !!Ctor;
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<any>(null);

  const start = useCallback(() => {
    if (!Ctor) return;
    setError(null);
    setTranscript("");
    const rec = new Ctor();
    rec.lang = lang === "hi" ? "hi-IN" : "en-IN";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e: any) =>
      setTranscript(Array.from(e.results).map((r: any) => r[0].transcript).join(""));
    rec.onerror = (e: any) => {
      setError(e.error);
      setListening(false);
    };
    rec.onend = () => setListening(false);
    ref.current = rec;
    rec.start();
    setListening(true);
  }, [Ctor, lang]);

  const stop = useCallback(() => ref.current?.stop(), []);

  useEffect(() => () => ref.current?.abort(), []);

  return { supported, listening, transcript, setTranscript, error, start, stop };
}
