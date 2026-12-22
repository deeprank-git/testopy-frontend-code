// Rich text editor (TipTap) for CMS rich text fields and Pages. It edits
// HTML: `value` in, `onChange(html)` out ("" when empty). The backend
// sanitizes what is saved; the editor only offers what the site styles
// (.rich-content): paragraphs, H2/H3, bold, italic, lists and links.
//
// A new `value` from outside (reset, reload, "Start from current text")
// replaces the document; the editor's own changes don't, so typing never
// loses the cursor.
import { useEffect, useMemo, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Redo2,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { cleanLinkHref } from "@/lib/cms/link-href";

const EMPTY_DOC = "<p></p>";

// One shared list: a new array on every render makes TipTap think the options
// changed and re-apply them (view.updateState) on every keystroke.
const EXTENSIONS = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    codeBlock: false,
    code: false,
    horizontalRule: false,
    blockquote: false,
    strike: false,
    underline: false,
    link: {
      openOnClick: false,
      autolink: true,
      defaultProtocol: "https",
      HTMLAttributes: { rel: "noopener noreferrer", target: null },
    },
  }),
];

export function RichTextEditor({
  id,
  value,
  onChange,
  minHeight = "10rem",
  className,
}: {
  id?: string;
  value: string;
  onChange: (html: string) => void;
  minHeight?: string;
  className?: string;
}) {
  // The HTML this editor last reported, to tell its own changes from new values.
  const emitted = useRef(value);
  // Stable options (see EXTENSIONS): only the first `value` is the starting
  // content; later values arrive through the effect below.
  const [initialContent] = useState(() => value || EMPTY_DOC);
  const editorProps = useMemo(
    () => ({
      attributes: {
        ...(id ? { id } : {}),
        class: "rich-content min-h-[inherit] px-3 py-2.5 outline-none",
      },
    }),
    [id],
  );
  const editor = useEditor({
    immediatelyRender: false,
    extensions: EXTENSIONS,
    content: initialContent,
    editorProps,
    onUpdate: ({ editor }) => {
      const html = editor.isEmpty ? "" : editor.getHTML();
      emitted.current = html;
      onChange(html);
    },
  });

  useEffect(() => {
    if (!editor || value === emitted.current) return;
    emitted.current = value;
    editor.commands.setContent(value || EMPTY_DOC, { emitUpdate: false });
  }, [editor, value]);

  return (
    <div
      className={cn(
        "rounded-md border border-input bg-background shadow-xs focus-within:ring-[3px] focus-within:ring-ring/50 focus-within:border-ring",
        className,
      )}
    >
      <Toolbar editor={editor} />
      <div
        style={{ minHeight }}
        className="cursor-text"
        // Clicks on the padding around the text focus the editor; clicks in
        // the text already place the caret themselves.
        onClick={(e) => {
          if (e.target === e.currentTarget) editor?.commands.focus("end");
        }}
      >
        <EditorContent editor={editor} style={{ minHeight }} />
      </div>
    </div>
  );
}

type Tool = {
  label: string;
  icon: LucideIcon;
  active?: (e: Editor) => boolean;
  run: (e: Editor) => void;
  can?: (e: Editor) => boolean;
};

const TOOLS: (Tool | "|")[] = [
  {
    label: "Bold",
    icon: Bold,
    active: (e) => e.isActive("bold"),
    run: (e) => e.chain().focus().toggleBold().run(),
  },
  {
    label: "Italic",
    icon: Italic,
    active: (e) => e.isActive("italic"),
    run: (e) => e.chain().focus().toggleItalic().run(),
  },
  "|",
  {
    label: "Heading",
    icon: Heading2,
    active: (e) => e.isActive("heading", { level: 2 }),
    run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    label: "Sub-heading",
    icon: Heading3,
    active: (e) => e.isActive("heading", { level: 3 }),
    run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  "|",
  {
    label: "Bulleted list",
    icon: List,
    active: (e) => e.isActive("bulletList"),
    run: (e) => e.chain().focus().toggleBulletList().run(),
  },
  {
    label: "Numbered list",
    icon: ListOrdered,
    active: (e) => e.isActive("orderedList"),
    run: (e) => e.chain().focus().toggleOrderedList().run(),
  },
];

function Toolbar({ editor }: { editor: Editor | null }) {
  // Re-render the buttons when the selection or marks change.
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            active: TOOLS.map((t) => (t !== "|" && t.active ? t.active(e) : false)),
            link: e.isActive("link"),
            canUndo: e.can().undo(),
            canRedo: e.can().redo(),
          }
        : null,
  });

  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b border-input px-1.5 py-1">
      {TOOLS.map((t, i) =>
        t === "|" ? (
          <span key={i} aria-hidden className="mx-1 h-5 w-px bg-border" />
        ) : (
          <ToolButton
            key={t.label}
            label={t.label}
            icon={t.icon}
            pressed={!!state?.active[i]}
            disabled={!editor}
            onClick={() => editor && t.run(editor)}
          />
        ),
      )}
      <LinkButton editor={editor} active={!!state?.link} />
      <span aria-hidden className="mx-1 h-5 w-px bg-border" />
      <ToolButton
        label="Undo"
        icon={Undo2}
        disabled={!state?.canUndo}
        onClick={() => editor?.chain().focus().undo().run()}
      />
      <ToolButton
        label="Redo"
        icon={Redo2}
        disabled={!state?.canRedo}
        onClick={() => editor?.chain().focus().redo().run()}
      />
    </div>
  );
}

function ToolButton({
  label,
  icon: Icon,
  pressed,
  disabled,
  onClick,
}: {
  label: string;
  icon: LucideIcon;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn("h-8 w-8", pressed && "bg-accent text-accent-foreground")}
    >
      <Icon className="h-4 w-4" />
    </Button>
  );
}

function LinkButton({ editor, active }: { editor: Editor | null; active: boolean }) {
  const [open, setOpen] = useState(false);
  const [href, setHref] = useState("");
  const [error, setError] = useState(false);

  const apply = () => {
    if (!editor) return;
    const clean = cleanLinkHref(href);
    if (!clean) return setError(true);
    const chain = editor.chain().focus().extendMarkRange("link");
    // With no text selected, the link's address becomes its text.
    if (editor.state.selection.empty && !active)
      chain
        .insertContent({
          type: "text",
          text: clean,
          marks: [{ type: "link", attrs: { href: clean } }],
        })
        .run();
    else chain.setLink({ href: clean }).run();
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          setHref(editor?.getAttributes("link").href ?? "");
          setError(false);
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title="Link"
          aria-label="Link"
          aria-pressed={active}
          disabled={!editor}
          onMouseDown={(e) => e.preventDefault()}
          className={cn("h-8 w-8", active && "bg-accent text-accent-foreground")}
        >
          <Link2 className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 space-y-2" align="start">
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
        >
          <Input
            autoFocus
            value={href}
            onChange={(e) => {
              setHref(e.target.value);
              setError(false);
            }}
            placeholder="https://… or /exams"
            aria-label="Link address"
            aria-invalid={error}
          />
          <p className={cn("text-xs", error ? "text-destructive" : "text-muted-foreground")}>
            {error
              ? "Use a web address (https://…), a page on this site (/exams), mailto: or tel:."
              : "A page on this site (/exams) or a full web address."}
          </p>
          <div className="flex justify-end gap-2">
            {active && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  editor?.chain().focus().extendMarkRange("link").unsetLink().run();
                  setOpen(false);
                }}
              >
                Remove link
              </Button>
            )}
            <Button type="submit" size="sm">
              {active ? "Update" : "Add link"}
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}
