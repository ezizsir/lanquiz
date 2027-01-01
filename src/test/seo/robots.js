import { ok } from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("robots.txt allows crawlers to index the site", async () => {
  const robots = await readFile("static/robots.txt", "utf-8");
  ok(/^User-agent: \*$/m.test(robots));
  ok(/^Allow: \/$/m.test(robots));
  ok(!/^Disallow: \/\s*$/m.test(robots));
});

test("index.html has title, description, Open Graph and JSON-LD", async () => {
  const html = await readFile("index.html", "utf-8");
  ok(/<html lang="en"/.test(html));
  ok(/<!--app-head-->/.test(html));
  ok(/<link rel="icon"[^>]+favicon\.svg/.test(html));
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1] || "";
  ok(title.includes("classroom quiz"));
  const description =
    html.match(/<meta\s+name="description"\s+content="([^"]+)"/)?.[1] || "";
  ok(description.length > 70 && description.length < 170);
  ok(/<meta\s+name="keywords"\s+content="[^"]*classroom quiz/.test(html));
  ok(/<meta\s+name="robots"\s+content="index, follow"/.test(html));
  ok(/property="og:type"\s+content="website"/.test(html));
  ok(/property="og:site_name"\s+content="Lanquiz"/.test(html));
  ok(/property="og:title"/.test(html));
  ok(/property="og:description"/.test(html));
  ok(
    /property="og:url"\s+content="https:\/\/github\.com\/ezizsir\/lanquiz"/.test(
      html
    )
  );
  ok(
    /property="og:image"\s+content="https:\/\/raw\.githubusercontent\.com\/ezizsir\/lanquiz\/main\/docs\/screenshots\/host-lobby\.png"/.test(
      html
    )
  );
  ok(/name="twitter:card"\s+content="summary_large_image"/.test(html));
  ok(/name="twitter:image"/.test(html));
  ok(/content="#f4f4f5"\s+media="\(prefers-color-scheme: light\)"/.test(html));
  ok(/content="#0f0f11"\s+media="\(prefers-color-scheme: dark\)"/.test(html));
  const ld =
    html.match(
      /<script type="application\/ld\+json">([\s\S]+?)<\/script>/
    )?.[1] || "{}";
  const data = JSON.parse(ld);
  ok(data["@type"] == "SoftwareApplication");
  ok(data.name == "Lanquiz");
  ok(data.applicationCategory == "EducationalApplication");
  ok(/Windows/.test(data.operatingSystem));
  ok(data.offers.price == "0");
  ok(data.offers.priceCurrency == "USD");
  ok(/agpl-3.0/i.test(data.license));
  ok(/github\.com\/ezizsir\/lanquiz/.test(data.url));
  ok(/host-lobby\.png/.test(data.screenshot));
});
