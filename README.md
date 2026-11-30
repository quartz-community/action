# Build Quartz site

A GitHub Action that builds a [Quartz](https://quartz.jzhao.xyz) site from a repository that holds only your notes. You don't need a copy of Quartz in your repository: the action checks out a Quartz release, installs your plugins and builds the site, ready to deploy to GitHub Pages.

Requires Quartz 5.4.0 or later.

## Usage

Your repository:

```
content/              your notes (or docs/)
quartz.config.yaml    your configuration (optional)
quartz.lock.json      your pinned plugins (optional)
```

With only `content/`, the site uses Quartz's default configuration, titled with your repository's name, at its GitHub Pages address.

The action reads your notes from `content/`, or from `docs/` when there is no `content/`. For notes elsewhere, set `directory`, such as `.` for an Obsidian vault at the repository root:

```yaml
- uses: quartz-community/action@v1
  with:
    directory: .
```

`.github/workflows/deploy.yml`:

```yaml
name: Deploy Quartz site to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0 # the full history, for created and modified dates
      - uses: quartz-community/action@v1

  deploy:
    needs: build
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - id: deployment
        uses: actions/deploy-pages@v5
```

Then, in your repository's settings, under **Pages**, set **Source** to **GitHub Actions**.

## Configuration

Set your configuration in the workflow, in a `quartz.config.yaml` file, or both.

### In the workflow

`configuration` takes the same YAML as `quartz.config.yaml`, on top of Quartz's defaults:

```yaml
- uses: quartz-community/action@v1
  with:
    configuration: |
      configuration:
        pageTitle: My notes
      plugins:
        - source: "@quartz-community/graph"
          enabled: false
```

### In `quartz.config.yaml`

Start it from Quartz's defaults and change only what you need:

```yaml
extends: default
configuration:
  pageTitle: My notes
  baseUrl: me.github.io/notes
plugins:
  - source: "@quartz-community/graph"
    enabled: false # turn off a default plugin
  - source: github:me/my-plugin # add one
    enabled: true
```

See [Configuration](https://quartz.jzhao.xyz/configuration) for everything `extends` can do. A full config, without `extends`, works too.

With a `quartz.config.yaml`, the `configuration` input is applied on top of it, for example to build a preview with another `baseUrl`.

### The site's address

Without a config file, `baseUrl` is your repository's GitHub Pages address (`owner.github.io/repository`). For a custom domain, set `base-url` (or `baseUrl` in your configuration):

```yaml
- uses: quartz-community/action@v1
  with:
    base-url: notes.example.com
```

## Plugins and `quartz.lock.json`

`quartz.lock.json` is optional. It pins the plugins Quartz doesn't ship (from GitHub, or from npm) to an exact commit or version, so every build uses the same plugins. Without it, the action installs each one at its latest release on every build.

To create or update it, run Quartz's plugin commands with `--config` pointing at your site, from any Quartz 5.4.0+ checkout:

```shell
npx quartz plugin install --config ../my-site/quartz.config.yaml            # pin what the config lists
npx quartz plugin install --config ../my-site/quartz.config.yaml --latest   # update the pins
```

`quartz.lock.json` is written next to `quartz.config.yaml`. Commit it.

## Favicon, images and custom styles

The action copies these from your repository over Quartz's own before building, if they exist:

- `quartz/static/`: the favicon (`icon.png`), the default social image (`og-image.png`) and other files served from `/static/`
- `quartz/styles/custom.scss`: your custom styles

## Inputs

| Input                   | Default                | Description                                                                                                                                                                       |
| ----------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `quartz-version`        | `latest`               | Quartz release to build with: `latest` (the newest 5.x release), a version such as `5.4.1`, or a tag, branch or commit of [jackyzha0/quartz](https://github.com/jackyzha0/quartz) |
| `directory`             | `content`, else `docs` | Content folder, relative to the repository root (`.` for the root itself)                                                                                                         |
| `config`                | `quartz.config.yaml`   | Config file, relative to the repository root (optional). `quartz.lock.json` is read from the same folder                                                                          |
| `configuration`         |                        | Configuration as YAML: on top of the config file, or instead of one (then it extends `default` unless it sets `extends`)                                                          |
| `base-url`              |                        | The site's address, such as `notes.example.com`. Without a config file it defaults to the repository's GitHub Pages address                                                       |
| `output`                | outside the repository | Folder the site is built into, relative to the repository root. Keep it outside the content folder                                                                                |
| `node-version`          | `24`                   | Node.js version (Quartz needs 22.22 or later)                                                                                                                                     |
| `cache`                 | `true`                 | Cache npm downloads and installed plugins between runs                                                                                                                            |
| `upload-pages-artifact` | `true`                 | Upload the site as a GitHub Pages artifact for `actions/deploy-pages`. Set to `false` to deploy it some other way                                                                 |

Pin `quartz-version` to a release (such as `5.4.1`) for builds that don't change when Quartz releases a new version.

## Outputs

| Output           | Description                                |
| ---------------- | ------------------------------------------ |
| `quartz-version` | The Quartz version the site was built with |
| `output`         | Absolute path of the built site            |

## Moving from a Quartz fork

If your site is a fork of Quartz, keep your `content/`, `quartz.config.yaml`, `quartz.lock.json`, and any changes to `quartz/static/` and `quartz/styles/custom.scss`. Other changes to Quartz's own files aren't used by the action. Any other workflow that builds the site (such as the one from Quartz's [hosting guide](https://quartz.jzhao.xyz/hosting)) can be replaced by the one above.

## Example

[`example/`](example) is a site this repository builds on every change, with a Git plugin and an npm plugin pinned in its `quartz.lock.json`.

## License

[MIT](LICENSE)
