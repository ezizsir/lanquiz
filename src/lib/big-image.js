import { useEffect, useState } from "preact/hooks";

import { button, dialog, div, form, img } from "./evikit/html.js";
import { useIntl } from "./evikit/intl.js";

/** @param {{ bigImage: { alt: string, height: number, src: string, width: number } | undefined, setBigImage: (bigImage: undefined) => void }} props */
export function BigImageDialog({ bigImage, setBigImage }) {
  const intl = useIntl();
  useEffect(() => {
    if (!bigImage) {
      const dialog = /** @type {HTMLDialogElement | undefined} */ (
        document.querySelector("#big-image")
      );
      if (dialog && dialog.open) {
        dialog.close();
      }
    }
  }, [bigImage]);
  return dialog(
    { class: "modal", id: "big-image", onClose: () => setBigImage(undefined) },
    div(
      { class: "modal-box" },
      form(
        { method: "dialog" },
        button(
          {
            class: "absolute bg-base-100 btn btn-sm btn-ghost right-2 top-2"
          },
          intl.formatMessage({ id: "Close" })
        )
      ),
      bigImage
        ? img({ ...bigImage, class: "mx-auto", title: bigImage.alt })
        : undefined
    ),
    form(
      { class: "modal-backdrop", method: "dialog" },
      button(null, intl.formatMessage({ id: "Close" }))
    )
  );
}

export function useBigImage() {
  const [bigImage, setBigImage] = useState(
    /** @type {{ alt: string, height: number, src: string, width: number } | undefined} */ (
      undefined
    )
  );
  useEffect(() => {
    if (bigImage) {
      const dialog = /** @type {HTMLDialogElement | undefined} */ (
        document.querySelector("#big-image")
      );
      if (dialog && !dialog.open) {
        dialog.show();
      }
    }
  }, [bigImage]);

  return { bigImage, setBigImage };
}
