/** A white band between dark sections. Its background opens out to full width as it arrives (see MotionKit). */
export default function Light({ children }: { children: React.ReactNode }) {
  return (
    <div className="band light">
      <div className="band__bg" aria-hidden="true" />
      {children}
    </div>
  );
}
