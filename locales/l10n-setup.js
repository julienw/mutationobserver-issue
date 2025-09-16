// Import this script before any file accessing document.l10n.

import { DOMLocalization } from "@fluent/dom";
import { FluentBundle, FluentResource } from "@fluent/bundle";

import enUsFtl from "./en-US/translations.ftl?raw";

document.documentElement.setAttribute("dir", "ltr");
document.documentElement.setAttribute("lang", "en-US");

// Generate bundles for each locale.
function* lazyGenerateBundles(_resourceIds) {
  const bundle = new FluentBundle("en-US");
  bundle.addResource(new FluentResource(enUsFtl));
  yield bundle;
}

const l10n = (document.l10n = new DOMLocalization(
  ["unused"],
  lazyGenerateBundles,
));

l10n.connectRoot(document.documentElement);
l10n.translateRoots();
