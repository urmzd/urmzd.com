/**
 * Remark plugin that turns `*Figure 5 — Text.*` on its own line into a caption
 * with a bold label. The Markdown stays portable for Obsidian and cross-posts.
 */
import type { RemarkPlugin } from '@astrojs/markdown-remark';
import type { Paragraph, Root } from 'mdast';
import { visit } from 'unist-util-visit';

const label = /^(Figure \d+) — /;

const remarkFigureCaptions: RemarkPlugin<[]> = () => {
  return (tree: Root) => {
    visit(tree, 'paragraph', (node: Paragraph) => {
      const [caption, ...others] = node.children;
      if (caption?.type !== 'emphasis' || others.length) return;
      const [first, ...rest] = caption.children;
      const match = first?.type === 'text' && first.value.match(label);
      if (!match) return;

      node.data = { ...node.data, hProperties: { className: ['figure-caption'] } };
      node.children = [
        { type: 'strong', children: [{ type: 'text', value: `${match[1]}.` }] },
        { type: 'text', value: ` ${first.value.slice(match[0].length)}` },
        ...rest,
      ];
    });
  };
};

export default remarkFigureCaptions;
