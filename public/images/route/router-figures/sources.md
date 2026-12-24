# Figure asset provenance

Figure 6 uses recognizable monochrome brand glyphs from the locally installed [Simple Icons](https://simpleicons.org/) collection ([project repository](https://github.com/simple-icons/simple-icons)), converted to SVG paths. Marks belong to their respective owners; no endorsement is implied. Fireworks is represented by text because no verified local logo was available. No font files are distributed. The documented model relationships are linked immediately below Figure 6 in the article. Figure 9 is an original schematic, not a measured ranking.


## Figure 6 route audit — December 23, 2026

| Model | Access path | Primary documentation |
| --- | --- | --- |
| Claude Sonnet 4.6 | Claude API (active legacy model) | [Anthropic model specifications](https://platform.claude.com/docs/en/models/sonnet-4-6/overview) |
| Claude Sonnet 4.6 | Amazon Bedrock runtime | [Anthropic model specifications](https://platform.claude.com/docs/en/models/sonnet-4-6/overview) |
| GPT-6 Astra | OpenAI API | [OpenAI model documentation](https://developers.openai.com/api/docs/models/gpt-6-astra) |
| GPT-6 Astra | Amazon Bedrock | [AWS model card](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-openai-gpt-6-astra.html) |
| Amazon Ergo | Amazon Bedrock managed inference | [AWS launch announcement](https://aws.amazon.com/ru/about-aws/whats-new/2026/11/amazon-ergo-open-weight-foundation-model-amazon-bedrock/) |
| Amazon Ergo | Self-host with vLLM, using the published BF16 checkpoint | [Amazon model card and serving instructions](https://huggingface.co/Amazon-FMR/Ergo-bf16) |
| Amazon Ergo | Self-host with SGLang, using the published BF16 checkpoint | [Amazon model card and serving instructions](https://huggingface.co/Amazon-FMR/Ergo-bf16) |
| GLM-5.3 | Fireworks serverless API | [Fireworks exact model listing](https://fireworks.ai/models/fireworks/glm-5p3) |
| GLM-5.3 | Fireworks on-demand deployment | [Fireworks exact model listing](https://fireworks.ai/models/fireworks/glm-5p3) |

Amazon Ergo weights and license: [Amazon model card](https://huggingface.co/Amazon-FMR/Ergo-bf16). GLM-5.3 published weights: [Z.ai model card](https://huggingface.co/zai-org/GLM-5.3). Documentation audit only; no live inference calls. Llama paths removed to focus the illustration.

## Figure 8 — Serving branches

Original conceptual schematic; no specific managed provider/engine relationship is asserted. Engine examples: [vLLM project](https://github.com/vllm-project/vllm) and [SGLang project](https://github.com/sgl-project/sglang). Model compatibility, license permissions, and operational access must be checked for each deployment. Figure 6 audit updated separately.
