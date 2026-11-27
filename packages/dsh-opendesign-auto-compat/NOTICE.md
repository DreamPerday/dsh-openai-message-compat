# Third-party notice and modifications

This package includes a modified copy of `@deepseek-ai/dsh-llm-pi-ai` 0.2.2-rc.5 from DeepSeek Harness, licensed under the MIT License. Copyright (c) 2026 DeepSeek. The unmodified license is included as LICENSE. Upstream package: https://github.com/deepseek-ai/deepseek-harness/tree/main/packages/llm/llm-pi-ai . Original relative source-file hashes are recorded in UPSTREAM.json.

Local changes:
- Add a pure, copy-on-write OpenAI Chat Completions payload normalizer and connect it through pi-ai's supported onPayload hook, after normal history conversion.
- Limit normalization to the configured OpenDesign HTTPS endpoint and OpenAI Chat Completions, preserving other protocol behavior.
- Keep the original adapter active in an isolated service realm, mirror its live settings into the main registry, and leave its OAuth registrations and credentials with the original adapter.
- Provide a separate bundle, source, original icon, integration tests and documentation.
- Preserve upstream credential resolution, attachment handling, attribution headers, request snapshots, streaming, cancellation, usage and replay conversion.

The original installation is not patched. This is an independently packaged compatibility adapter, not an official DeepSeek product and not an upstream bug-fix guarantee.

The icon is original geometric artwork created for this package and distributed under the same MIT license. No third-party brand logo is used.
