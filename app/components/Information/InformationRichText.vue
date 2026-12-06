<script lang="ts">
import { h, type VNodeChild } from "vue";
import { NuxtLink } from "#components";

type PmMark = { type: string; attrs?: Record<string, unknown> };
type PmNode = { type: string; attrs?: Record<string, unknown>; content?: PmNode[]; marks?: PmMark[]; text?: string };

/** Elements for the TipTap nodes the API accepts (services/info/content.go); anything else renders its children. */
const NODE_TAGS: Record<string, string> = {
  paragraph: "p",
  bulletList: "ul",
  orderedList: "ol",
  listItem: "li",
  blockquote: "blockquote",
  horizontalRule: "hr",
  tableRow: "tr",
  tableHeader: "th",
  tableCell: "td",
};

const MARK_TAGS: Record<string, string> = { bold: "strong", italic: "em", strike: "s", underline: "u", code: "code" };

/** Only web and mail links; the API refuses others, this is a second line of defence. */
function safeHref(href: unknown): string | undefined {
  if (typeof href !== "string") return undefined;
  return /^(https?:\/\/|mailto:)/i.test(href.trim()) ? href.trim() : undefined;
}

function cellAttrs(attrs: Record<string, unknown> = {}) {
  const span = (value: unknown) => (typeof value === "number" && value > 1 ? value : undefined);
  return { colspan: span(attrs.colspan), rowspan: span(attrs.rowspan) };
}

export default defineComponent({
  name: "InformationRichText",
  props: {
    content: { type: Object as PropType<TipTapDoc | undefined>, default: undefined },
    /** The document's `links` map: the current title of each linked document. */
    links: { type: Object as PropType<Record<string, InfoLinkTarget>>, default: () => ({}) },
  },
  setup(props) {
    const { $localeRoute } = useNuxtApp();
    const { $ts } = useI18n();

    function text(node: PmNode): VNodeChild {
      let out: VNodeChild = node.text ?? "";
      // The first mark wraps outermost, as in ProseMirror.
      for (const mark of [...(node.marks ?? [])].reverse()) {
        if (mark.type === "link") {
          const href = safeHref(mark.attrs?.href);
          out = href ? h("a", { href, target: "_blank", rel: "noopener noreferrer nofollow" }, [out]) : out;
        } else if (MARK_TAGS[mark.type]) {
          out = h(MARK_TAGS[mark.type]!, [out]);
        }
      }
      return out;
    }

    function docLink(node: PmNode): VNodeChild {
      const id = typeof node.attrs?.id === "string" ? node.attrs.id : "";
      const target = props.links[id];
      if (!target) {
        // null: not readable by this viewer; missing: deleted. Neither reveals a title.
        return h("span", { class: "rst-doclink rst-doclink-missing", title: $ts("information.link-unavailable-hint") }, $ts("information.link-unavailable"));
      }
      return h(NuxtLink, { to: $localeRoute({ name: "information-id", params: { id } }), class: "rst-doclink" }, () => target.title);
    }

    function render(node: PmNode, key: number): VNodeChild {
      const children = () => (node.content ?? []).map(render);
      switch (node.type) {
        case "text":
          return text(node);
        case "hardBreak":
          return h("br", { key });
        case "docLink":
          return docLink(node);
        case "codeBlock":
          return h("pre", { key }, [h("code", (node.content ?? []).map((child) => child.text ?? "").join(""))]);
        case "orderedList":
          return h("ol", { key, start: typeof node.attrs?.start === "number" && node.attrs.start !== 1 ? node.attrs.start : undefined }, children());
        case "table":
          return h("div", { key, class: "overflow-x-auto" }, [h("table", [h("tbody", children())])]);
        case "tableHeader":
        case "tableCell":
          return h(NODE_TAGS[node.type]!, { key, ...cellAttrs(node.attrs) }, children());
      }
      const tag = NODE_TAGS[node.type];
      return tag ? h(tag, { key }, children()) : children();
    }

    return () => h("div", { class: "rst-prose" }, (props.content?.content as PmNode[] | undefined)?.map(render) ?? []);
  },
});
</script>
