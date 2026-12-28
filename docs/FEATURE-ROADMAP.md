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
