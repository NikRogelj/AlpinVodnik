// "Glassmorphism" kartica za premium alpski dizajn. bg-white/90 (ne nižje!),
// da obrazci in besedilo ostanejo brezhibno berljivi tudi nad fotografijo v ozadju.
export default function GlassCard({ as: Tag = "div", className = "", children, ...props }) {
  return (
    <Tag
      className={`rounded-2xl border border-white/60 bg-white/90 shadow-glass backdrop-blur-md ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}
