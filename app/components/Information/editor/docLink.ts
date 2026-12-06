import { mergeAttributes, Node, VueNodeViewRenderer, VueRenderer } from "@tiptap/vue-3";
import { PluginKey } from "@tiptap/pm/state";
import Suggestion, { type SuggestionKeyDownProps, type SuggestionProps } from "@tiptap/suggestion";
import InformationDocLinkView from "./InformationDocLinkView.vue";
import InformationDocLinkList from "./InformationDocLinkList.vue";

export type DocLinkOption = { id: string; title: string; category: InfoCategory };

export type DocLinkOptions = {
  /** The current title of a linked document; null or undefined: unavailable. Read reactively by the node view. */
  resolve: (id: string) => InfoLinkTarget | undefined;
  /** Documents matching what was typed after `[`. */
  search: (query: string) => Promise<DocLinkOption[]>;
  /** Called when a document is picked, so `resolve` knows its title. */
  onPick: (option: DocLinkOption) => void;
};

const docLinkSuggestionKey = new PluginKey("docLinkSuggestion");

/**
 * A link to another information document, stored by ID: `{ type: "docLink", attrs: { id } }`. The title
 * is looked up when shown, so renaming a document updates every link. Typing `[` opens a document picker.
 */
export const DocLink = Node.create<DocLinkOptions>({
  name: "docLink",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  draggable: false,

  addOptions() {
    return { resolve: () => undefined, search: async () => [], onPick: () => {} };
  },

  addAttributes() {
    return {
      id: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-doc-id"),
        renderHTML: (attributes) => ({ "data-doc-id": attributes.id }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "span[data-doc-link]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes({ "data-doc-link": "" }, HTMLAttributes)];
  },

  renderText({ node }) {
    return `[${this.options.resolve(node.attrs.id)?.title ?? "…"}]`;
  },

  addNodeView() {
    return VueNodeViewRenderer(InformationDocLinkView);
  },

  addProseMirrorPlugins() {
    const options = this.options;
    return [
      Suggestion<DocLinkOption, DocLinkOption>({
        editor: this.editor,
        pluginKey: docLinkSuggestionKey,
        char: "[",
        allowSpaces: true,
        debounce: 150,
        items: ({ query }) => options.search(query),
        command: ({ editor, range, props }) => {
          options.onPick(props);
          editor
            .chain()
            .focus()
            .insertContentAt(range, [
              { type: "docLink", attrs: { id: props.id } },
              { type: "text", text: " " },
            ])
            .run();
        },
        render: () => {
          let component: VueRenderer | null = null;
          let unmount: (() => void) | null = null;
          return {
            onStart: (props: SuggestionProps<DocLinkOption, DocLinkOption>) => {
              component = new VueRenderer(InformationDocLinkList, { props, editor: props.editor });
              if (component.element) unmount = props.mount(component.element as HTMLElement);
            },
            onUpdate: (props: SuggestionProps<DocLinkOption, DocLinkOption>) => component?.updateProps(props),
            onKeyDown: (props: SuggestionKeyDownProps) => {
              if (props.event.key === "Escape") return false;
              return component?.ref?.onKeyDown?.(props.event) ?? false;
            },
            onExit: () => {
              unmount?.();
              component?.destroy();
              component = null;
              unmount = null;
            },
          };
        },
      }),
    ];
  },
});
