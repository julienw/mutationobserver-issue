/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at http://mozilla.org/MPL/2.0/. */

import { LitElement, html, nothing, css } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { classMap } from "lit/directives/class-map.js";

/**
 * Helper for our replacement of @query. Used with `static queries` property.
 *
 * https://github.com/lit/lit/blob/main/packages/reactive-element/src/decorators/query.ts
 */
function query(el, selector) {
  return () => el.renderRoot.querySelector(selector);
}

/**
 * Helper for our replacement of @queryAll. Used with `static queries` property.
 *
 * https://github.com/lit/lit/blob/main/packages/reactive-element/src/decorators/query-all.ts
 */
function queryAll(el, selector) {
  return () => el.renderRoot.querySelectorAll(selector);
}

const sharedStyles = {
  common: [
    css`
      h2,
      h3 {
        margin-block: 0 var(--space-small);
      }

      h4 {
        margin-block: 0;
      }

      .subtitle {
        color: var(--text-color-deemphasized);
      }

      .contextual-icon {
        /* This trick adapts the icon to dark and light mode, basically doing like
        * a context fill.*/
        background-color: currentColor;
        --webkit-mask: var(--icon-url);
        mask: var(--icon-url);
        mask-size: contain;
        mask-repeat: no-repeat;
      }

      /* Common table styles */
      table {
        border-collapse: collapse;
        width: 100%;
        table-layout: fixed;
      }

      table,
      th,
      td {
        text-align: start;
      }

      th[scope="col"] {
        border-block-end: 1px solid
          var(--header-border-color, var(--border-color));
      }

      td,
      th {
        padding: var(--cell-padding, var(--space-small));
      }
    `,
  ],
};

export const styles = sharedStyles;

/**
 * MozLitElement provides extensions to the lit-provided LitElement class.
 *
 *******
 *
 * `@query` support (define a getter for a querySelector):
 *
 * static get queries() {
 *   return {
 *     propertyName: ".aNormal .cssSelector",
 *     anotherName: { all: ".selectorFor .querySelectorAll" },
 *   };
 * }
 *
 * This example would add properties that would be written like this without
 * using `queries`:
 *
 * get propertyName() {
 *   return this.renderRoot?.querySelector(".aNormal .cssSelector");
 * }
 *
 * get anotherName() {
 *   return this.renderRoot?.querySelectorAll(".selectorFor .querySelectorAll");
 * }
 *******
 *
 * Automatic Fluent support for shadow DOM.
 *
 * Fluent requires that a shadowRoot be connected before it can use Fluent.
 * Shadow roots will get connected automatically.
 *
 *******
 *
 * Automatic Fluent support for localized Reactive Properties
 *
 * When a Reactive Property can be set by fluent, set `fluent: true` in its
 * property definition and it will automatically be added to the data-l10n-attrs
 * attribute so that fluent will allow setting the attribute.
 *
 *******
 *
 * Mapped properties support (moving a standard attribute to rendered content)
 *
 * When you want to accept a standard attribute such as accesskey, title or
 * aria-label at the component level but it should really be set on a child
 * element then you can set the `mapped: true` option in your property
 * definition and the attribute will be removed from the host when it is set.
 * Note that the attribute can not be unset once it is set.
 *
 *******
 *
 * Test helper for sending events after a change: `dispatchOnUpdateComplete`
 *
 * When some async stuff is going on and you want to wait for it in a test, you
 * can use `this.dispatchOnUpdateComplete(myEvent)` and have the test wait on
 * your event.
 *
 * The component will then wait for your reactive property change to take effect
 * and dispatch the desired event.
 *
 * Example:
 *
 * async onClick() {
 *   let response = await this.getServerResponse(this.data);
 *   // Show the response status to the user.
 *   this.responseStatus = response.status;
 *   this.dispatchOnUpdateComplete(
 *     new CustomEvent("status-shown")
 *   );
 * }
 *
 * add_task(async testButton() {
 *   let button = this.setupAndGetButton();
 *   button.click();
 *   await BrowserTestUtils.waitForEvent(button, "status-shown");
 * });
 */
export class MozLitElement extends LitElement {
  #l10nRootConnected = false;

  static styles = sharedStyles.common;

  static createProperty(attrName, options = {}) {
    const strAttrName = String(attrName);
    let domAttrName =
      typeof options.attribute === "string"
        ? options.attribute
        : options.attribute === false
          ? false
          : strAttrName.toLowerCase();
    if (options.mapped) {
      const domAttrPropertyName = `${strAttrName}Attribute`;
      if (domAttrName === false) {
        throw new Error(
          `"mapped" is true but "attribute" is false, this isn't correct.`,
        );
      }
      if (strAttrName.startsWith("aria")) {
        domAttrName = domAttrName.replace("aria", "aria-");
      }
      this.mappedAttributes ??= [];
      this.mappedAttributes.push([strAttrName, domAttrPropertyName]);
      Object.assign(options, { state: true });
      super.createProperty(domAttrPropertyName, {
        type: String,
        attribute: domAttrName,
        reflect: true,
      });
    }
    if (options.fluent) {
      if (domAttrName === false) {
        throw new Error(
          `"fluent" is true but "attribute" is false, this isn't correct.`,
        );
      }
      this.fluentProperties ??= [];
      this.fluentProperties.push(domAttrName);
    }
    return super.createProperty(attrName, options);
  }

  constructor() {
    super();
    const { queries } = this.constructor;
    if (queries) {
      for (const [selectorName, selector] of Object.entries(queries)) {
        if (typeof selector !== "string") {
          Object.defineProperty(this, selectorName, {
            get: queryAll(this, selector.all),
          });
        } else {
          Object.defineProperty(this, selectorName, {
            get: query(this, selector),
          });
        }
      }
    }
  }

  connectedCallback() {
    super.connectedCallback();
    if (
      this.renderRoot == this.shadowRoot &&
      !this.#l10nRootConnected &&
      this.#l10n
    ) {
      this.#l10n.connectRoot(this.renderRoot);
      this.#l10nRootConnected = true;

      if (this.constructor.fluentProperties?.length) {
        this.dataset.l10nAttrs = this.constructor.fluentProperties.join(",");
        if (this.dataset.l10nId) {
          this.#l10n.translateElements([this]);
        }
      }
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    if (
      this.renderRoot == this.shadowRoot &&
      this.#l10nRootConnected &&
      this.#l10n
    ) {
      this.#l10n.disconnectRoot(this.renderRoot);
      this.#l10nRootConnected = false;
    }
  }

  willUpdate(changes) {
    this.#handleMappedAttributeChange(changes);
  }

  #handleMappedAttributeChange(changes) {
    if (!this.constructor.mappedAttributes) {
      return;
    }
    for (const [attrName, domAttrName] of this.constructor.mappedAttributes) {
      if (changes.has(domAttrName)) {
        this[attrName] = this[domAttrName];
        this[domAttrName] = null;
      }
    }
  }

  get #l10n() {
    return document.l10n;
  }

  async dispatchOnUpdateComplete(event) {
    await this.updateComplete;
    this.dispatchEvent(event);
  }

  update(changedProperties) {
    super.update(changedProperties);
    if (this.#l10n) {
      this.#l10n.translateFragment(this.renderRoot);
    }
  }

  /**
   * Dispatches an event from the host element so that outside
   * listeners can react to these events
   */
  redispatchEvent(event) {
    const { bubbles, cancelable, composed, type } = event;
    const newEvent = new Event(type, {
      bubbles,
      cancelable,
      composed,
    });
    this.dispatchEvent(newEvent);
  }
}
