export function StreamingIndicator() {
  return (
    <div className="flex items-center gap-1.5 px-1 py-2">
      <div className="pulse-dot h-2 w-2 rounded-full bg-accent" />
      <div className="pulse-dot h-2 w-2 rounded-full bg-accent" />
      <div className="pulse-dot h-2 w-2 rounded-full bg-accent" />
    </div>
  );
}
