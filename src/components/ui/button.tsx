import Link from "next/link";
import { cn } from "@/lib/utils";

type Variant = "primary" | "signal" | "secondary" | "ghost" | "light";
type Size = "sm" | "md" | "lg";

/** The one button system: primary (forest) for the main action, secondary (outlined) next to it, light on photos/dark panels. */
const variants: Record<Variant, string> = {
  primary: "bg-forest text-ivory hover:bg-forest-dark",
  signal: "bg-rail text-white hover:bg-forest-dark",
  secondary: "bg-transparent text-night border border-night/25 hover:border-night",
  ghost: "text-night hover:bg-paper",
  light: "bg-ivory text-deep hover:bg-cream",
};
const sizes: Record<Size, string> = { sm: "h-9 px-4 text-sm", md: "h-11 px-5 text-sm", lg: "h-13 px-7 text-base" };

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40",
    variants[variant],
    sizes[size],
    className,
  );
}

export function Button({ variant, size, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

export function LinkButton({ variant, size, className, ...props }: React.ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}
