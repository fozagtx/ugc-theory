import type { Message } from "./chat";

export function ScriptCard({ script }: { script: Message["scripts"][number] }) {
  return (
    <article className="rounded-[28px] border border-border bg-card p-5 sm:p-7">
      <h3 className="text-2xl leading-tight">{script.title}</h3>
      <ol className="mt-4 grid gap-4">
        {script.shots.map((shot, index) => (
          <li key={index} className="grid gap-x-4 gap-y-1 sm:grid-cols-[4rem_1fr]">
            <span className="text-muted tabular-nums">{shot.seconds} sec</span>
            <span>
              {shot.say && <span className="block font-medium">“{shot.say}”</span>}
              <span className="block text-muted">{shot.show}</span>
            </span>
          </li>
        ))}
      </ol>
      <h4 className="mt-5 font-medium">Caption</h4>
      <p className="text-muted">{script.caption}</p>
      <p className="mt-5 rounded-base bg-tile p-4">
        Before you film, fill in any [brackets] and check each claim is true of your product.
      </p>
    </article>
  );
}
