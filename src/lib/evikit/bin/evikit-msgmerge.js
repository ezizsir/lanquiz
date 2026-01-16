import { spawnSync } from "node:child_process";
import { existsSync, globSync, readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";

const pkg = JSON.parse(readFileSync("package.json", "utf-8"));
const ref = `po/${pkg.name}.pot`;
spawnSync(
  "xgettext",
  [
    `--copyright-holder=${pkg.author}`,
    "--from-code=UTF-8",
    "--no-location",
    `--output=${ref}`,
    `--package-name=${pkg.name}`,
    ...globSync("src/**/*.js")
  ],
  { stdio: "inherit" }
);
writeFileSync(ref, readFileSync(ref, "utf-8").replace("CHARSET", "UTF-8"));
for (const output of globSync("po/*.po")) {
  if (existsSync(output) && readFileSync(output, "utf-8").trim()) {
    spawnSync("msgmerge", ["--no-location", "--update", output, ref], {
      stdio: "inherit"
    });
  } else {
    spawnSync(
      "msginit",
      [
        `--input=${ref}`,
        `--locale=${basename(output, ".po")}.UTF-8`,
        `--output-file=${output}`
      ],
      { stdio: "inherit" }
    );
  }
}
