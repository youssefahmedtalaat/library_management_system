# Smart Library Management System — Project Documentation

This directory contains the complete LaTeX source and built PDF for the
graduation project report on the **Smart Library Management System (LMS 2026)**.

## Deliverable

- **`main.pdf`** — the compiled report (~57 pages).
- **`main.tex`** — the top-level document that assembles all chapters.

## Building

The document is built with [Tectonic](https://tectonic-typesetting.github.io/),
a self-contained XeTeX engine that downloads only the packages it needs.

```bash
# From this directory:
tectonic -X compile main.tex
```

The output is written to `main.pdf`. No system-wide TeX installation is
required, and all fonts are bundled (see below), so the build is reproducible on
any machine with Tectonic and a network connection for the first run.

> If you have a full TeX Live installation instead, the document also compiles
> with `xelatex main.tex` (run twice for references and the table of contents).

## Structure

```
documentation/
├── main.tex                  # master file
├── preamble.tex              # packages, fonts, colours, macros, custom boxes
├── frontmatter/
│   ├── titlepage.tex         # institutional cover page
│   ├── declaration.tex
│   ├── acknowledgement.tex
│   ├── abstract.tex
│   └── abbreviations.tex
├── chapters/
│   ├── ch1-introduction.tex  # background, problem, objectives, scope
│   ├── ch2-tools.tex         # languages, frameworks, services, tooling
│   ├── ch3-methodology.tex   # Scrum, sprints, backlog, requirements
│   ├── ch4-design.tex        # architecture, ERD, modules, security, design system
│   ├── ch5-implementation.tex# features with annotated screenshots
│   ├── ch6-conclusion.tex    # conclusions, lessons, future work
│   ├── appendix-a-api.tex    # REST API reference
│   ├── appendix-b-schema.tex # database schema
│   └── references.tex        # bibliography
├── figures/                  # UI screenshots used as figures (JPG)
└── fonts/                    # bundled TeX Gyre + Amiri fonts
```

## Design highlights

- **Typography.** TeX Gyre Pagella (serif body), TeX Gyre Heros (sans
  headings), TeX Gyre Cursor (monospace), and **Amiri** for Arabic — all bundled
  in `fonts/` for reproducibility.
- **Colours.** The report uses the same institutional palette as the application:
  Oxford Navy (`#1E3A5F`), Library Amber (`#B45309`), and semantic status
  colours.
- **Diagrams.** The architecture and entity–relationship diagrams are drawn in
  TikZ, so they are crisp, editable, and version-controllable.
- **RTL support.** Arabic text (e.g. نظام إدارة المكتبة الذكي) renders correctly
  via the `bidi` package and the Amiri font.

## Notes for editing

- To add a figure, drop the image in `figures/` and use the `\screenshot{file}{caption}`
  helper (single full-width) or `\screenshotpair{caption}{fileA}{subA}{fileB}{subB}`
  (two side-by-side).
- Section and figure cross-references use standard `\label`/`\ref`. Run the
  compiler twice (or let Tectonic's single pass handle it) so references resolve.
