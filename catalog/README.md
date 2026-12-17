# React Native previews

`bun run catalog:sync` copies the examples, the browser document picker and the generated React Native files from the same UI checkout as `ui:sync`. Set `HULLA_UI_REGISTRY` to the generated directory of the tagged release when the repositories are in different folders. The script also adapts the Astro catalog previews and reads component imports, dependency versions and prop declarations for the install panels.

Update the MDX articles and their examples when the underlying APIs change. The two highlighter previews are site examples. Edit the remaining shared implementations upstream and refresh them here with the sync scripts.

The static route in `src/pages/examples/native.js.ts` bundles `entry.tsx` with React Native Web. The documentation loads it when a native preview enters the viewport. No sibling repository is required at build time.
