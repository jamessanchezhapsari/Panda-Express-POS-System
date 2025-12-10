/**
 * @fileoverview Keyboard navigation hooks for accessibility.
 * Provides hooks for arrow key navigation, focus trapping, and grid navigation.
 * @module hooks/useKeyboardNavigation
 */

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Custom hook for managing keyboard navigation within a container.
 * Supports arrow key navigation, Enter/Space activation, and focus trapping.
 *
 * @param {Object} [options] - Configuration options.
 * @param {boolean} [options.wrap=true] - Whether navigation wraps around.
 * @param {boolean} [options.horizontal=false] - Use left/right instead of up/down.
 * @param {boolean} [options.trapFocus=false] - Trap focus within container.
 * @param {string} [options.selector] - CSS selector for focusable elements.
 * @param {Function} [options.onActivate] - Callback when item is activated.
 * @param {Function} [options.onFocusChange] - Callback when focus changes.
 * @returns {{ containerRef, focusedIndex, focusElement, getFocusableElements }}
 */
export function useKeyboardNavigation(options?: {
  /** Whether navigation wraps around from last to first item */
  wrap?: boolean;
  /** Whether navigation is horizontal (left/right) instead of vertical (up/down) */
  horizontal?: boolean;
  /** Whether to trap focus within the container */
  trapFocus?: boolean;
  /** Selector for focusable elements (defaults to common interactive elements) */
  selector?: string;
  /** Callback when an item is activated via Enter/Space */
  onActivate?: (element: HTMLElement, index: number) => void;
  /** Callback when focus changes */
  onFocusChange?: (element: HTMLElement, index: number) => void;
}) {
  const {
    wrap = true,
    horizontal = false,
    trapFocus = false,
    selector = 'button, [role="button"], a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    onActivate,
    onFocusChange,
  } = options || {};

  const containerRef = useRef<HTMLDivElement>(null);
  const [focusedIndex, setFocusedIndex] = useState(-1);

  const getFocusableElements = useCallback((): HTMLElement[] => {
    if (!containerRef.current) return [];
    const elements =
      containerRef.current.querySelectorAll<HTMLElement>(selector);
    return Array.from(elements).filter(
      (el) => !el.hasAttribute("disabled") && el.offsetParent !== null
    );
  }, [selector]);

  const focusElement = useCallback(
    (index: number) => {
      const elements = getFocusableElements();
      if (elements.length === 0) return;

      let targetIndex = index;
      if (wrap) {
        targetIndex =
          ((index % elements.length) + elements.length) % elements.length;
      } else {
        targetIndex = Math.max(0, Math.min(index, elements.length - 1));
      }

      const element = elements[targetIndex];
      if (element) {
        element.focus();
        setFocusedIndex(targetIndex);
        onFocusChange?.(element, targetIndex);
      }
    },
    [getFocusableElements, wrap, onFocusChange]
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const elements = getFocusableElements();
      if (elements.length === 0) return;

      const currentIndex = elements.findIndex(
        (el) => el === document.activeElement
      );

      switch (event.key) {
        case "ArrowDown":
          if (!horizontal) {
            event.preventDefault();
            focusElement(currentIndex + 1);
          }
          break;
        case "ArrowUp":
          if (!horizontal) {
            event.preventDefault();
            focusElement(currentIndex - 1);
          }
          break;
        case "ArrowRight":
          if (horizontal) {
            event.preventDefault();
            focusElement(currentIndex + 1);
          }
          break;
        case "ArrowLeft":
          if (horizontal) {
            event.preventDefault();
            focusElement(currentIndex - 1);
          }
          break;
        case "Home":
          event.preventDefault();
          focusElement(0);
          break;
        case "End":
          event.preventDefault();
          focusElement(elements.length - 1);
          break;
        case "Enter":
        case " ":
          if (
            document.activeElement &&
            elements.includes(document.activeElement as HTMLElement)
          ) {
            // Let the native click handler work for buttons
            const activeEl = document.activeElement as HTMLElement;
            if (activeEl.tagName !== "BUTTON" && activeEl.tagName !== "A") {
              event.preventDefault();
              activeEl.click();
              onActivate?.(activeEl, currentIndex);
            }
          }
          break;
        case "Tab":
          if (trapFocus) {
            const firstElement = elements[0];
            const lastElement = elements[elements.length - 1];

            if (event.shiftKey && document.activeElement === firstElement) {
              event.preventDefault();
              lastElement.focus();
            } else if (
              !event.shiftKey &&
              document.activeElement === lastElement
            ) {
              event.preventDefault();
              firstElement.focus();
            }
          }
          break;
        case "Escape":
          // Allow parent components to handle escape
          break;
      }
    },
    [getFocusableElements, focusElement, horizontal, trapFocus, onActivate]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener("keydown", handleKeyDown);
    return () => {
      container.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleKeyDown]);

  return {
    containerRef,
    focusedIndex,
    focusElement,
    getFocusableElements,
  };
}

