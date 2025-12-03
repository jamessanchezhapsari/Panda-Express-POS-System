import { API_BASE_URL } from "../config";

// Use absolute endpoint so production builds hit the API service, not the static site
const TRANSLATE_ENDPOINT =
  `${API_BASE_URL.replace(/\/$/, "")}/api/translate/batch`;

// Cache original text to avoid re-translating translated text
const textCache: Map<HTMLElement, string> = new Map();
// Cache translated strings per language to reduce requests and improve reliability
const translationCache: Map<string, Map<string, string>> = new Map();

// Helper to get direct text content of an element (not including children)
function getDirectTextContent(el: HTMLElement): string {
  let text = "";
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      text += node.textContent;
    }
  }
  return text.trim();
}

// Helper to set direct text content of an element (only update text nodes, preserve child elements)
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
