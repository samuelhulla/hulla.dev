---
name: write-hulla-docs
description: Create or refactor @hulla/* package documentation so readers understand what a feature solves, why to choose it, how it works, and how to use it safely. Use for @hulla/* MDX pages, package introductions, quickstarts, guides, concepts, integration docs, API references, navigation copy, code examples, and docs UI/content audits that must stay faithful to the real @hulla/ui catalog primitives.
---

# Write `@hulla/*` docs

Write for a developer evaluating a tool, not an implementer proving API coverage.

For `@hulla/api` work, also read
[`docs/api-documentation-style-guide.md`](../../docs/api-documentation-style-guide.md). It records
the current API-doc audit, component-use rules, adversarial review checklist, and incremental rewrite
priorities.

## Workflow

1. Read the public implementation, types, tests, and existing examples that govern the page. Never infer behavior from names alone.
2. Classify the page as introduction, quickstart, concept, task guide, integration, or reference.
3. Write the title, description, and first two paragraphs as one opening. State what the reader can do and give them a useful starting point. Each sentence must add information.
4. Decide whether the reader needs an explicit purpose cue. When it adds information, add two or three concrete `usefulFor` items to frontmatter and let the shared layout label them for the page type. Omit the cue when the title and opening already make the page's job obvious. Never repeat the items verbatim in the opening paragraph.
5. Follow the page shape in [references/editorial-model.md](references/editorial-model.md).
6. Use the smallest example that proves the page's first promise. Introduce advanced behavior only after the basic mechanism is understood.
7. Explain every example's context: where the code belongs, what must already exist, what it produces, and why the chosen API matters.
8. End with constraints, tradeoffs, or the next decision. Do not finish on an unexplained code block.
9. Verify code against the installed package and run the repository's docs checks.

## What belongs where

Start with the task the reader wants to complete. When several adapters can solve it, put the choice before installation. Use a short `PathPicker` with the same links in the Markdown export. Preserve old URLs when moving chapters.

A guide should leave the reader with a working project and a way to test an assumption. Include a realistic failure or an alternative policy and show what changes. Keep each runnable file in named fences. Consecutive fences with the same filename are joined for the project download.

Run `bun run reference:generate` after updating release versions and the archive integrity entries in `scripts/reference-lock.json`. Review missing or changed signatures with `bun run reference:check`. Keep explanations of limits and tradeoffs in authored pages. The export index comes from release declarations and CLI help.

## Writing rules

- Refer to the ecosystem as `@hulla/*` and prefer the exact package name, such as `@hulla/api` or `@hulla/ui`, whenever it is known.
- Never use “Hulla” as a standalone software noun or actor. Name the package, export, component, adapter, or command responsible for the behavior.
- Reserve lowercase `hulla` for CLI commands, and call it the `hulla` CLI when prose could be ambiguous.
- Name the action or result instead of praising the tool. Use “Use X when…” for an actual choice, not as the opening template for every page.
- Open with the main idea, not an inventory of topics. Introduce a concrete example before explaining several technical distinctions.
- Keep prerequisites in the setup section or tutorial card. Put a caveat next to the code it affects. An opening warning belongs there only when it changes whether the reader should use the page at all, such as an incompatible legacy API.
- Read the hero description and opening aloud together. Remove repeated promises, abstract lists, and sentences that only announce what the page will discuss.
- Prefer “The browser sends an HTTP request” to “Choose the transport for the boundary that call actually crosses.” Explain what happens before naming its architectural category.
- Make headings answer a reader question or mark a real stage in a workflow. Do not promote disconnected bullet points into sections.
- Explain one new idea per section. Connect it to the previous section with cause and effect.
- Keep most explanatory paragraphs to one point and two or three sentences. A longer paragraph needs one continuous causal argument; do not use paragraph length to hide a list of rules.
- Vary the page's rhythm. Follow abstract prose with a concrete call, response, diff, focused line, alert, or short list before introducing another abstraction.
- Write like a maintainer helping another developer make a decision. Use direct transitions, name tradeoffs, and say when the package is not the right tool; avoid catalog voice and repeated “X provides Y” constructions.
- Keep the first screen beginner-safe. Move plugin hooks, converter internals, metadata, and edge cases below the primary path unless the page is specifically about them.
- Give a quickstart one architecture and one boundary from start to success. Do not switch transports, clients, hosts, or composition strategies mid-guide; put alternatives in next steps after the result works.
- Remove incidental domain difficulty from introductory examples. Prefer familiar data and obvious validation such as a required title; identifiers, regexes, persistence conflicts, codecs, and multi-status branching belong only when they prove the page's main lesson.
- Scope completeness language to the example. Say “this contract has one route, so this implementation has one handler” instead of implying that one root implementation is the only application structure. Link fragments and composition as the growth path.
- Separate responsibilities explicitly: server code, generated code, client code, build configuration, and framework integration.
- Show the lifecycle of an API, not only its declaration. Pair definitions with the call, rendered result, generated artifact, or later consumer that makes the example useful.
- Prefer “show, then explain” for concepts with observable structure or state. Lead with a compact example, result, comparison, or interactive visual, then name the rule the reader just saw.
- For APIs with meaningful variants, teach them as a progression: simplest valid form, common form, composed form, then constraints.
- Say why an abstraction exists and when not to use it.
- Prefer a short table for choices, a numbered list for a sequence, and bullets for independent constraints.
- Reject a table when any cell needs a paragraph. Turn that row into a subsection, or compare fewer dimensions.
- Break a long example where the reader can try something. Keep a complete block when splitting would hide a dependency or make it hard to copy.
- When evolving an example, show the complete baseline once. Teach each later improvement with inserted and deleted lines, followed by the type, runtime, or ownership consequence of that change.
- Use code focus, inserted/deleted lines, warnings, errors, and comments to direct attention. Do not repeat the entire snippet in prose when a line state can carry the comparison.
- Never add decorative highlighting. A highlighted or focused line must answer the question introduced immediately before the block, and most of the block should not be marked.
- Use exact package names, imports, routes, file paths, and expected results.
- Avoid release-process narration, private dogfood notes, source hashes, and internal verification language in reader-facing pages.

## UI fidelity

- Compose docs UI from the installed `@hulla/ui` primitives exactly as catalog examples do.
- Use Lucide icons for controls. Original package artwork and illustrative scenes can show state changes. Do not substitute dots, letter badges, hand-drawn SVGs, or decorative glyphs when a semantic icon exists.
- Keep product-component styling in the primitive. Limit docs-local CSS to page layout, prose rhythm, and Markdown presentation.
- If docs need behavior the installed component cannot express, verify the catalog and generated source before adding an override.
- Keep code indentation at two spaces and preserve copy-ready source. Use the official language mark for known languages and Lucide for actions, files, or terminal commands.
- Render package-manager-bound commands through the shared persisted package-manager command component. Do not hard-code one package manager when equivalent Bun, npm, pnpm, and Yarn commands exist. Keep package-independent `hulla` CLI commands as ordinary terminal blocks.
- In canonical `@hulla/api` Markdown, put `<!-- docs:package-manager -->` immediately before one
  `sh` fence containing `# Bun`, `# npm`, `# pnpm`, and `# Yarn` commands in that order. The
  API docs sync preserves the readable Markdown fallback and renders the site copy with
  `DocsPackageManagerCommand`.
- Use real `@hulla/ui` components for compact lifecycle diagrams, comparisons, outcomes, and state changes when they teach a relationship more clearly than prose.
- Use restrained motion to reveal sequence, causality, or state changes. Respect reduced-motion preferences and never animate decoration that does not teach.

## Tutorial setup and callouts

For a follow-along project, add `tutorial` frontmatter with an `outcome` and
`prerequisites` (each item has `title` and an optional local `href`). The shared
layout renders the setup card; the Markdown edition preserves the same information.
Keep the outcome observable: a saved note, a printed response, or a rendered page.

Use numbered stages, exact filenames, and commands that run the finished files.
Explain whether later snippets replace or append to earlier code. Exercise success
and failure paths against the documented package version. Don't treat a runtime
pass as a substitute for checking inferred TypeScript types.

For a short pitfall or checkpoint, author a Markdown callout:

```md
> [!WARNING] Keep implementation code on the server
> A filename alone doesn't prevent a browser import. Use the framework's server-only guard.
```

`NOTE`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`, and `SUCCESS` render through
`DocsCallout`, a composition of the shared Alert parts. Links and inline code stay
clickable. The Markdown export keeps the message's kind, title, and content.
Use a warning where ignoring it changes the outcome; don't turn routine prose into
an alert. Existing directly composed Alert examples remain valid.

## Quality gate

After the title, description, and opening, the reader should know what the page helps them do and where to start. They should not have to read several paragraphs of exceptions to discover its point.

Check the rest of the page separately: examples need file locations, enough setup to run, and an observable result. Link the next concept where the reader needs it. These are page requirements, not a checklist to squeeze into the introduction.

Tutorials live in `src/content/guides` at `/guides/...`. Concept, integration, and reference pages live in `src/content/docs`. Link between them where useful, but list a page in only one sidebar area. A tutorial should build something; a documentation page should explain or answer a question.

Reject empty flavor sections, unsupported claims, duplicate intros, unexplained advanced APIs, and examples that only demonstrate syntax.
