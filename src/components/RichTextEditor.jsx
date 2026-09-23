import { useEffect, useMemo, useRef } from 'react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { base44 } from '@/api/base44Client';

const PLACEHOLDER_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="140" height="48"><rect width="100%" height="100%" rx="8" fill="#cbd5e1"/></svg>';
const PLACEHOLDER_SRC = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(PLACEHOLDER_SVG)}`;

/**
 * Rich-text editor for question prompts. Supports inline images via:
 *  - the toolbar image button (file picker), and
 *  - clipboard paste of an image (Ctrl/Cmd+V).
 * Images upload through Core.UploadPublicFile; a gray placeholder is inserted
 * inline and swapped for the real URL once the upload resolves.
 */
export default function RichTextEditor({ value, onChange, placeholder }) {
  const quillRef = useRef(null);
  const fileRef = useRef(null);

  const insertImage = async (file) => {
    const ed = quillRef.current?.getEditor?.();
    if (!ed) return;
    const range = ed.getSelection(true) || { index: ed.getLength(), length: 0 };
    ed.insertEmbed(range.index, 'image', PLACEHOLDER_SRC);
    ed.setSelection(range.index + 1);
    try {
      const res = await base44.integrations.Core.UploadPublicFile({ file });
      const url = res?.file_url;
      if (!url) throw new Error('upload returned no url');
      const img = ed.root.querySelector('img[src^="data:"]');
      if (img) img.src = url;
    } catch {
      const img = ed.root.querySelector('img[src^="data:"]');
      if (img) img.remove();
    }
  };

  // Intercept pasted images on the editor root (capture phase, before Quill's handler).
  useEffect(() => {
    let root;
    const onPaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const it of items) {
        if (it.type.startsWith('image/')) {
          const f = it.getAsFile();
          if (f) {
            e.preventDefault();
            e.stopPropagation();
            insertImage(f);
            return;
          }
        }
      }
    };
    let tries = 0;
    const iv = setInterval(() => {
      const ed = quillRef.current?.getEditor?.();
      if (ed) {
        root = ed.root;
        root.addEventListener('paste', onPaste, true);
        clearInterval(iv);
      } else if (++tries > 30) {
        clearInterval(iv);
      }
    }, 50);
    return () => {
      clearInterval(iv);
      if (root) root.removeEventListener('paste', onPaste, true);
    };
  }, []);

  const modules = useMemo(
    () => ({
      toolbar: {
        container: [['bold', 'italic', 'underline'], ['image']],
        handlers: { image: () => fileRef.current?.click() },
      },
      clipboard: { matchVisual: false },
    }),
    []
  );

  return (
    <div className="glass-input rounded-xl px-3 pt-2 pb-1">
      <ReactQuill
        ref={quillRef}
        theme="snow"
        value={value}
        onChange={onChange}
        modules={modules}
        placeholder={placeholder || 'Type the question...'}
      />
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) insertImage(f);
        }}
      />
    </div>
  );
}