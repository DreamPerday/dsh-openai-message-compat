# Third-party notice and modifications

This package includes a modified copy of `@deepseek-ai/dsh-llm-pi-ai` 0.2.2-rc.5 from DeepSeek Harness, licensed under the MIT License. Copyright (c) 2026 DeepSeek. The unmodified license is included as LICENSE. Upstream package: https://github.com/deepseek-ai/deepseek-harness/tree/main/packages/llm/llm-pi-ai . Original relative source-file hashes are recorded in UPSTREAM.json.

Local changes:
- Add a pure, copy-on-write OpenAI Chat Completions payload normalizer and connect it through pi-ai's supported onPayload hook, after normal history conversion.
- Require explicit openai-completions routes; do not register the installed adapter's built-in provider directory or OAuth flows.
- Use an independent plugin/settings namespace and add portable metadata, default example configuration, tests and documentation.
- Preserve upstream credential resolution, attachment handling, attribution headers, request snapshots, streaming, cancellation, usage and replay conversion.

The original installation is not patched. This is an independently packaged compatibility adapter, not an official DeepSeek product and not an upstream bug-fix guarantee.

The icon is original geometric artwork created for this package and distributed under the same MIT license. No third-party brand logo is used.
