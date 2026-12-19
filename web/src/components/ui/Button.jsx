// Skupna definicija gumbov za "premium alpski" dizajn (ink/accent),
// da jo lahko dosledno prenesemo tudi na druge strani.
const VARIANTS = {
  primary:
    "bg-accent text-white hover:bg-accent-700 hover:-translate-y-0.5 hover:shadow-[0_8px_20px_-6px_rgba(37,99,235,0.45)]",
  dark: "bg-ink text-white hover:brightness-110 hover:-translate-y-0.5 hover:shadow-[0_8px_20px_-6px_rgba(16,42,67,0.45)]",
  secondary:
    "border border-ink/15 bg-white text-ink hover:bg-mist/60 hover:-translate-y-0.5",
  danger: "border border-red-200 text-red-700 hover:bg-red-50 hover:-translate-y-0.5",
};

export default function Button({
  variant = "primary",
  type = "button",
  disabled = false,
  className = "",
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:shadow-none ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
