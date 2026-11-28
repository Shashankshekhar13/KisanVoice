import type { Lang } from "../types";

export function ttsSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function detectTextLang(text: string, fallback: Lang): Lang {
  return /[\u0900-\u097F]/.test(text) ? "hi" : fallback;
}

function findVoice(lang: Lang): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  if (lang === "hi") {
    return (
      voices.find((v) => v.lang.toLowerCase().startsWith("hi")) ||
      voices.find((v) => v.name.toLowerCase().includes("hindi"))
    );
  }
  return (
    voices.find((v) => v.lang.toLowerCase() === "en-in") ||
    voices.find((v) => v.lang.toLowerCase().startsWith("en"))
  );
}

export function hasVoiceFor(lang: Lang): boolean {
  if (!ttsSupported()) return false;
  const voices = window.speechSynthesis.getVoices();
  // Voices load asynchronously in Chromium; don't warn before they've loaded.
  if (voices.length === 0) return true;
  return !!findVoice(lang);
}

export function onVoicesReady(cb: () => void): () => void {
  if (!ttsSupported()) return () => {};
  const synth = window.speechSynthesis;
  synth.addEventListener("voiceschanged", cb);
  return () => synth.removeEventListener("voiceschanged", cb);
}

export function speak(text: string, lang: Lang): void {
  if (!ttsSupported()) return;
  const targetLang = detectTextLang(text, lang);
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = targetLang === "hi" ? "hi-IN" : "en-IN";
  const v = findVoice(targetLang);
  if (v) u.voice = v;
  window.speechSynthesis.speak(u);
}

export function stopSpeaking(): void {
  if (ttsSupported()) window.speechSynthesis.cancel();
}
