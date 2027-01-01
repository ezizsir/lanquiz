import classNames from "classnames";
import { div, path, svg, title } from "evikit";
import qrcode from "qrcode-generator";

/** @param {{ class?: string | undefined, text: string }} props */
export function QrCode({ class: className, text }) {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const count = qr.getModuleCount();
  const margin = 4;
  const extent = count + margin * 2;
  const modules = [];
  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) {
      if (qr.isDark(row, column)) {
        modules.push(`M${column + margin},${row + margin}h1v1h-1z`);
      }
    }
  }
  return div(
    { class: classNames("qr-frame w-full", className) },
    svg(
      {
        "aria-label": text,
        class: "block h-auto w-full",
        role: "img",
        "shape-rendering": "crispEdges",
        viewBox: `0 0 ${extent} ${extent}`,
        xmlns: "http://www.w3.org/2000/svg"
      },
      title(null, text),
      path({ d: modules.join(""), fill: "#18181b" })
    )
  );
}
