/**
 * @fileoverview Translation utilities for multi-language kiosk support.
 * Uses Google Cloud Translate API via the backend for page translations.
 * @module utils/translate
 */

import { API_BASE_URL } from "../config";

/** @constant {string} Backend translation API endpoint */
const TRANSLATE_ENDPOINT =
  `${API_BASE_URL.replace(/\/$/, "")}/api/translate/batch`;

/** @type {Map<HTMLElement, string>} Cache of original text by element */
const textCache: Map<HTMLElement, string> = new Map();
/** @type {Map<string, Map<string, string>>} Cache of translations by language and original text */
const translationCache: Map<string, Map<string, string>> = new Map();

/**
 * Gets the direct text content of an element, excluding child element text.
 * @param {HTMLElement} el - The element to extract text from.
 * @returns {string} The direct text content.
 */
function getDirectTextContent(el: HTMLElement): string {
  let text = "";
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      text += node.textContent;
    }
  }
  return text.trim();
}

/**
 * Sets the direct text content of an element while preserving child elements.
 * Only updates text nodes directly within the element.
 * @param {HTMLElement} el - The element to update.
 * @param {string} text - The new text content.
 */
function setDirectTextContent(el: HTMLElement, text: string): void {
  // Find and update only the direct text nodes, don't touch child elements
  let foundTextNode = false;
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (!foundTextNode) {
        // Replace the first text node
        node.textContent = text;
        foundTextNode = true;
      } else {
        // Remove subsequent text nodes
        el.removeChild(node);
      }
    }
  }
  // If no text node existed, create one at the beginning
  if (!foundTextNode) {
    el.insertBefore(document.createTextNode(text), el.firstChild);
  }
}

/**
 * Translates all elements marked with data-i18n attribute on the page.
 * Caches original text and translations to minimize API calls.
 * Uses the backend translate API for batch translation.
 *
 * @async
 * @param {string} targetLang - Two-letter language code (e.g., 'es', 'zh', 'vi').
 * @returns {Promise<void>}
 *
 * @example
 * // Mark elements for translation
 * <span data-i18n>Hello World</span>
 *
 * // Then call
 * await translatePage('es');
 */
export async function translatePage(targetLang: string) {
  try {
    console.log(`[translatePage] Starting translation to ${targetLang}`);

    // 1. Select all elements marked with data-i18n
    const elements = document.querySelectorAll<HTMLElement>("[data-i18n]");
    console.log(
      `[translatePage] Found ${elements.length} elements with data-i18n`
    );

    // 2. Extract or retrieve their text (use cache for English)
    const textsToTranslate: string[] = [];
    const elementsToUpdate: HTMLElement[] = [];
    const cacheForLang = translationCache.get(targetLang) ?? new Map<string, string>();

    Array.from(elements).forEach((el, index) => {
      let text = textCache.get(el);

      if (!text) {
        // Try to get direct text content first, then fall back to innerText
        text = getDirectTextContent(el);
        if (!text) {
          text = el.innerText || el.textContent || "";
        }
        // Cache the original text
        if (text && text.length > 0) {
          textCache.set(el, text);
        }
      }

      if (text && text.length > 0) {
        textsToTranslate.push(text);
        elementsToUpdate.push(el);
        if (index < 10)
          console.log(
            `[translatePage] Element ${index}: "${text.substring(0, 50)}"`
          );
      }
    });

    console.log(
      `[translatePage] Total texts to translate: ${textsToTranslate.length}`
    );

    if (textsToTranslate.length === 0) {
      console.log("[translatePage] No texts to translate, returning");
      return;
    }

    // If translating to English, just use the cache
    if (targetLang === "en") {
      console.log("[translatePage] Translating to English, using cache");
      elementsToUpdate.forEach((el, i) => {
        const cachedText = textCache.get(el);
        if (cachedText) {
          setDirectTextContent(el, cachedText);
        }
      });
      return;
    }

    // 3. Use cache where possible and build a unique list of uncached texts
    const uncachedTexts: string[] = [];
    textsToTranslate.forEach((text) => {
      if (cacheForLang.has(text)) return;
      if (!uncachedTexts.includes(text)) {
        uncachedTexts.push(text);
      }
    });

    if (uncachedTexts.length > 0) {
      console.log("[translatePage] Sending to backend for translation", { uncachedCount: uncachedTexts.length });
      const response = await fetch(TRANSLATE_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texts: uncachedTexts, targetLang }),
      });

      if (!response.ok) {
        console.error("Translation request failed:", response.statusText);
        return;
      }

      // 4. Parse JSON response
      const responseData = await response.json(); // backend returns { translations: array }
      const data: string[] = responseData.translations;
      console.log(`[translatePage] Received ${data.length} translations`);

      // Persist into cache for this language
      data.forEach((translated, idx) => {
        const original = uncachedTexts[idx];
        if (original && translated) {
          cacheForLang.set(original, translated);
        }
      });

      translationCache.set(targetLang, cacheForLang);
    }

    // 5. Update each element (using cache)
    elementsToUpdate.forEach((el, i) => {
      const original = textsToTranslate[i];
      const translated = cacheForLang.get(original);
      if (translated) {
        setDirectTextContent(el, translated);
        if (i < 10)
          console.log(
            `[translatePage] Updated ${i}: "${translated.substring(0, 50)}"`
          );
      }
    });

    console.log("[translatePage] Translation complete");
  } catch (err) {
    console.error("translatePage error:", err);
  }
}

/**
 * Get translated text for TTS. If translation is not in cache,
 * requests translation from backend and caches it.
 */
export async function getTranslatedText(text: string, targetLang: string): Promise<string> {
  // If target is English or empty text, return as-is
  if (targetLang === "en" || !text || !text.trim()) {
    return text;
  }

  // Check if we have it in cache
  const cacheForLang = translationCache.get(targetLang);
  if (cacheForLang && cacheForLang.has(text)) {
    return cacheForLang.get(text)!;
  }

  // Not in cache, request translation from backend
  try {
    console.log(`[getTranslatedText] Translating "${text}" to ${targetLang}`);
    const response = await fetch(TRANSLATE_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texts: [text], targetLang }),
    });

    if (!response.ok) {
      console.error("Translation request failed:", response.statusText);
      return text; // Return original text on error
    }

    const responseData = await response.json();
    const translations: string[] = responseData.translations;
    console.log(`[getTranslatedText] Received translation: "${translations[0]}"`);

    if (translations && translations.length > 0) {
      const translated = translations[0];

      // Cache it for future use
      const cache = translationCache.get(targetLang) ?? new Map<string, string>();
      cache.set(text, translated);
      translationCache.set(targetLang, cache);

      return translated;
    }

    return text; // Return original if no translation
  } catch (err) {
    console.error("getTranslatedText error:", err);
    return text; // Return original text on error
  }
}

/**
 * Get the current translated text from cache (synchronous).
 * If not in cache, returns original text.
 * Use this when you know the text has already been translated by translatePage.
 */
export function getCachedTranslation(text: string, targetLang: string): string {
  if (targetLang === "en" || !text) {
    return text;
  }

  const cacheForLang = translationCache.get(targetLang);
  return cacheForLang?.get(text) || text;
}
