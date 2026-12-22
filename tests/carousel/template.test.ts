import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  escapeHtml,
  fillSlots,
  photoUrl,
  slideHtml,
  slideSlots,
  type CarouselSlide,
} from "../../lib/carousel/template";

const TEMPLATE = path.join(process.cwd(), "templates", "carousel", "index.html");

function template(): Promise<string> {
  return readFile(TEMPLATE, "utf8");
}

function slide(overrides: Partial<CarouselSlide> & { text: string }): CarouselSlide {
  return { heading: "", photo_query: "", ...overrides };
}

describe("carousel template slots (T09: fill every template slot from the draft)", () => {
  it("fills all eight slots and leaves no {{token}} behind", async () => {
    const html = slideHtml(await template(), slide({ heading: "Heading", text: "Body" }), 0, 6);
    expect(html).not.toContain("{{");
    expect(html).toContain("<h1>Heading</h1>");
    expect(html).toContain("<p>Body</p>");
    expect(html).toContain('<div class="count">1/6</div>');
  });

  it("throws instead of shipping a template slot it has no value for", async () => {
    const slots = slideSlots(slide({ text: "Body" }), 1, 6);
    expect(() => fillSlots('<p>{{text}}</p><span>{{caption}}</span>', slots)).toThrow(
      "carousel template has a slot the renderer cannot fill: {{caption}}",
    );
  });

  it("fills in one pass, so braces inside slide copy stay literal", () => {
    const slots = slideSlots(slide({ text: "Ask {{anything}} and end with {{signoff}}" }), 2, 6);
    const html = fillSlots("<p>{{text}}</p><b>{{signoff}}</b>", slots);
    expect(html).toBe("<p>Ask {{anything}} and end with {{signoff}}</p><b></b>");
  });
});

describe("carousel slot escaping (T09: HTML-escape slot values)", () => {
  it("escapes markup and quotes in every text slot", () => {
    const slots = slideSlots(
      slide({
        heading: '<script>alert("x")</script>',
        text: "Tom & Jerry's <b>bold</b>",
        photo_credit: 'Photo: "A" & B',
        signoff: "TK <Ong>",
      }),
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

describe("carousel photo URL rule (T09: the renderer makes no network request)", () => {
  it("keeps an inline data:image URL so the photo block can paint", () => {
    const url = "data:image/png;base64,iVBORw0KGgo=";
    expect(photoUrl(slide({ text: "Body", photo_url: url }), 1)).toBe(url);
    expect(photoUrl(slide({ text: "Body" }), 1)).toBe("");
  });

  it("refuses a remote photo URL and names the slide", () => {
    const remote = slide({ text: "Body", photo_url: "https://images.example.test/shop.jpg" });
    expect(() => photoUrl(remote, 3)).toThrow(
      'slide 3: photo_url must be an inline "data:image/…" URL, got "https://images.example.test/shop.jpg"',
    );
  });

  it("refuses a data: URL whose characters would close url() or the style block", () => {
    for (const bad of ['data:image/png;base64,AA");}body{background:red}', "data:text/html,<h1>x</h1>"]) {
      expect(() => photoUrl(slide({ text: "Body", photo_url: bad }), 1)).toThrow("photo_url must be an inline");
    }
  });

  it("leaves the character slot empty: no character drawing exists yet", async () => {
    const html = slideHtml(await template(), slide({ text: "Body" }), 0, 6);
    expect(html).toContain('background:url("") center/contain no-repeat');
  });
});
