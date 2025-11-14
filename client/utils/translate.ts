export async function translatePage(targetLang: string) {
  try {
    // 1. Select all elements marked with data-i18n
    const elements = document.querySelectorAll<HTMLElement>("[data-i18n]");

    // 2. Extract their current text
    const texts = Array.from(elements).map(el => el.innerText);

    if (texts.length === 0) return; // nothing to translate

    // 3. Send texts to backend translation endpoint
    const response = await fetch("/api/translate/batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texts, targetLang }),
    });

    if (!response.ok) {
      console.error("Translation request failed:", response.statusText);
      return;
    }

    // 4. Parse JSON response
    const data: string[] = await response.json(); // backend returns array directly

    // 5. Update each element
    elements.forEach((el, i) => {
      if (data[i]) el.innerText = data[i];
    });
  } catch (err) {
    console.error("translatePage error:", err);
  }
}
