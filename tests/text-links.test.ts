import assert from "node:assert/strict";
import { test } from "node:test";
import { splitLinks } from "@/lib/text-links";

const links = (text: string) => splitLinks(text).flatMap((part) => (part.href ? [part.href] : []));

test("web addresses in a message become links, and no letter of it is lost", () => {
  const sheet = "https://docs.google.com/spreadsheets/d/1tLRHfuHa-bU6bYIt28/edit?usp=sharing";
  assert.deepEqual(splitLinks(`${sheet}\n\nye sheet ka link ha`), [{ text: sheet, href: sheet }, { text: "\n\nye sheet ka link ha" }]);
  assert.deepEqual(links("See www.example.com and http://a.co/x#y"), ["https://www.example.com", "http://a.co/x#y"]);
  const text = "Two (https://a.co/one), and https://b.co/two. Done!";
  assert.equal(splitLinks(text).map((part) => part.text).join(""), text);
});

test("the sentence's own full stops and brackets stay out of the link", () => {
  assert.deepEqual(links("Look at https://a.co/page."), ["https://a.co/page"]);
  assert.deepEqual(links("(https://a.co/page)."), ["https://a.co/page"]);
  assert.deepEqual(links("https://en.wikipedia.org/wiki/Mercury_(planet)"), ["https://en.wikipedia.org/wiki/Mercury_(planet)"]);
});

test("nothing else becomes a link", () => {
  for (const text of ["Hello", "", "javascript:alert(1)", "data:text/html,x", "<b>hi</b>", "https://", "www.", "version 1.2.3", "ali@example.com"]) {
    assert.deepEqual(links(text), [], text);
    assert.equal(splitLinks(text).map((part) => part.text).join(""), text);
  }
});
