import { useEffect } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { marked } from 'marked'
import { Bold, Italic, List, ListOrdered } from 'lucide-react'

// Convert content to HTML — handles both markdown and existing HTML
function toHtml(content) {
  if (!content) return ''
  const trimmed = content.trim()
  if (trimmed.startsWith('<')) return trimmed
  return marked(trimmed)
}

// Extract plain text from HTML (for copy button)
export function htmlToPlainText(html) {
  const div = document.createElement('div')
  div.innerHTML = html
  return div.textContent || ''
}

function ToolbarBtn({ onClick, active, title, children }) {
  return (
    <button
      onMouseDown={e => { e.preventDefault(); onClick() }}
      title={title}
      className={`flex items-center justify-center w-7 h-7 rounded text-xs font-medium transition-colors ${
        active
          ? 'bg-brand-100 text-brand-700'
          : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800'
      }`}
    >
      {children}
    </button>
  )
}

function Divider() {
  return <div className="w-px h-5 bg-gray-200 mx-0.5 self-center" />
}

export default function RichEditor({ content, onChange }) {
  const editor = useEditor({
    extensions: [StarterKit],
    content: toHtml(content),
    onUpdate: ({ editor }) => onChange?.(editor.getHTML()),
    editorProps: {
      attributes: { class: 'tiptap min-h-[460px] px-1 py-1' },
    },
  })

  // Sync when content prop changes from outside.
  // Always call setContent (emitUpdate=false prevents triggering onChange → no infinite loop).
  useEffect(() => {
    if (!editor) return
    editor.commands.setContent(toHtml(content), false)
  }, [content])  // eslint-disable-line react-hooks/exhaustive-deps

  if (!editor) return null

  return (
    <div>
      {/* Fixed toolbar */}
      <div className="flex items-center gap-0.5 pb-3 mb-3 border-b border-gray-100">
        <ToolbarBtn onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive('bold')} title="Bold">
          <Bold size={14} />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive('italic')} title="Italic">
          <Italic size={14} />
        </ToolbarBtn>
        <Divider />
        <ToolbarBtn onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} active={editor.isActive('heading', { level: 1 })} title="Heading 1">
          H1
        </ToolbarBtn>
        <ToolbarBtn onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} active={editor.isActive('heading', { level: 2 })} title="Heading 2">
          H2
        </ToolbarBtn>
        <ToolbarBtn onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} active={editor.isActive('heading', { level: 3 })} title="Heading 3">
          H3
        </ToolbarBtn>
        <Divider />
        <ToolbarBtn onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive('bulletList')} title="Bullet list">
          <List size={14} />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive('orderedList')} title="Numbered list">
          <ListOrdered size={14} />
        </ToolbarBtn>
      </div>

      <EditorContent editor={editor} />
    </div>
  )
}
