import Image from "next/image";
import { cn } from "@/lib/utils";

/** The same dial and drop as the channel header. */
export function Orbit({ className }: { className?: string }) {
	return (
		<span aria-hidden="true" className={cn("channel-dial relative shrink-0", className)}>
			<Image
				alt=""
				width={112}
				height={112}
				className="size-full rounded-full p-2"
				unoptimized
				src="/channel/leaks-and-logic.webp"
			/>
		</span>
	);
}
