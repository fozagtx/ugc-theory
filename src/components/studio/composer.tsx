"use client";

import { ArrowUp } from "lucide-react";
import { type FormEvent, type KeyboardEvent, type Ref, useState } from "react";
import { Button } from "@/components/ui/button";
import { Problem } from "@/components/ui/panel";
import { VoiceButton } from "./voice-button";

type Props = {
  /** Resolves to true once the message is saved, so the box can be cleared. */
  onSend: (text: string) => Promise<boolean>;
  busy: boolean;
  problem: string | null;
  setProblem: (problem: string | null) => void;
  placeholder: string;
  inputRef?: Ref<HTMLTextAreaElement>;
};

export function Composer({ onSend, busy, problem, setProblem, placeholder, inputRef }: Props) {
  const [text, setText] = useState("");

  async function send() {
    if (!text.trim() || busy) return;
    const sent = text;
    setText("");
    if (!(await onSend(sent))) setText(sent);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void send();
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    void send();
  }

  return (
    <form onSubmit={onSubmit}>
      <div className="rounded-[28px] border border-outline bg-card p-3 focus-within:ring-2 focus-within:ring-black">
        <label htmlFor="message" className="sr-only">
          Message
        </label>
        <textarea
          id="message"
          ref={inputRef}
          rows={2}
          maxLength={2_000}
          placeholder={placeholder}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
          className="field-sizing-content block max-h-48 min-h-14 w-full resize-none bg-transparent px-2 py-1 text-[17px] outline-none placeholder:text-muted"
        />
        <div className="mt-1 flex items-center justify-between">
          <VoiceButton
            disabled={busy}
            onError={setProblem}
            onTranscript={(words) => setText((current) => `${current.trim()} ${words}`.trim().slice(0, 2_000))}
          />
          <Button type="submit" size="icon-lg" aria-label="Send" disabled={busy || !text.trim()}>
            <ArrowUp />
          </Button>
        </div>
      </div>
      <Problem>{problem}</Problem>
    </form>
  );
}
