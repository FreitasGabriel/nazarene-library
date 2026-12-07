import type { Parent, PhrasingContent, Root, Text } from "mdast";
import { splitManualRefs } from "./manual-refs";

const SKIP = new Set(["link", "linkReference", "inlineCode", "code", "html"]);

/**
 * Plugin do remark: troca cada referência ao Manual (¶30, Artigo IX...) por
 * <span data-manual-ref="30">¶30</span>, que a página renderiza como botão.
 */
export function remarkManualRefs() {
  return (tree: Root) => walk(tree);
}

function walk(node: Parent) {
  for (let i = 0; i < node.children.length; i++) {
    const child = node.children[i];
    if (child.type === "text") {
      const parts = splitManualRefs(child.value);
      if (parts.length === 1 && typeof parts[0] === "string") continue;
      const nodes = parts.map((p): PhrasingContent =>
        typeof p === "string"
          ? ({ type: "text", value: p } satisfies Text)
          : ({
              type: "text",
              value: p.label,
              data: { hName: "span", hProperties: { dataManualRef: p.spec }, hChildren: [{ type: "text", value: p.label }] },
            } satisfies Text),
      );
      (node.children as PhrasingContent[]).splice(i, 1, ...nodes);
      i += nodes.length - 1;
    } else if ("children" in child && !SKIP.has(child.type)) {
      walk(child as Parent);
    }
  }
}
