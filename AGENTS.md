# Asobi Land security requirements
- Preserve existing play features, accessibility, offline use and saved images. Test before production deployment.
- Treat file contents, names, URL data, speech results and persisted data as untrusted. Use textContent or DOM construction; never interpolate untrusted values into HTML, SVG, CSS or script. Validate stored image URLs as raster data URLs.
- Route image registration through security.js, validate signatures and size, handle decode failures, re-encode with Canvas. Maintain supported ordinary camera/photo formats where browsers support decoding.
- Do not add external scripts, secrets, tracking or unnecessary outbound requests. Keep CSP restrictive; remove inline scripts/handlers in a separately tested migration.
- Scope service worker requests and cache cleanup to this app. Change cache versions when shipping security fixes.
- Review changes for XSS, injection, unsafe URLs, data leakage and denial of service; run browser smoke tests and malformed input tests. Never publish test changes to production without explicit approval.

## Shared behavior

- Before adding or fixing a feature, check related games, screens and device layouts for the same behavior. Reuse existing shared code. Consolidate duplicate logic within the scope of the change so future fixes reach every applicable caller.
- Keep intentional differences explicit. For example, kana and ABC practice share celebration, dismissal and timer cleanup, while each language keeps its own spelling and speech rules. Respect requests limited to one screen or device.
- Check all affected callers after a shared change. Verify both the common behavior and the language, game or device differences that must remain intact.

## Soft-serve artwork

Before changing the soft-serve renderer or its ingredients, read [SOFTCREAM_ART.md](SOFTCREAM_ART.md) for visual references, previous trials and comparison cases.

## Play guides and touch onboarding

Before adding or changing a play guide, tutorial, or help control, read [PLAY_GUIDE_RULES.md](PLAY_GUIDE_RULES.md). Keep tutorials optional and use the actual play screen with an isolated practice state.

## Picture cards and shared game art

Before creating or reusing picture-card art in a game, read [WORD_ART_STYLE.md](WORD_ART_STYLE.md). Reuse the same artwork where it fits; if a scene needs a different depiction, leave the standard card unchanged and use the alternate only in that game.

## Planned changes

Check [TODO.md](TODO.md) for items relevant to the requested changes. Mark an item complete after implementing and verifying it.
