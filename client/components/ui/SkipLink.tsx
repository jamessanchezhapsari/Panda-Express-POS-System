import { useCallback } from "react";

interface SkipLinkProps {
  /** The ID of the element to skip to */
  targetId: string;
  /** The text to display in the skip link */
  children?: React.ReactNode;
}

/**
 * A skip link component that allows keyboard users to bypass navigation
 * and jump directly to the main content.
 *
 * This link is visually hidden until it receives focus.
 */
export function SkipLink({ targetId, children = "Skip to main content" }: SkipLinkProps) {
  const handleClick = useCallback(
    (event: React.MouseEvent | React.KeyboardEvent) => {
      event.preventDefault();
      const target = document.getElementById(targetId);
      if (target) {
        // Make the target focusable if it isn't already
        if (!target.hasAttribute("tabindex")) {
          target.setAttribute("tabindex", "-1");
        }
        target.focus();
        target.scrollIntoView({ behavior: "smooth" });
      }
    },
    [targetId]
  );

  return (
    <a
      href={`#${targetId}`}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          handleClick(e);
        }
      }}
      className="skip-link"
    >
      {children}
    </a>
  );
}
