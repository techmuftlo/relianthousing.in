import React, { useEffect, useRef } from "react";

interface EditorJSComponentProps {
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const EditorJSComponent: React.FC<EditorJSComponentProps> = ({
  value,
  onChange,
  placeholder = "Start writing your blog post…",
}) => {
  const editorRef = useRef<any>(null);
  const holderRef = useRef<HTMLDivElement>(null);
  const isReady = useRef(false);

  useEffect(() => {
    if (!holderRef.current || isReady.current || typeof window === "undefined") return;

    let initialData: any;
    try {
      initialData = value ? JSON.parse(value) : undefined;
    } catch {
      initialData = undefined;
    }

    let isCancelled = false;

    Promise.all([
      import("@editorjs/editorjs"),
      import("@editorjs/header"),
      import("@editorjs/list"),
      import("@editorjs/paragraph"),
      import("@editorjs/quote"),
      import("@editorjs/code"),
      import("@editorjs/inline-code"),
      import("@editorjs/delimiter"),
      import("@editorjs/embed"),
      import("@editorjs/image"),
    ]).then(
      ([
        { default: EditorJS },
        { default: Header },
        { default: List },
        { default: Paragraph },
        { default: Quote },
        { default: Code },
        { default: InlineCode },
        { default: Delimiter },
        { default: Embed },
        { default: ImageTool },
      ]) => {
        if (isCancelled || !holderRef.current) return;

        const editor = new EditorJS({
          holder: holderRef.current,
          placeholder,
          data: initialData,
          tools: {
            header: { class: Header as any, inlineToolbar: true },
            paragraph: { class: Paragraph as any, inlineToolbar: true },
            list: { class: List as any, inlineToolbar: true },
            quote: { class: Quote as any, inlineToolbar: true },
            code: Code as any,
            inlineCode: { class: InlineCode as any, shortcut: "CMD+SHIFT+M" },
            delimiter: Delimiter as any,
            embed: { class: Embed as any, config: { services: { youtube: true, twitter: true } } },
            image: {
              class: ImageTool as any,
              inlineToolbar: true,
              config: {
                uploader: {
                  async uploadByFile(file: File) {
                    const formData = new FormData();
                    formData.append("image", file);
                    const res = await fetch(
                      `${import.meta.env.VITE_API_BASE_URL || "/api"}/upload`,
                      { method: "POST", body: formData }
                    );
                    return await res.json();
                  },
                },
              },
            },
          },
          onChange: async () => {
            const outputData = await editor.save();
            onChange(JSON.stringify(outputData));
          },
        });

        editorRef.current = editor;
        isReady.current = true;
      }
    );

    return () => {
      isCancelled = true;
      if (editorRef.current && typeof editorRef.current.destroy === "function") {
        editorRef.current.destroy();
        editorRef.current = null;
        isReady.current = false;
      }
    };
  }, []);

  return (
    <div
      className="min-h-[400px] border border-zinc-200 rounded-xl bg-white px-2 py-3
                 focus-within:border-[#e63946] focus-within:ring-2 focus-within:ring-[#e63946]/10
                 transition-all duration-200 editor-js-wrapper"
      ref={holderRef}
    />
  );
};

export default EditorJSComponent;
