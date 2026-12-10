import GdgLogo from "./GdgLogo";

/**
 * Displays the GDGC VIT Bhopal chapter lockup with the GDG bracket logo.
 */
export default function ChapterBadge() {
  return (
    <div className="chapter-lockup">
      <GdgLogo size={26} />
      <span className="chapter-name">GDGC VIT Bhopal</span>
    </div>
  );
}
