import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, sep } from "node:path";

const configPath = "docs.json";
const config = JSON.parse(readFileSync(configPath, "utf8"));
const ruleIndex = "/lint/rules/index";
const lintTab = config.navigation.tabs.find((tab) =>
  tab.groups?.some((group) => group.pages?.includes(ruleIndex)),
);

const rulePages = readdirSync("lint/rules", { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".mdx"))
  .map((entry) => "/" + join(entry.parentPath, entry.name).split(sep).join("/").slice(0, -4))
  .filter((page) => page !== ruleIndex)
  .sort();

if (!lintTab) {
  throw new Error("Could not find the lint rules tab in docs.json");
}

// Mintlify's static export needs these pages listed even when the sidebar hides them.
lintTab.groups.push({
  group: "规则详情",
  hidden: true,
  searchable: true,
  pages: rulePages,
});
writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n");

// The Caddy image serves the export and reads redirects from _redirects.
const redirects = (config.redirects ?? []).map(({ source, destination, permanent = true }) =>
  [source, destination, permanent ? 308 : 307].join(" "),
);
writeFileSync("/tmp/bun-docs-redirects", redirects.join("\n") + "\n");
