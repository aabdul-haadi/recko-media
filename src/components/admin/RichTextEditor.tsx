import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Image } from "@tiptap/extension-image";
import { Placeholder } from "@tiptap/extension-placeholder";
import { TextAlign } from "@tiptap/extension-text-align";
import {
  ArrowBendUpLeft as Undo,
  ArrowBendUpRight as Redo,
  TextB as Bold,
  TextItalic as Italic,
  TextUnderline as UnderlineIcon,
  Quotes as Quote,
  ListBullets as BulletList,
  ListNumbers as OrderedList,
  Link as LinkIcon,
  Image as ImageIcon,
  TextAlignLeft,
  TextAlignCenter,
  TextAlignRight,
  TextAlignJustify,
} from "@phosphor-icons/react";
import { Toggle } from "@/components/ui/toggle";
import { Button } from "@/components/ui/button";
import "@/components/ui/rich-content.css";

type Props = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
};

const HEADING_LEVELS = [1, 2, 3, 4, 5, 6] as const;
const ALIGN_OPTIONS = [
  { value: "left", label: "Align left", icon: TextAlignLeft },
  { value: "center", label: "Align center", icon: TextAlignCenter },
  { value: "right", label: "Align right", icon: TextAlignRight },
  { value: "justify", label: "Justify", icon: TextAlignJustify },
] as const;

/** Shared rich-text editor for Blog Posts and Case Studies long-form fields. Emits sanitized-on-save HTML via onChange. */
export function RichTextEditor({ value, onChange, placeholder }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: { openOnClick: false }, heading: { levels: [...HEADING_LEVELS] } }),
      Image,
      Placeholder.configure({ placeholder: placeholder ?? "Write the content here…" }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content: value,
    onUpdate: ({ editor: instance }) => onChange(instance.getHTML()),
    editorProps: {
      attributes: {
        class:
          "recko-rich-content min-h-48 rounded-b-md border border-t-0 border-input bg-background px-3 py-2 text-sm focus:outline-none",
      },
    },
  });

  if (!editor) return null;

  const setLink = () => {
    const previous = editor.getAttributes("link")["href"] as string | undefined;
    const url = window.prompt("Link URL", previous ?? "https://");
    if (url === null) return;
    if (!url) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  const addImage = () => {
    const url = window.prompt("Image URL");
    if (url) editor.chain().focus().setImage({ src: url }).run();
  };

  const activeBlock = HEADING_LEVELS.find((level) => editor.isActive("heading", { level }));
  const blockValue = activeBlock ? `h${activeBlock}` : "p";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1 rounded-t-md border border-input bg-muted/40 p-1">
        <select
          aria-label="Paragraph style"
          className="h-8 rounded-md border border-input bg-background px-2 text-xs"
          value={blockValue}
          onChange={(event) => {
            const next = event.target.value;
            if (next === "p") editor.chain().focus().setParagraph().run();
            else editor.chain().focus().toggleHeading({ level: Number(next.slice(1)) as (typeof HEADING_LEVELS)[number] }).run();
          }}
        >
          <option value="p">Paragraph</option>
          {HEADING_LEVELS.map((level) => (
            <option key={level} value={`h${level}`}>
              Heading {level}
            </option>
          ))}
        </select>
        <Toggle size="sm" pressed={editor.isActive("bold")} onPressedChange={() => editor.chain().focus().toggleBold().run()} aria-label="Bold">
          <Bold />
        </Toggle>
        <Toggle size="sm" pressed={editor.isActive("italic")} onPressedChange={() => editor.chain().focus().toggleItalic().run()} aria-label="Italic">
          <Italic />
        </Toggle>
        <Toggle size="sm" pressed={editor.isActive("underline")} onPressedChange={() => editor.chain().focus().toggleUnderline().run()} aria-label="Underline">
          <UnderlineIcon />
        </Toggle>
        {ALIGN_OPTIONS.map(({ value, label, icon: Icon }) => (
          <Toggle
            key={value}
            size="sm"
            pressed={editor.isActive({ textAlign: value })}
            onPressedChange={() => editor.chain().focus().setTextAlign(value).run()}
            aria-label={label}
          >
            <Icon />
          </Toggle>
        ))}
        <Toggle size="sm" pressed={editor.isActive("bulletList")} onPressedChange={() => editor.chain().focus().toggleBulletList().run()} aria-label="Bullet list">
          <BulletList />
        </Toggle>
        <Toggle size="sm" pressed={editor.isActive("orderedList")} onPressedChange={() => editor.chain().focus().toggleOrderedList().run()} aria-label="Numbered list">
          <OrderedList />
        </Toggle>
        <Toggle size="sm" pressed={editor.isActive("blockquote")} onPressedChange={() => editor.chain().focus().toggleBlockquote().run()} aria-label="Quote">
          <Quote />
        </Toggle>
        <Toggle size="sm" pressed={editor.isActive("link")} onPressedChange={setLink} aria-label="Link">
          <LinkIcon />
        </Toggle>
        <Button type="button" variant="ghost" size="icon" className="size-8" aria-label="Insert image" onClick={addImage}>
          <ImageIcon className="size-4" />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="size-8" aria-label="Undo" onClick={() => editor.chain().focus().undo().run()}>
          <Undo className="size-4" />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="size-8" aria-label="Redo" onClick={() => editor.chain().focus().redo().run()}>
          <Redo className="size-4" />
        </Button>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