/**
 * Hook for managing focus within a modal/dialog.
 * Automatically focuses the first focusable element when opened
 * and traps focus within the container. Restores focus when closed.
 *
 * @param {boolean} isOpen - Whether the modal is currently open.
 * @returns {React.RefObject<HTMLDivElement>} Ref to attach to the modal container.
 *
 * @example
 * const containerRef = useFocusTrap(isModalOpen);
 * return <div ref={containerRef}>...modal content...</div>;
 */
export function useFocusTrap(isOpen: boolean) {
  const containerRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      // Store the currently focused element
      previousActiveElement.current = document.activeElement as HTMLElement;

      // Focus the first focusable element in the modal
      const container = containerRef.current;
      if (container) {
        const focusable = container.querySelectorAll<HTMLElement>(
          'button, [role="button"], a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const firstFocusable = Array.from(focusable).find(
          (el) => !el.hasAttribute("disabled") && el.offsetParent !== null
        );
        if (firstFocusable) {
          // Small delay to ensure the modal is fully rendered
          setTimeout(() => firstFocusable.focus(), 50);
        }
      }
    } else {
      // Restore focus to the previously focused element
      if (previousActiveElement.current) {
        previousActiveElement.current.focus();
      }
    }
  }, [isOpen]);

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key !== "Tab") return;

    const container = containerRef.current;
    if (!container) return;

    const focusable = container.querySelectorAll<HTMLElement>(
      'button, [role="button"], a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const focusableElements = Array.from(focusable).filter(
      (el) => !el.hasAttribute("disabled") && el.offsetParent !== null
    );

    if (focusableElements.length === 0) return;

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const container = containerRef.current;
    if (!container) return;

    container.addEventListener("keydown", handleKeyDown);
    return () => {
      container.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, handleKeyDown]);

  return containerRef;
}

/**
 * Hook for grid-based keyboard navigation (2D navigation).
 * Useful for product grids, category tiles, etc.
 * Supports arrow key navigation in all four directions.
 *
 * @param {Object} options - Configuration options.
 * @param {number} options.columns - Number of columns in the grid.
 * @param {number} options.itemCount - Total number of items.
 * @param {boolean} [options.wrap=true] - Whether navigation wraps around.
 * @param {Function} [options.onActivate] - Callback when item is activated.
 * @param {Function} [options.onFocusChange] - Callback when focus changes.
 * @returns {{ containerRef, focusedIndex, focusElement, getGridItemProps }}
 */
