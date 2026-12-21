import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { escapeHtml, fillSlots, safeUrl, slideHtml, slideSlots } from "../../lib/carousel/template";

const TEMPLATE = path.join(process.cwd(), "templates", "carousel", "index.html");

async function template(): Promise<string> {
  return readFile(TEMPLATE, "utf8");
}

describe("carousel template slots (T09: fill every template slot from the draft)", () => {
  it("fills all eight slots and leaves no {{token}} behind", async () => {
    const html = slideHtml(await template(), { heading: "Heading", text: "Body" }, 0, 6);
    expect(html).not.toContain("{{");
    expect(html).toContain("<h1>Heading</h1>");
    expect(html).toContain("<p>Body</p>");
    expect(html).toContain('<div class="count">1/6</div>');
  });

  it("throws instead of shipping a template slot it has no value for", async () => {
    const slots = slideSlots({ text: "Body" }, 1, 6);
    expect(() => fillSlots('<p>{{text}}</p><span>{{caption}}</span>', slots)).toThrow(
      "carousel template has a slot the renderer cannot fill: {{caption}}",
    );
  });
});

describe("carousel slot escaping (T09: HTML-escape slot values)", () => {
  it("escapes markup and quotes in every text slot", () => {
    const slots = slideSlots(
      {
        heading: '<script>alert("x")</script>',
        text: "Tom & Jerry's <b>bold</b>",
        photo_credit: 'Photo: "A" & B',
        signoff: "TK <Ong>",
      },
      1,
      6,
    );
    expect(slots.heading).toBe("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
    expect(slots.text).toBe("Tom &amp; Jerry&#39;s &lt;b&gt;bold&lt;/b&gt;");
    expect(slots.photo_credit).toBe("Photo: &quot;A&quot; &amp; B");
    expect(slots.signoff).toBe("TK &lt;Ong&gt;");
  });

  it("escapes the five characters that matter and nothing else", () => {
    expect(escapeHtml(`<&>"'`)).toBe("&lt;&amp;&gt;&quot;&#39;");
    expect(escapeHtml("plain Singlish, lah")).toBe("plain Singlish, lah");
  });
});

describe("carousel photo URL hardening (T09: no network, no CSS breakout)", () => {
  it("keeps an http(s) or data URL so the photo block can paint", () => {
    expect(safeUrl("https://images.example.test/shop.jpg?w=1080&h=1350")).toBe(
      "https://images.example.test/shop.jpg?w=1080&h=1350",
    );
    expect(safeUrl("data:image/png;base64,iVBORw0KGgo=")).toBe("data:image/png;base64,iVBORw0KGgo=");
  });

  it("drops a URL that would close the url() or the style block", () => {
    expect(safeUrl('"); background:red; /*')).toBe("");
    expect(safeUrl('https://images.example.test/x.png");}body{background:red}')).toBe("");
    expect(safeUrl("</style><script>alert(1)</script>")).toBe("");
    expect(safeUrl("javascript:alert(1)")).toBe("");
    expect(safeUrl("file:///C:/secrets.png")).toBe("");
    expect(safeUrl("")).toBe("");
    expect(safeUrl(undefined)).toBe("");
  });

  it("leaves the character slot empty: no character drawing exists yet", async () => {
    const html = slideHtml(await template(), { text: "Body" }, 0, 6);
    expect(html).toContain('background:url("") center/contain no-repeat');
  });
});
