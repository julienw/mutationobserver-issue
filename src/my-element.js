import { LitElement, css, html } from "lit";
import { range } from "lit/directives/range.js";
import { map } from "lit/directives/map.js";
import { MozLitElement } from "./lit-utils";

export class LocalizedElement extends MozLitElement {
  static properties = {
    index: { type: Number },
  };

  render() {
    return html`<div
      data-l10n-id="content"
      data-l10n-args=${JSON.stringify({ index: this.index })}
      class="row"
    ></div>`;
  }

  static styles = css`
    .row {
      height: 3rem;
      margin: 16px;
      border: #aaa;
      background: #ddd;
    }
  `;
}

export class MyElement extends MozLitElement {
  static properties = {
    countIndex: { state: true },
  };

  counts = [50, 1000, 90, 500, 1200, 6];

  constructor() {
    super();
    this.countIndex = 0;
  }

  onChangeLineCount() {
    this.countIndex++;
    if (this.countIndex >= this.counts.length) {
      this.countIndex = 0;
    }
  }

  render() {
    const count = this.counts[this.countIndex];
    const nextCount = this.counts[this.countIndex + 1] ?? this.counts[0];
    return html`
      <button @click=${this.onChangeLineCount}>
        Change line counts (Current: ${count}, next: ${nextCount})
      </button>
      ${map(
        range(count),
        (i) => html`<localized-element index=${i}></localized-element>`,
      )}
    `;
  }

  static styles = css`
    :host {
      display: block;
      width: 100%;
    }
  `;
}

window.customElements.define("my-element", MyElement);
window.customElements.define("localized-element", LocalizedElement);
