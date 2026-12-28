# Mods Maker and Builder — Feature Roadmap

This roadmap records the next product capabilities requested for the platform. Items below are **planned**, not claims that the features are already implemented or production-ready.

## 1. Creation and development studios

- [ ] Visual mod editor with drag-and-drop components and node-based logic.
- [ ] Expanded 3D studio for blocks, items, entities, UV textures, and animation timelines.
- [ ] AI-assisted entity workflow that can generate a model, texture, animation, and behavior draft from a written brief.
- [ ] Code editor for JSON, Java, JavaScript, properties, and supported Minecraft project files, with syntax checks and diagnostics.
- [ ] Mod testing lab with package validation, compatibility checks, and clear test reports.

## 2. AI development tools

- [ ] AI Auto Fix: diagnose project errors, propose patches, and explain each change before applying it.
- [ ] AI World Generator: create world, map, structure, and quest design drafts from prompts.
- [ ] AI Texture Generator: generate consistent texture sets and export assets in supported formats.
- [ ] AI Code Reviewer: review project files for errors, unsafe content, deprecated APIs, and platform incompatibilities.

## 3. Community and publishing

- [ ] Marketplace for publishing and discovering community content, with moderation and creator attribution.
- [ ] Version history, changelogs, compatibility labels, and rollback to earlier releases.
- [ ] Collaboration spaces with invitations, roles, and project-level permissions.
- [ ] Creator profiles with published projects, ratings, and followers.

## 4. Reliability and compatibility

- [ ] File safety scanning and upload validation before content is shared or downloaded.
- [ ] Compatibility engine for Minecraft edition, game version, loader, platform, and dependency requirements.
- [ ] Conversion reports that identify what converted, what needs manual rebuilding, and what is unsupported.

## Recommended implementation phases

### Phase A — Foundation
1. Define a shared project format and asset manifest.
2. Add file validation, error reporting, and automated tests.
3. Build a compatibility database for Java, Bedrock, and legacy platforms.
4. Add clear capability labels: Working, Experimental, Planned, and Unsupported.

### Phase B — Creator productivity
1. Improve the visual editor and 3D model/animation pipeline.
2. Add code diagnostics and AI-assisted review/fixes.
3. Add export validators and reproducible project builds.

### Phase C — Community
1. Add creator profiles and versioned publishing.
2. Add moderation, reporting, and security review.
3. Add collaboration and project permissions.

## Important technical constraints

- Java mods and Bedrock add-ons use different runtimes, APIs, packaging, and behavior systems. Conversion cannot be guaranteed by renaming or repackaging files.
- A converter must inspect source contents, map supported features, report unsupported behavior, and require manual reconstruction where no equivalent exists.
- AI provider integrations require valid server-side API credentials. Never expose provider secrets in browser code or commit them to Git.
- Marketplace downloads should be scanned, attributed, versioned, and checked against licensing and platform rules.
- A feature should only be marked Working after automated checks and a real end-to-end test.

## Acceptance criteria

A feature is ready to be marked Working only when:
- Its UI action performs the advertised operation.
- Inputs are validated and failures produce useful messages.
- Outputs are downloadable or saved as documented.
- Supported editions and versions are stated accurately.
- Automated tests and a manual end-to-end test pass.


## 5. Creator features inspired by the three reference apps

These are original product requirements inspired by publicly listed capabilities of Addon Studio, MC Mod Maker, and MC Skin Maker 3D. Do not copy their branding, artwork, or proprietary assets.

### Bedrock Add-on Studio
- [ ] Import and inspect existing .mcaddon and .mcpack projects, then edit and re-export them.
- [ ] Visual editors for entities, blocks, items, recipes, loot tables, structures, particles, biomes, dimensions, and functional machines.
- [ ] Entity configuration for health, movement, behaviors, spawn rules, interactions, sounds, animations, loot, and visual effects.
- [ ] Texture atlas management, batch PNG import, pack icons, and custom sound preview.
- [ ] Entity geometry, animation, render-controller, and Blockbench-compatible asset workflows.
- [ ] Visual .mcfunction builder with templates, autocomplete, diagnostics, and safe quick fixes.
- [ ] JavaScript Script API workspace with API/version compatibility checks.
- [ ] UI Studio for forms, HUD elements, container screens, themes, and advanced JSON UI.
- [ ] Localization manager for names and translations.
- [ ] Pre-export validation for manifests, UUIDs, namespaces, versions, dependencies, missing files, and broken asset references.
- [ ] Content Log import and diagnostics for in-game warnings and errors.
- [ ] Project history, undo, backups, version migration, and conflict-aware merge.

### Mod and structure maker
- [ ] Guided creation wizards with editable templates for entities, items, blocks, buildings, structures, and gameplay objectives.
- [ ] 3D structure builder for rooms, towers, dungeons, doors, windows, stairs, and containers.
- [ ] Recipe editor for shaped, shapeless, and furnace recipes, with conflict detection.
- [ ] Project progress view showing configured assets, validation results, and incomplete steps.
- [ ] Combine multiple compatible assets into one validated .mcaddon export.

