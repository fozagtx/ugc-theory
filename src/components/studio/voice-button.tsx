"use client";

import { Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAction } from "convex/react";
import { Button } from "@/components/ui/button";
import { useVisitorId } from "@/lib/visitor";
import { api } from "../../../convex/_generated/api";
import { problemOf } from "./use-run";

const MIN_RECORDING_MS = 1_200;
const MAX_RECORDING_MS = 120_000;

type Props = {
  disabled: boolean;
  onTranscript: (text: string) => void;
  onError: (message: string | null) => void;
};

/** Records from the microphone and returns AssemblyAI's transcript. */
export function VoiceButton({ disabled, onTranscript, onError }: Props) {
  const [state, setState] = useState<"idle" | "starting" | "recording" | "transcribing">("idle");
  const visitorId = useVisitorId();
  const send = useAction(api.agents.transcribe);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      recorderRef.current?.stream.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function start() {
    onError(null);
    setState("starting");

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setState("idle");
      onError("Allow microphone access in your browser to record.");
      return;
    }
    if (!mountedRef.current) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 64_000 });
    const chunks: Blob[] = [];
    let startedAt = 0;
    const limit = setTimeout(() => recorder.stop(), MAX_RECORDING_MS);

    recorder.ondataavailable = ({ data }) => {
      if (data.size > 0) chunks.push(data);
    };
    recorder.onstart = (event) => {
      startedAt = event.timeStamp;
    };
    recorder.onstop = (event) => {
      clearTimeout(limit);
      stream.getTracks().forEach((track) => track.stop());
      if (!mountedRef.current) return;
      if (event.timeStamp - startedAt < MIN_RECORDING_MS) {
        setState("idle");
        onError("That was too short. Say your whole message, then stop.");
        return;
      }
      void transcribe(new Blob(chunks, { type: recorder.mimeType }));
    };

    recorderRef.current = recorder;
    recorder.start();
    setState("recording");
  }

  async function transcribe(audio: Blob) {
    if (!visitorId) return;
    setState("transcribing");
    try {
      const text = await send({ visitorId, audio: await audio.arrayBuffer() });
      if (text) onTranscript(text);
      else onError("No words were heard. Check your microphone and try again.");
    } catch (error) {
      onError(problemOf(error));
    } finally {
      setState("idle");
    }
  }

  const label = {
    idle: "Speak",
    starting: "Starting…",
    recording: "Stop recording",
    transcribing: "Writing…",
  }[state];

  return (
    <Button
      variant={state === "recording" ? "highlight" : "neutral"}
      size="default"
      onClick={state === "recording" ? () => recorderRef.current?.stop() : start}
      disabled={state === "starting" || state === "transcribing" || (disabled && state === "idle")}
    >
      {state === "recording" ? <Square aria-hidden="true" /> : <Mic aria-hidden="true" />}
      <span aria-live="polite">{label}</span>
    </Button>
  );
}
