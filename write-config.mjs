// Chooses the config file the action builds with, writing one when the workflow sets
// `configuration` / `base-url` or the repository has no quartz.config.yaml.
// Runs in Quartz's folder (for its `yaml` package); sets the step output `path`.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const YAML = createRequire(path.join(process.cwd(), "package.json"))("yaml");
const { CONFIG, CONFIGURATION, BASE_URL, GITHUB_REPOSITORY = "" } = process.env;

const setPath = (file) =>
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `path=${file}\n`);
const fail = (title, message) => {
  console.log(`::error title=${title}::${message}`);
  process.exit(1);
};

const hasFile = fs.existsSync(CONFIG);
let inline = {};
if (CONFIGURATION?.trim()) {
  try {
    inline = YAML.parse(CONFIGURATION) ?? {};
  } catch (err) {
    fail(
      "Invalid configuration",
      `The configuration input is not valid YAML: ${err.message.split("\n")[0]}`,
    );
  }
  if (typeof inline !== "object" || Array.isArray(inline)) {
    fail(
      "Invalid configuration",
      "The configuration input must be a YAML mapping (key: value).",
    );
  }
}
const hasInline = Object.keys(inline).length > 0;

if (hasFile && "extends" in inline) {
  fail(
    "extends in configuration",
    `The configuration input is applied on top of ${path.basename(CONFIG)}: set extends in that file instead.`,
  );
}
// the file as it is
if (hasFile && !hasInline && !BASE_URL) {
  setPath(CONFIG);
  process.exit(0);
}

const layer = {
  extends: hasFile
    ? `./${path.basename(CONFIG)}`
    : (inline.extends ?? "default"),
};
Object.assign(layer, inline, { extends: layer.extends });
const configuration = (layer.configuration ??= {});
if (BASE_URL) {
  configuration.baseUrl = BASE_URL.replace(/^https?:\/\//, "").replace(
    /\/+$/,
    "",
  );
} else if (
  !hasFile &&
  !configuration.baseUrl &&
  GITHUB_REPOSITORY.includes("/")
) {
  // where GitHub Pages serves the repository (a custom domain needs base-url)
  const [owner, repo] = GITHUB_REPOSITORY.toLowerCase().split("/");
  configuration.baseUrl =
    repo === `${owner}.github.io` ? repo : `${owner}.github.io/${repo}`;
}
if (!hasFile && !configuration.pageTitle && GITHUB_REPOSITORY.includes("/")) {
  configuration.pageTitle = GITHUB_REPOSITORY.split("/")[1];
}

// next to the config, so quartz.lock.json is read from the same folder; a dotfile, so a content
// folder at the repository root doesn't publish it
const out = path.join(path.dirname(CONFIG), ".quartz-action.config.yaml");
fs.writeFileSync(
  out,
  `# Written by quartz-community/action\n${YAML.stringify(layer)}`,
);
console.log(`Using this config:\n${fs.readFileSync(out, "utf8")}`);
setPath(out);