### 3D skin creator
- [ ] True 64x64 skin layout editor with live 3D preview.
- [ ] Pixel tools: brush, fill, eraser, color picker, shading, mirror, zoom, and undo.
- [ ] AI skin generation from a text description, followed by manual editing.
- [ ] Dress-up layer editor for clothing, capes, wings, shoes, hats, and recoloring.
- [ ] Import an existing skin image and edit it.
- [ ] Community skin gallery and shareable creator pages.
- [ ] Export the appropriate supported format for Bedrock and Java, with clear platform-specific instructions.

### Implementation notes
- [ ] Keep these features integrated into the existing workbench instead of creating disconnected duplicate tools.
- [ ] Reuse shared project storage, asset management, localization, validation, and export services.
- [ ] Clearly label each capability as Working, Experimental, Planned, or Unsupported.
- [ ] Do not claim direct in-game installation from a website unless the browser, device, and Minecraft import flow actually support it.
- [ ] AI generation requires a configured server-side provider; provide a useful manual editor when AI is unavailable.


## 6. Popular Skins app — skin discovery, editing, wardrobe, and community

This section is based on the uploaded Android package metadata and its bundled app resources. It describes feature requirements for an original MMB implementation; it does not copy the app's code, skin images, branding, or proprietary content.

### Skin discovery and browsing
- [ ] Trending and popular skins feed.
- [ ] Browse skins by categories and tags.
- [ ] Search skins and creators.
- [ ] Skin detail page with author attribution, preview, and related skins.
- [ ] Favorite skins and a personal saved-skins collection.
- [ ] Recently viewed skins and curated collections.

### Skin editor and 3D preview
- [ ] Import an existing skin image from the device.
- [ ] Edit the skin on a pixel canvas with color palette, brush, eraser, fill, undo, and redo.
- [ ] Live 3D character preview with rotate, zoom, and fullscreen modes.
- [ ] Support classic/wide and slim character model variants where the skin format supports them.
- [ ] Save editable skin projects and export standard skin PNG files.
- [ ] Validate image dimensions and skin layout before export.

### Wardrobe and outfit customization
- [ ] Layered wardrobe with separate slots for tops, bottoms, shoes, headwear, and accessories.
- [ ] Mix and match clothing and accessory layers on a live 3D character preview.
- [ ] Toggle individual wardrobe items on and off.
- [ ] Color adjustment tools for supported wardrobe layers, including hue/brightness controls and reset.
- [ ] Save, rename, duplicate, and restore outfit presets.
- [ ] Export a composed result as a compatible skin where technically possible; clearly explain when an accessory cannot be represented in a standard skin texture.

### Creator community
- [ ] Creator profiles and public skin galleries.
- [ ] Publish a skin with title, description, tags, and source attribution.
- [ ] Follow creators and view a personalized feed.
- [ ] Community posts and skin showcases.
- [ ] Likes, comments, notifications, and private inbox with reporting and moderation controls.
- [ ] Credit original creators when a skin is remixed or edited from a community post.

### Minecraft export and account library
- [ ] Export individual skin PNG files.
- [ ] Generate Bedrock skin-pack packages with manifest and metadata when all required fields are present.
- [ ] Provide Java skin download and clear instructions for applying it through supported Minecraft account/profile workflows.
- [ ] Keep local drafts and cloud-saved skins separate, with clear sync status and recovery options.

### Implementation and rights safeguards
- [ ] Use original or properly licensed sample wardrobe assets; do not extract or redistribute the uploaded app's bundled clothing images.
- [ ] Make community uploads subject to moderation, file validation, creator attribution, and takedown/report workflows.
- [ ] Do not promise that every wardrobe accessory can be baked into a standard Minecraft skin; validate the output and explain limitations.
- [ ] Mark features Working only after real import, edit, save, preview, and export tests pass.


## 7. Skin pack and cape creation tools

- [x] Build a Bedrock skin-pack ZIP exporter that creates a .mcpack with manifest.json, skins.json, localized names, and selected 64x64 PNG skins from the local library.
- [x] Add a separate 64x32 cape texture drawing/import/export canvas.
- [ ] Add per-skin Steve/Alex model selection in the pack builder.
- [ ] Add full skin-pack validation and test imports on supported Minecraft Bedrock versions.
- [ ] Add cloud storage and account synchronization for packs and cape designs.
- [ ] Add cape preview mapping and format presets for external creator workflows.

**Compatibility note:** the standard custom Bedrock skin-pack schema documents skin textures and player geometry, but does not provide a supported custom wearable-cape field. MMB therefore exports cape artwork as a separate PNG and does not claim it is wearable in-game through an ordinary skin pack.
