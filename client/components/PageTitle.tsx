/**
 * @fileoverview Page title component for setting document title.
 * Updates browser tab title and restores on unmount.
 * @module components/PageTitle
 */

import React, { PropsWithChildren, useEffect } from "react";

/**
 * Props for the PageTitle component.
 * @typedef Props
 */
type Props = {
  /** Page title to display. */
  title: string;
};

/**
 * Sets the document title while mounted and restores on unmount.
 *
 * @param {PropsWithChildren<Props>} props - Component props.
 * @returns {JSX.Element} Children wrapped in fragment.
 */
export default function PageTitle({ title, children }: PropsWithChildren<Props>) {
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    return () => {
      document.title = previous;
    };
  }, [title]);

  return <>{children}</>;
}
