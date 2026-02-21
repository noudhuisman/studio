import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

export function Loader({ className, text }: { className?: string, text?: string }) {
  if(text) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-8">
        <Loader2 className={cn("animate-spin text-primary", className)} size={48} />
        <p className="text-muted-foreground animate-pulse">{text}</p>
      </div>
    )
  }
  return <Loader2 className={cn("animate-spin", className)} />
}
