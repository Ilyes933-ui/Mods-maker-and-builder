# Mods Maker and Builder

AI-powered Minecraft creation platform for making, editing, converting, and sharing mods, shaders, skins, textures, and add-ons.

## Product roadmap

The requested next-stage capabilities are documented in the [Feature Roadmap](docs/FEATURE-ROADMAP.md). They include a visual mod editor, expanded 3D and animation tools, AI-assisted development, testing and compatibility checks, secure publishing, creator profiles, version history, and collaboration.

**Status note:** roadmap items are planned capabilities, not a statement that they are already implemented. A feature should be marked as working only after its UI, backend, validation, and end-to-end tests are complete.

## Development principles

- Support Java, Bedrock, and legacy platforms only where their actual APIs and formats permit.
- Report conversion limits instead of promising unsupported one-click conversions.
- Keep AI provider credentials on the server; never commit secrets to the repository.
- Validate and scan files before publishing or downloading community content.