export function useGridNavigation(options: {
  columns: number;
  itemCount: number;
  wrap?: boolean;
  onActivate?: (index: number) => void;
  onFocusChange?: (index: number) => void;
}) {
  const {
    columns,
    itemCount,
    wrap = true,
    onActivate,
    onFocusChange,
  } = options;

  const containerRef = useRef<HTMLDivElement>(null);
  const [focusedIndex, setFocusedIndex] = useState(0);

  const getFocusableElements = useCallback((): HTMLElement[] => {
    if (!containerRef.current) return [];
    const elements = containerRef.current.querySelectorAll<HTMLElement>(
      '[data-grid-item], button, [role="button"], [tabindex="0"]'
    );
    return Array.from(elements).filter(
      (el) => !el.hasAttribute("disabled") && el.offsetParent !== null
    );
  }, []);

  const focusElement = useCallback(
    (index: number) => {
      const elements = getFocusableElements();
      if (elements.length === 0) return;

      let targetIndex = index;
      if (wrap) {
        targetIndex = ((index % itemCount) + itemCount) % itemCount;
      } else {
        targetIndex = Math.max(0, Math.min(index, itemCount - 1));
      }

      const element = elements[targetIndex];
      if (element) {
        element.focus();
        setFocusedIndex(targetIndex);
        onFocusChange?.(targetIndex);
      }
    },
    [getFocusableElements, wrap, itemCount, onFocusChange]
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const elements = getFocusableElements();
      if (elements.length === 0) return;

      const currentIndex = elements.findIndex(
        (el) => el === document.activeElement
      );
      if (currentIndex === -1) return;

      const row = Math.floor(currentIndex / columns);
      const col = currentIndex % columns;
      const totalRows = Math.ceil(itemCount / columns);

      let newIndex = currentIndex;

      switch (event.key) {
        case "ArrowRight":
          event.preventDefault();
          if (col < columns - 1 && currentIndex + 1 < itemCount) {
            newIndex = currentIndex + 1;
          } else if (wrap) {
            newIndex = row * columns; // Go to start of row
          }
          break;
        case "ArrowLeft":
          event.preventDefault();
          if (col > 0) {
            newIndex = currentIndex - 1;
          } else if (wrap) {
            // Go to end of row or last item in row
            newIndex = Math.min(row * columns + columns - 1, itemCount - 1);
          }
          break;
        case "ArrowDown":
          event.preventDefault();
          if (row < totalRows - 1) {
            newIndex = Math.min(currentIndex + columns, itemCount - 1);
          } else if (wrap) {
            newIndex = col; // Go to first row, same column
          }
          break;
        case "ArrowUp":
          event.preventDefault();
          if (row > 0) {
            newIndex = currentIndex - columns;
          } else if (wrap) {
            // Go to last row, same column
            const lastRowStart = (totalRows - 1) * columns;
            newIndex = Math.min(lastRowStart + col, itemCount - 1);
          }
          break;
        case "Home":
          event.preventDefault();
          newIndex = 0;
          break;
        case "End":
          event.preventDefault();
          newIndex = itemCount - 1;
          break;
        case "Enter":
        case " ":
          event.preventDefault();
          onActivate?.(currentIndex);
          return;
      }

      if (newIndex !== currentIndex) {
        focusElement(newIndex);
      }
    },
    [getFocusableElements, columns, itemCount, wrap, focusElement, onActivate]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener("keydown", handleKeyDown);
    return () => {
      container.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleKeyDown]);

  return {
    containerRef,
    focusedIndex,
    focusElement,
    getGridItemProps: (index: number) => ({
      "data-grid-item": true,
      tabIndex: index === focusedIndex ? 0 : -1,
      "aria-selected": index === focusedIndex,
    }),
  };
}

/**
 * Hook to handle skip links for accessibility.
 * Allows users to skip repetitive navigation and jump to main content.
 *
 * @param {string} targetId - ID of the element to skip to.
 * @returns {{ onClick, onKeyDown }} Event handlers for the skip link.
 *
 * @example
 * const skipLinkProps = useSkipLink('main-content');
 * return <a {...skipLinkProps}>Skip to main content</a>;
 */
export function useSkipLink(targetId: string) {
  const handleSkip = useCallback(
    (event: React.MouseEvent | React.KeyboardEvent) => {
      event.preventDefault();
      const target = document.getElementById(targetId);
      if (target) {
        target.focus();
        target.scrollIntoView({ behavior: "smooth" });
      }
    },
    [targetId]
  );

  return {
    onClick: handleSkip,
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        handleSkip(event);
      }
    },
  };
}
