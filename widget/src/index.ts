import { mount } from "./ui.js";

export { mount };
export type { WidgetOptions } from "./types.js";

if (typeof document !== "undefined" && document.currentScript instanceof HTMLScriptElement) {
  const script = document.currentScript;
  const container = document.createElement("div");
  container.className = "customifypro-widget-mount";
  script.insertAdjacentElement("afterend", container);
  try {
    mount(container, {
      apiBase: script.dataset.apiBase ?? "",
      apiKey: script.dataset.key ?? "",
      tenantId: script.dataset.tenant ?? "",
      productId: script.dataset.productId,
      productTitle: script.dataset.productTitle,
      brandColor: script.dataset.color,
    });
  } catch (error) {
    container.textContent = error instanceof Error ? error.message : "CustomifyPro could not load the widget.";
    container.setAttribute("role", "alert");
  }
}
