import { cn } from "@/lib/utils"

/** The white card everything in the app sits on. */
export function Panel({ title, className, children, as: Tag = "section" }: { title?: string; className?: string; children?: React.ReactNode; as?: "section" | "article" }) {
  return (
    <Tag className={cn("rounded-[28px] border border-border bg-card p-5 sm:p-7", className)}>
      {title && <h2 className="mb-4 text-2xl leading-tight font-semibold">{title}</h2>}
      {children}
    </Tag>
  )
}

export function PageTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h1 className={cn("text-[28px] leading-none font-semibold sm:text-4xl", className)}>{children}</h1>
}

/** The big yellow card that offers the next thing to do. */
export function YellowPanel({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col items-start gap-5 rounded-[28px] bg-main p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
      <div>
        <h2 className="text-2xl leading-tight font-semibold sm:text-3xl">{title}</h2>
        <p className="mt-2 max-w-md text-[17px]">{body}</p>
      </div>
      {children}
    </section>
  )
}

export function Problem({ children }: { children?: string | null }) {
  return children ? (
    <p role="alert" className="mt-2 text-[15px] text-red">
      {children}
    </p>
  ) : null
}
