# alireza-astane.github.io

Source of my personal site, **https://alireza-astane.github.io**: research, projects and long-form articles.

Plain Jekyll with no theme: hand-written layouts (`_layouts`, `_includes`), one stylesheet (`assets/css/main.css`)
and one script (`assets/js/site.js`, which includes the live sandpile on the home page).

| Where | What |
|---|---|
| `_data/projects.yml` | Featured research rows and project cards |
| `_posts/` | Articles (Markdown; `$$…$$` math, rendered with KaTeX when `math: true`) |
| `_includes/video.html`, `figure.html` | Looping video / figure embeds: `{% include video.html src="/assets/media/x/name" caption="…" %}` |
| `assets/media/<project>/` | Web-optimised media (H.264 MP4 + JPG poster) |
| `_config.yml` → `cv:` | Path of the CV PDF; leave empty to hide the download button |

```bash
bundle install
bundle exec jekyll serve --livereload   # http://localhost:4000
```

Deployed by GitHub Actions (`.github/workflows/pages-deploy.yml`) on every push to `main`.
