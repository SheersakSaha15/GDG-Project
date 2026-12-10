/**
 * Decorative floating ovals and pill rings in the four signature Google colours.
 */
export default function BackgroundOrbs() {
  return (
    <div className="bg-orbs" aria-hidden="true">
      <span className="bg-oval bg-oval-blue" />
      <span className="bg-oval bg-oval-red" />
      <span className="bg-oval bg-oval-yellow" />
      <span className="bg-oval bg-oval-green" />
      <span className="bg-ring bg-ring-blue" />
      <span className="bg-ring bg-ring-red" />
      <span className="bg-ring bg-ring-yellow" />
      <span className="bg-ring bg-ring-green" />
    </div>
  );
}
