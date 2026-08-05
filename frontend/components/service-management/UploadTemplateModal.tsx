'use client';
import {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import {
  X,
  Upload,
  FileText,
  Loader2,
  Code,
  Copy,
  Check,
  Info,
  Edit3,
  Plus,
  Trash2,
  ChevronDown,
  ChevronRight,
  Repeat,
  GripVertical,
  Eye,
  Save,
  MousePointerClick,
  Sparkles,
  Bold,
  Italic,
  Underline,
  Type,
  AlignCenter,
  AlignJustify,
  Pilcrow,
  LayoutGrid,
  Pencil,
  AlignLeft,
} from 'lucide-react';
import type { ServiceType } from '@/services/service-types.service';
import {
  getTemplateVariables,
  type TemplateVariable,
} from '@/services/document-generator.service';
import FormDesigner, {
  type UserInputFieldDef,
  generateFieldId,
  autoFieldFromKey,
} from '@/components/service-management/FormDesigner';

// =====================
// Constants
// =====================
const DOCX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

// =====================
// Types
// =====================
interface LoopGroup {
  key: string;
  label: string;
  description: string;
  loopSyntax?: string;
  variables: TemplateVariable[];
}

interface UploadTemplateModalProps {
  open: boolean;
  serviceType: ServiceType | null;
  onClose: () => void;
  onSubmit: (data: {
    service_type_id: string;
    template_name: string;
    template_code: string;
    is_default: boolean;
    requires_user_input?: boolean;
    user_input_fields?: UserInputFieldDef[];
    file: File;
  }) => Promise<void>;
}

// =====================
// Source config
// =====================
const sourceConfig: Record<string, { label: string; color: string; bg: string; border: string }> = {
  employee: { label: 'Employee', color: '#1d4ed8', bg: '#dbeafe', border: '#93c5fd' },
  organization: { label: 'Organization', color: '#7c3aed', bg: '#ede9fe', border: '#c4b5fd' },
  document: { label: 'Document', color: '#059669', bg: '#dcfce7', border: '#86efac' },
  computed: { label: 'Computed', color: '#d97706', bg: '#fef3c7', border: '#fcd34d' },
  compensation: { label: 'Compensation', color: '#dc2626', bg: '#fee2e2', border: '#fca5a5' },
  position_history: { label: 'Position History', color: '#0891b2', bg: '#cffafe', border: '#67e8f9' },
  user_input: { label: 'User Input', color: '#4338ca', bg: '#e0e7ff', border: '#a5b4fc' },
};

// =====================
// Extract {{variables}} from DOCX
// =====================
async function extractVariablesFromDocx(file: File, knownKeys: string[]): Promise<{ systemVars: string[]; userInputVars: string[] }> {
  try {
    const PizZip = (await import('pizzip')).default;
    const buffer = await file.arrayBuffer();
    const zip = new PizZip(buffer);
    const docXml = zip.files['word/document.xml'];
    if (!docXml) return { systemVars: [], userInputVars: [] };
    const content = docXml.asText();
    const pattern = /\{\{([a-zA-Z_][a-zA-Z0-9_]*)\}\}/g;
    const found = new Set<string>();
    let match;
    while ((match = pattern.exec(content)) !== null) found.add(match[1]);
    const systemVars: string[] = [];
    const userInputVars: string[] = [];
    found.forEach((key) => { if (knownKeys.includes(key)) systemVars.push(key); else userInputVars.push(key); });
    return { systemVars, userInputVars };
  } catch { return { systemVars: [], userInputVars: [] }; }
}

// =====================
// Cross-browser caret range from point
// =====================
function getCaretRangeFromPoint(x: number, y: number): Range | null {
  const doc = document as Document & {
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
  };
  if (typeof doc.caretRangeFromPoint === 'function') return doc.caretRangeFromPoint(x, y);
  if (typeof doc.caretPositionFromPoint === 'function') {
    const pos = doc.caretPositionFromPoint(x, y);
    if (pos?.offsetNode) { const range = document.createRange(); range.setStart(pos.offsetNode, pos.offset); range.collapse(true); return range; }
  }
  const sel = document.getSelection();
  if (sel && sel.rangeCount > 0) return sel.getRangeAt(0);
  return null;
}

// =====================
// Variable chip in editor
// =====================
function createVariableSpan(tag: string, source?: string): HTMLSpanElement {
  const span = document.createElement('span');
  const cfg = source ? sourceConfig[source] : null;
  span.style.cssText = `background-color:${cfg?.bg || '#dbeafe'};color:${cfg?.color || '#1d4ed8'};padding:2px 6px;border-radius:4px;font-family:monospace;font-size:12px;font-weight:700;border:1px solid ${cfg?.border || '#93c5fd'};display:inline;white-space:nowrap;cursor:default;`;
  span.textContent = tag;
  span.setAttribute('data-variable', tag);
  span.contentEditable = 'false';
  return span;
}

// =====================
// User Input Field Builder (inline quick editor)
// =====================
function UserInputFieldBuilder({ fields, onChange, detectedKeys = [], onOpenDesigner }: {
  fields: UserInputFieldDef[]; onChange: (fields: UserInputFieldDef[]) => void; detectedKeys?: string[]; onOpenDesigner?: () => void;
}) {
  const addField = () => {
    onChange([...fields, { id: generateFieldId(), key: `field_${Date.now()}`, label: 'New Field', type: 'text', required: false, placeholder: '', width: 'full', order: fields.length }]);
  };
  const updateField = (idx: number, patch: Partial<UserInputFieldDef>) => { onChange(fields.map((f, i) => i === idx ? { ...f, ...patch } : f)); };
  const removeField = (idx: number) => { onChange(fields.filter((_, i) => i !== idx)); };

  const iStyle: React.CSSProperties = { border: '1px solid #d1d5db', borderRadius: '6px', padding: '6px 8px', fontSize: '12px', color: '#1f2937', outline: 'none', backgroundColor: '#ffffff', width: '100%', boxSizing: 'border-box' };

  return (
    <div>
      {detectedKeys.length > 0 && (
        <div style={{ backgroundColor: '#ecfdf5', border: '1px solid #6ee7b7', borderRadius: '8px', padding: '10px 12px', marginBottom: '12px', display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
          <Sparkles size={14} style={{ color: '#059669', flexShrink: 0, marginTop: '2px' }} />
          <div>
            <p style={{ margin: 0, fontSize: '11px', fontWeight: '700', color: '#065f46' }}>
              Auto-detected from DOCX:{' '}
              {detectedKeys.map((key) => <code key={key} style={{ backgroundColor: '#d1fae5', padding: '0 4px', borderRadius: '3px', marginLeft: '4px', fontSize: '10px', color: '#065f46' }}>{`{{${key}}}`}</code>)}
            </p>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
        <p style={{ margin: 0, fontSize: '12px', fontWeight: '700', color: '#4338ca' }}>User Input Fields ({fields.length})</p>
        <div style={{ display: 'flex', gap: '6px' }}>
          {fields.length > 0 && onOpenDesigner && (
            <button type="button" onClick={onOpenDesigner} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '5px 10px', borderRadius: '6px', backgroundColor: '#059669', color: '#ffffff', fontSize: '11px', fontWeight: '700', border: 'none', cursor: 'pointer' }}>
              <LayoutGrid size={11} /> Design Form
            </button>
          )}
          <button type="button" onClick={addField} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '5px 10px', borderRadius: '6px', backgroundColor: '#4338ca', color: '#ffffff', fontSize: '11px', fontWeight: '700', border: 'none', cursor: 'pointer' }}>
            <Plus size={11} /> Add Field
          </button>
        </div>
      </div>

      {fields.length === 0 && (
        <div style={{ padding: '16px', textAlign: 'center', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px dashed #cbd5e1' }}>
          <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>No user input fields defined. Click &quot;Add Field&quot; or upload a DOCX with custom variables.</p>
        </div>
      )}

      {fields.map((field, idx) => {
        const isDetected = detectedKeys.includes(field.key);
        return (
          <div key={field.id || idx} style={{ border: `1px solid ${isDetected ? '#6ee7b7' : '#a5b4fc'}`, borderRadius: '8px', padding: '12px', marginBottom: '8px', backgroundColor: isDetected ? '#f0fdf4' : '#f5f3ff' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <GripVertical size={12} style={{ color: '#94a3b8' }} />
                <code style={{ fontSize: '11px', color: '#4338ca', fontWeight: '700' }}>{`{{${field.key}}}`}</code>
                {isDetected && <span style={{ fontSize: '9px', fontWeight: '700', color: '#059669', backgroundColor: '#d1fae5', padding: '1px 5px', borderRadius: '3px' }}>Auto-detected</span>}
              </div>
              <button type="button" onClick={() => removeField(idx)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '22px', height: '22px', borderRadius: '4px', border: 'none', backgroundColor: '#fee2e2', cursor: 'pointer' }}>
                <Trash2 size={11} style={{ color: '#dc2626' }} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div><label style={{ fontSize: '10px', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Variable Key</label><input style={iStyle} value={field.key} onChange={(e) => updateField(idx, { key: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_') })} placeholder="variable_key" /></div>
              <div><label style={{ fontSize: '10px', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Label</label><input style={iStyle} value={field.label} onChange={(e) => updateField(idx, { label: e.target.value })} placeholder="Field Label" /></div>
              <div><label style={{ fontSize: '10px', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Type</label><select style={iStyle} value={field.type} onChange={(e) => updateField(idx, { type: e.target.value as UserInputFieldDef['type'] })}><option value="text">Text</option><option value="textarea">Textarea</option><option value="date">Date</option><option value="number">Number</option><option value="select">Select/Dropdown</option><option value="email">Email</option><option value="phone">Phone</option></select></div>
              <div><label style={{ fontSize: '10px', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Placeholder</label><input style={iStyle} value={field.placeholder || ''} onChange={(e) => updateField(idx, { placeholder: e.target.value })} placeholder="Hint text..." /></div>
            </div>
            <div style={{ marginTop: '8px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#475569', cursor: 'pointer' }}>
                <input type="checkbox" checked={field.required} onChange={(e) => updateField(idx, { required: e.target.checked })} style={{ width: '13px', height: '13px' }} /> Required
              </label>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// =====================
// DOCX Preview Editor
// =====================
function DocxPreviewEditor({ file, onFileModified, fileKey }: { file: File; onFileModified: (file: File) => void; fileKey: string }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [docBuffer, setDocBuffer] = useState<ArrayBuffer | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [dragOverPreview, setDragOverPreview] = useState(false);
  const [initialHtml, setInitialHtml] = useState('');
  const [htmlLoaded, setHtmlLoaded] = useState(false);
  const [selectedFont, setSelectedFont] = useState('Aptos');
  const [selectedFontSize, setSelectedFontSize] = useState('11');
  const [showParagraphMarks, setShowParagraphMarks] = useState(false);

  const editorRef = useRef<HTMLDivElement>(null);
  const editModeRef = useRef(false);
  const hasChangesRef = useRef(false);
  const savedRangeRef = useRef<Range | null>(null);
  const paraMarksStyleIdRef = useRef<string>(`para-marks-style-${Math.random().toString(36).slice(2, 9)}`);

  useEffect(() => { editModeRef.current = editMode; }, [editMode]);
  useEffect(() => { hasChangesRef.current = hasChanges; }, [hasChanges]);

  const saveSelection = useCallback(() => {
    const editor = editorRef.current; const selection = window.getSelection();
    if (!editor || !selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    if (editor.contains(range.commonAncestorContainer)) savedRangeRef.current = range.cloneRange();
  }, []);

  const restoreSelection = useCallback((): Range | null => {
    const editor = editorRef.current; const selection = window.getSelection();
    if (!editor || !selection) return null;
    let range = savedRangeRef.current;
    if (!range || !editor.contains(range.commonAncestorContainer)) { range = document.createRange(); range.selectNodeContents(editor); range.collapse(false); savedRangeRef.current = range.cloneRange(); }
    selection.removeAllRanges(); selection.addRange(range); return range;
  }, []);

  const markChanged = useCallback(() => { if (!hasChangesRef.current) setHasChanges(true); }, []);

  const placeCaretInNode = useCallback((node: Node, atEnd = true) => {
    const range = document.createRange();
    if (node.nodeType === Node.TEXT_NODE) range.setStart(node, atEnd ? node.textContent?.length || 0 : 0);
    else { range.selectNodeContents(node); range.collapse(!atEnd); }
    const selection = window.getSelection(); selection?.removeAllRanges(); selection?.addRange(range); savedRangeRef.current = range.cloneRange();
  }, []);

  const getClosestBlock = useCallback((): HTMLElement | null => {
    const editor = editorRef.current; const selection = window.getSelection();
    if (!editor || !selection || selection.rangeCount === 0) return null;
    let node: Node | null = selection.getRangeAt(0).startContainer;
    if (node.nodeType === Node.TEXT_NODE) node = node.parentNode;
    while (node && node !== editor) { if (node instanceof HTMLElement) { const tag = node.tagName.toLowerCase(); if (['p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'blockquote'].includes(tag)) return node; } node = node.parentNode; }
    return null;
  }, []);

  const runNativeCommand = useCallback((command: string, value?: string) => {
    if (!editModeRef.current || !editorRef.current) return;
    const editor = editorRef.current; editor.focus();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) { const r = sel.getRangeAt(0); if (editor.contains(r.commonAncestorContainer)) savedRangeRef.current = r.cloneRange(); }
    restoreSelection();
    try { document.execCommand('styleWithCSS', false, 'true'); } catch { }
    setTimeout(() => { try { document.execCommand(command, false, value); } catch (e) { console.warn('execCommand failed', command, e); } saveSelection(); markChanged(); }, 0);
  }, [markChanged, restoreSelection, saveSelection]);

  const setAlignment = useCallback((alignment: 'center' | 'justify') => {
    if (!editModeRef.current || !editorRef.current) return;
    const editor = editorRef.current; editor.focus();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) { const r = sel.getRangeAt(0); if (editor.contains(r.commonAncestorContainer)) savedRangeRef.current = r.cloneRange(); }
    restoreSelection(); const block = getClosestBlock();
    setTimeout(() => { if (block) { block.style.textAlign = alignment; placeCaretInNode(block, true); } else { document.execCommand(alignment === 'justify' ? 'justifyFull' : 'justifyCenter', false); } saveSelection(); markChanged(); }, 0);
  }, [getClosestBlock, markChanged, placeCaretInNode, restoreSelection, saveSelection]);

  const applyFontFamily = useCallback((font: string) => {
    if (!editModeRef.current || !editorRef.current) return;
    editorRef.current.focus(); restoreSelection();
    const sel = window.getSelection(); if (!sel || sel.rangeCount === 0) return;
    setSelectedFont(font);
    setTimeout(() => {
      const liveSel = window.getSelection(); if (!liveSel || liveSel.rangeCount === 0) return;
      const range = liveSel.getRangeAt(0);
      if (range.collapsed) { const block = getClosestBlock(); if (block) block.style.fontFamily = font; saveSelection(); markChanged(); return; }
      const wrapper = document.createElement('span'); wrapper.style.fontFamily = font;
      try { wrapper.appendChild(range.extractContents()); range.insertNode(wrapper); } catch {
        const textNodes: Text[] = []; const walker = document.createTreeWalker(range.commonAncestorContainer, NodeFilter.SHOW_TEXT, { acceptNode: (node) => range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
        let n: Node | null = walker.nextNode(); while (n) { textNodes.push(n as Text); n = walker.nextNode(); }
        textNodes.forEach((tn) => { if (tn.parentElement && tn.parentElement.style.fontFamily !== font) tn.parentElement.style.fontFamily = font; });
      }
      const newRange = document.createRange(); newRange.setStartAfter(wrapper); newRange.collapse(true); liveSel.removeAllRanges(); liveSel.addRange(newRange); savedRangeRef.current = newRange.cloneRange(); markChanged();
    }, 0);
  }, [getClosestBlock, markChanged, restoreSelection, saveSelection]);

  const applyFontSize = useCallback((sizePx: string) => {
    if (!editModeRef.current || !editorRef.current) return;
    editorRef.current.focus(); restoreSelection();
    const sel = window.getSelection(); if (!sel || sel.rangeCount === 0) return;
    setSelectedFontSize(sizePx);
    setTimeout(() => {
      const liveSel = window.getSelection(); if (!liveSel || liveSel.rangeCount === 0) return;
      const range = liveSel.getRangeAt(0);
      if (range.collapsed) { const block = getClosestBlock(); if (block) block.style.fontSize = `${sizePx}pt`; saveSelection(); markChanged(); return; }
      const textNodes: Text[] = []; const walker = document.createTreeWalker(range.commonAncestorContainer, NodeFilter.SHOW_TEXT, { acceptNode: (node) => range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
      let n: Node | null = walker.nextNode(); while (n) { textNodes.push(n as Text); n = walker.nextNode(); }
      if (textNodes.length === 0) { const block = getClosestBlock(); if (block) block.style.fontSize = `${sizePx}pt`; saveSelection(); markChanged(); return; }
      textNodes.forEach((tn) => { const parent = tn.parentElement; if (parent) parent.style.fontSize = `${sizePx}pt`; });
      saveSelection(); markChanged();
    }, 0);
  }, [getClosestBlock, markChanged, restoreSelection, saveSelection]);

  const toggleParagraphMarks = useCallback(() => { setShowParagraphMarks((prev) => !prev); }, []);

  useEffect(() => {
    const styleId = paraMarksStyleIdRef.current;
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = styleId; document.head.appendChild(styleEl); }
    if (showParagraphMarks) {
      styleEl.textContent = `[data-show-para-marks="true"] > p::after,[data-show-para-marks="true"] > div::after,[data-show-para-marks="true"] > h1::after,[data-show-para-marks="true"] > h2::after,[data-show-para-marks="true"] > h3::after,[data-show-para-marks="true"] > h4::after,[data-show-para-marks="true"] > h5::after,[data-show-para-marks="true"] > h6::after,[data-show-para-marks="true"] > li::after,[data-show-para-marks="true"] > blockquote::after{content:"¶";color:#94a3b8;margin-left:4px;font-size:12px;font-weight:400;user-select:none;pointer-events:none;}[data-show-para-marks="true"] > br::before{content:"↲";color:#94a3b8;font-size:11px;margin-right:2px;user-select:none;pointer-events:none;}`;
    } else { styleEl.textContent = ''; }
  }, [showParagraphMarks]);

  useEffect(() => { const editor = editorRef.current; if (!editor) return; if (showParagraphMarks) editor.setAttribute('data-show-para-marks', 'true'); else editor.removeAttribute('data-show-para-marks'); }, [showParagraphMarks, htmlLoaded, initialHtml]);

  useEffect(() => {
    const editor = editorRef.current; if (!editor) return;
    const observer = new MutationObserver(() => { if (showParagraphMarks && editor.getAttribute('data-show-para-marks') !== 'true') editor.setAttribute('data-show-para-marks', 'true'); });
    observer.observe(editor, { childList: true, subtree: true }); return () => observer.disconnect();
  }, [showParagraphMarks, htmlLoaded]);

  useEffect(() => { const styleId = paraMarksStyleIdRef.current; return () => { const el = document.getElementById(styleId); if (el) el.remove(); }; }, []);

  useEffect(() => {
    let cancelled = false;
    const loadDocx = async () => {
      setLoading(true); setHtmlLoaded(false); setHasChanges(false); setEditMode(false); savedRangeRef.current = null;
      try {
        const buffer = await file.arrayBuffer(); if (cancelled) return; setDocBuffer(buffer);
        const mammoth = (await import('mammoth')).default;
        const result = await mammoth.convertToHtml({ arrayBuffer: buffer }, { styleMap: ["p[style-name='Heading 1'] => h1:fresh", "p[style-name='Heading 2'] => h2:fresh", "p[style-name='Heading 3'] => h3:fresh"] });
        if (cancelled) return; setInitialHtml(result.value); setHtmlLoaded(true);
      } catch (error) { console.error('Failed to load DOCX:', error); if (!cancelled) { setInitialHtml('<p style="color:#dc2626;">Failed to render document preview.</p>'); setHtmlLoaded(true); } }
      finally { if (!cancelled) setLoading(false); }
    };
    loadDocx(); return () => { cancelled = true; };
  }, [fileKey, file]);

  useEffect(() => { if (htmlLoaded && editorRef.current && initialHtml) editorRef.current.innerHTML = initialHtml; }, [htmlLoaded, initialHtml]);

  const handleDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; setDragOverPreview(true); }, []);
  const handleDragLeave = useCallback(() => { setDragOverPreview(false); }, []);

  const insertSpanAtRange = useCallback((range: Range, tag: string, source?: string) => {
    const span = createVariableSpan(tag, source); range.deleteContents(); range.insertNode(span);
    const spacer = document.createTextNode('\u200B');
    if (span.nextSibling) span.parentNode?.insertBefore(spacer, span.nextSibling); else span.parentNode?.appendChild(spacer);
    const newRange = document.createRange(); newRange.setStartAfter(spacer); newRange.collapse(true);
    const selection = window.getSelection(); selection?.removeAllRanges(); selection?.addRange(newRange); savedRangeRef.current = newRange.cloneRange();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation(); setDragOverPreview(false);
    if (!editModeRef.current || !editorRef.current) return;
    try {
      const raw = e.dataTransfer.getData('text/plain'); let tag = ''; let varSource: string | undefined;
      try { const parsed = JSON.parse(raw); if (parsed.isLoop && parsed.loopKey) tag = `{{#${parsed.loopKey}}} {{${parsed.key}}} {{/${parsed.loopKey}}}`; else tag = `{{${parsed.key}}}`; varSource = parsed.source; } catch { tag = raw.startsWith('{{') ? raw : `{{${raw}}}`; }
      const range = getCaretRangeFromPoint(e.clientX, e.clientY);
      if (range && editorRef.current.contains(range.startContainer)) insertSpanAtRange(range, tag, varSource);
      else { const endRange = document.createRange(); endRange.selectNodeContents(editorRef.current); endRange.collapse(false); insertSpanAtRange(endRange, tag, varSource); }
      setHasChanges(true);
    } catch (error) { console.error('Drop failed:', error); }
  }, [insertSpanAtRange]);

  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent; if (!editModeRef.current || !editorRef.current) return;
      const { key, isLoop, loopKey, source } = customEvent.detail;
      const tag = isLoop && loopKey ? `{{#${loopKey}}} {{${key}}} {{/${loopKey}}}` : `{{${key}}}`;
      editorRef.current.focus(); const range = restoreSelection();
      if (range) { insertSpanAtRange(range, tag, source); setHasChanges(true); }
    };
    window.addEventListener('insert-variable', handler); return () => window.removeEventListener('insert-variable', handler);
  }, [insertSpanAtRange, restoreSelection]);

  // DOCX save helpers
  const escapeXml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  const normalizeFontName = (font?: string | null) => { if (!font) return ''; return font.split(',')[0].replace(/["']/g, '').trim(); };
  const isBoldWeight = (value: string) => { if (!value) return false; if (value === 'bold' || value === 'bolder') return true; const numeric = Number(value); return !Number.isNaN(numeric) && numeric >= 600; };
  const getIndentTwips = (element: HTMLElement) => { const marginLeft = element.style.marginLeft || ''; const px = parseInt(marginLeft.replace('px', ''), 10); if (!Number.isNaN(px) && px > 0) return px * 15; if (element.tagName.toLowerCase() === 'blockquote') return 720; return 0; };
  const getAlignmentValue = (element: HTMLElement) => { const ta = element.style.textAlign; if (ta === 'center') return 'center'; if (ta === 'right') return 'right'; if (ta === 'justify') return 'both'; if (ta === 'left') return 'left'; return ''; };

  const buildRunProperties = (style: { bold?: boolean; italic?: boolean; underline?: boolean; font?: string; fontSize?: string }) => {
    const parts: string[] = [];
    if (style.bold) parts.push('<w:b/>'); if (style.italic) parts.push('<w:i/>'); if (style.underline) parts.push('<w:u w:val="single"/>');
    const font = normalizeFontName(style.font); if (font) { const sf = escapeXml(font); parts.push(`<w:rFonts w:ascii="${sf}" w:hAnsi="${sf}" w:cs="${sf}"/>`); }
    if (style.fontSize) { const hp = parseInt(style.fontSize, 10) * 2; parts.push(`<w:sz w:val="${hp}"/><w:szCs w:val="${hp}"/>`); }
    return parts.length > 0 ? `<w:rPr>${parts.join('')}</w:rPr>` : '';
  };

  const buildTextRun = (text: string, style: { bold?: boolean; italic?: boolean; underline?: boolean; font?: string; fontSize?: string }) => {
    if (!text) return ''; const rPr = buildRunProperties(style); const lines = text.replace(/\u200B/g, '').split('\n');
    return lines.map((line, index) => { const escaped = escapeXml(line); if (index === 0) return `<w:r>${rPr}<w:t xml:space="preserve">${escaped}</w:t></w:r>`; return `<w:r><w:br/></w:r><w:r>${rPr}<w:t xml:space="preserve">${escaped}</w:t></w:r>`; }).join('');
  };

  const buildRunsFromNode = (node: Node, inheritedStyle: { bold?: boolean; italic?: boolean; underline?: boolean; font?: string; fontSize?: string } = {}): string => {
    if (node.nodeType === Node.TEXT_NODE) return buildTextRun(node.textContent || '', inheritedStyle);
    if (!(node instanceof HTMLElement)) return '';
    const tag = node.tagName.toLowerCase(); if (tag === 'br') return '<w:r><w:br/></w:r>';
    const nextStyle = { ...inheritedStyle };
    if (tag === 'strong' || tag === 'b') nextStyle.bold = true; if (tag === 'em' || tag === 'i') nextStyle.italic = true; if (tag === 'u') nextStyle.underline = true;
    if (node.style.fontWeight && isBoldWeight(node.style.fontWeight)) nextStyle.bold = true;
    if (node.style.fontStyle === 'italic') nextStyle.italic = true;
    if (node.style.textDecoration.includes('underline') || node.style.textDecorationLine.includes('underline')) nextStyle.underline = true;
    if (node.style.fontFamily) nextStyle.font = node.style.fontFamily; if (node.style.fontSize) nextStyle.fontSize = node.style.fontSize.replace('px', '').replace('pt', '');
    if (tag === 'font' && node.getAttribute('face')) nextStyle.font = node.getAttribute('face') || nextStyle.font;
    if (tag === 'font' && node.getAttribute('size')) nextStyle.fontSize = node.getAttribute('size') || nextStyle.fontSize;
    if (tag === 'span') { if (node.style.fontFamily) nextStyle.font = node.style.fontFamily; if (node.style.fontSize) nextStyle.fontSize = node.style.fontSize.replace('px', '').replace('pt', ''); }
    if (node.hasAttribute('data-variable')) return buildTextRun(node.getAttribute('data-variable') || node.textContent || '', nextStyle);
    return Array.from(node.childNodes).map((child) => buildRunsFromNode(child, nextStyle)).join('');
  };

  const isBlockElement = (node: Node) => { if (!(node instanceof HTMLElement)) return false; return ['p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'blockquote'].includes(node.tagName.toLowerCase()); };

  const buildParagraphProperties = (element: HTMLElement, options?: { listType?: 'ul' | 'ol' }) => {
    const tag = element.tagName.toLowerCase(); const parts: string[] = [];
    if (tag === 'h1') parts.push('<w:pStyle w:val="Heading1"/>'); else if (tag === 'h2') parts.push('<w:pStyle w:val="Heading2"/>'); else if (tag === 'h3') parts.push('<w:pStyle w:val="Heading3"/>');
    const alignment = getAlignmentValue(element); if (alignment) parts.push(`<w:jc w:val="${alignment}"/>`);
    const indent = getIndentTwips(element); if (indent > 0) parts.push(`<w:ind w:left="${indent}"/>`);
    if (options?.listType) parts.push('<w:ind w:left="720" w:hanging="360"/>');
    return parts.length > 0 ? `<w:pPr>${parts.join('')}</w:pPr>` : '';
  };

  const buildParagraphXml = (element: HTMLElement, options?: { listType?: 'ul' | 'ol'; listIndex?: number }) => {
    const pPr = buildParagraphProperties(element, { listType: options?.listType }); let prefixRun = '';
    if (options?.listType === 'ul') prefixRun = buildTextRun('• ', {}); if (options?.listType === 'ol') prefixRun = buildTextRun(`${options.listIndex || 1}. `, {});
    const runs = buildRunsFromNode(element); return `<w:p>${pPr}${prefixRun}${runs || '<w:r><w:t></w:t></w:r>'}</w:p>`;
  };

  const buildDocxParagraphsFromHtml = (root: HTMLElement) => {
    const paragraphs: string[] = []; const inlineBuffer: Node[] = [];
    const flushInlineBuffer = () => { if (inlineBuffer.length === 0) return; const temp = document.createElement('p'); inlineBuffer.forEach((node) => temp.appendChild(node.cloneNode(true))); paragraphs.push(buildParagraphXml(temp)); inlineBuffer.length = 0; };
    Array.from(root.childNodes).forEach((node) => {
      if (node instanceof HTMLElement) {
        const tag = node.tagName.toLowerCase();
        if (tag === 'ul' || tag === 'ol') { flushInlineBuffer(); const items = Array.from(node.children).filter((child): child is HTMLElement => child instanceof HTMLElement && child.tagName.toLowerCase() === 'li'); items.forEach((li, index) => paragraphs.push(buildParagraphXml(li, { listType: tag as 'ul' | 'ol', listIndex: index + 1 }))); return; }
        if (isBlockElement(node)) { flushInlineBuffer(); paragraphs.push(buildParagraphXml(node)); return; }
      }
      inlineBuffer.push(node);
    });
    flushInlineBuffer(); return paragraphs.length > 0 ? paragraphs.join('') : '<w:p><w:r><w:t></w:t></w:r></w:p>';
  };

  const handleSave = async () => {
    if (!docBuffer || !editorRef.current) return; setSaving(true);
    try {
      const tempDiv = editorRef.current.cloneNode(true) as HTMLDivElement;
      const walker = document.createTreeWalker(tempDiv, NodeFilter.SHOW_TEXT); const textNodes: Text[] = [];
      while (walker.nextNode()) textNodes.push(walker.currentNode as Text);
      textNodes.forEach((node) => { if (node.textContent) node.textContent = node.textContent.replace(/\u200B/g, ''); });
      const PizZip = (await import('pizzip')).default; const zip = new PizZip(docBuffer); const docXml = zip.files['word/document.xml'];
      if (docXml) {
        let xmlContent = docXml.asText(); const bodyMatch = xmlContent.match(/<w:body>([\s\S]*)<\/w:body>/);
        if (bodyMatch) {
          const generatedParagraphs = buildDocxParagraphsFromHtml(tempDiv);
          const sectPrMatch = bodyMatch[1].match(/<w:sectPr[^>]*>[\s\S]*?<\/w:sectPr>/);
          const sectPr = sectPrMatch ? sectPrMatch[0] : '<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr>';
          xmlContent = xmlContent.replace(/<w:body>[\s\S]*<\/w:body>/, `<w:body>${generatedParagraphs}${sectPr}</w:body>`);
          zip.file('word/document.xml', xmlContent);
        }
      }
      const modifiedBlob = zip.generate({ type: 'blob', mimeType: DOCX_MIME_TYPE }); const modifiedFile = new File([modifiedBlob], file.name, { type: DOCX_MIME_TYPE });
      onFileModified(modifiedFile); setHasChanges(false); const newBuffer = await modifiedFile.arrayBuffer(); setDocBuffer(newBuffer);
    } catch (error) { console.error('Failed to save DOCX:', error); alert('Failed to save changes.'); } finally { setSaving(false); }
  };

  const tbBtn: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '30px', height: '30px', borderRadius: '6px', border: '1px solid #d1d5db', backgroundColor: '#ffffff', color: '#334155', cursor: 'pointer' };
  const tbBtnActive: React.CSSProperties = { ...tbBtn, backgroundColor: '#e0e7ff', borderColor: '#4338ca', color: '#4338ca' };
  const tbSelect: React.CSSProperties = { height: '30px', borderRadius: '6px', border: '1px solid #d1d5db', backgroundColor: '#ffffff', color: '#334155', fontSize: '11px', fontWeight: '600', padding: '0 8px', outline: 'none', cursor: 'pointer' };

  const ToolbarButton = ({ title, icon, onClick, isActive = false }: { title: string; icon: React.ReactNode; onClick: () => void; isActive?: boolean }) => (
    <button type="button" title={title} onMouseDown={(e) => { e.preventDefault(); onClick(); }} style={isActive ? tbBtnActive : tbBtn}>{icon}</button>
  );

  if (loading) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 20px', gap: '12px' }}>
      <Loader2 size={28} style={{ color: '#3b82f6', animation: 'spin 1s linear infinite' }} />
      <p style={{ margin: 0, fontSize: '13px', color: '#64748b', fontWeight: '600' }}>Loading document preview...</p>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Toolbar header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', borderBottom: '1px solid #e2e8f0', backgroundColor: '#ffffff', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FileText size={16} style={{ color: '#3b82f6' }} />
          <span style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a' }}>{file.name}</span>
          <span style={{ fontSize: '11px', color: '#94a3b8' }}>({(file.size / 1024).toFixed(1)} KB)</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {hasChanges && <span style={{ fontSize: '11px', color: '#d97706', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}><span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#d97706' }} />Unsaved</span>}
          <button type="button" onClick={() => { setEditMode((prev) => { const next = !prev; if (next) setTimeout(() => { editorRef.current?.focus(); saveSelection(); }, 50); return next; }); }} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 14px', borderRadius: '6px', backgroundColor: editMode ? '#059669' : '#f1f5f9', color: editMode ? '#ffffff' : '#475569', fontSize: '11px', fontWeight: '700', border: editMode ? 'none' : '1px solid #e2e8f0', cursor: 'pointer' }}>
            {editMode ? <Eye size={12} /> : <Edit3 size={12} />}{editMode ? 'Preview Mode' : 'Edit Mode'}
          </button>
          {editMode && hasChanges && (
            <button type="button" onClick={handleSave} disabled={saving} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 14px', borderRadius: '6px', backgroundColor: saving ? '#94a3b8' : '#0a0f1a', color: '#ffffff', fontSize: '11px', fontWeight: '700', border: 'none', cursor: saving ? 'not-allowed' : 'pointer' }}>
              {saving ? <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} /> : <Save size={12} />}{saving ? 'Saving...' : 'Save Changes'}
            </button>
          )}
        </div>
      </div>

      {/* Format toolbar */}
      {editMode && (
        <div style={{ padding: '10px 16px', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Type size={13} style={{ color: '#475569' }} />
            <select value={selectedFont} onMouseDown={(e) => { e.preventDefault(); saveSelection(); }} onChange={(e) => applyFontFamily(e.target.value)} style={{ ...tbSelect, minWidth: '140px' }}>
              <option value="Aptos">Aptos</option><option value="Aptos Display">Aptos Display</option><option value="Aptos Narrow">Aptos Narrow</option><option value="Times New Roman">Times New Roman</option><option value="Arial">Arial</option><option value="Calibri">Calibri</option><option value="Cambria">Cambria</option><option value="Georgia">Georgia</option><option value="Verdana">Verdana</option><option value="Tahoma">Tahoma</option>
            </select>
          </div>
          <div style={{ width: '1px', height: '24px', backgroundColor: '#cbd5e1' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ fontSize: '11px', fontWeight: '600', color: '#475569' }}>Size</span>
            <select value={selectedFontSize} onMouseDown={(e) => { e.preventDefault(); saveSelection(); }} onChange={(e) => applyFontSize(e.target.value)} style={{ ...tbSelect, minWidth: '60px' }}>
              {['8', '9', '10', '11', '12', '14', '16', '18', '20', '22', '24', '28', '32', '36', '48'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div style={{ width: '1px', height: '24px', backgroundColor: '#cbd5e1' }} />
          <ToolbarButton title="Bold" icon={<Bold size={14} />} onClick={() => runNativeCommand('bold')} />
          <ToolbarButton title="Italic" icon={<Italic size={14} />} onClick={() => runNativeCommand('italic')} />
          <ToolbarButton title="Underline" icon={<Underline size={14} />} onClick={() => runNativeCommand('underline')} />
          <div style={{ width: '1px', height: '24px', backgroundColor: '#cbd5e1' }} />
          <ToolbarButton title="Center" icon={<AlignCenter size={14} />} onClick={() => setAlignment('center')} />
          <ToolbarButton title="Justify" icon={<AlignJustify size={14} />} onClick={() => setAlignment('justify')} />
          <div style={{ width: '1px', height: '24px', backgroundColor: '#cbd5e1' }} />
          <ToolbarButton title="¶ Marks" icon={<Pilcrow size={14} />} onClick={toggleParagraphMarks} isActive={showParagraphMarks} />
        </div>
      )}

      {editMode && (
        <div style={{ padding: '10px 16px', backgroundColor: '#eff6ff', borderBottom: '1px solid #bfdbfe', display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          <MousePointerClick size={14} style={{ color: '#2563eb', flexShrink: 0 }} />
          <p style={{ margin: 0, fontSize: '11px', color: '#1e40af' }}><strong>Edit Mode Active:</strong> Select text to format. Drag variables from the right panel or click <Plus size={9} style={{ display: 'inline', verticalAlign: 'middle' }} /> to insert.</p>
        </div>
      )}

      {/* Document canvas */}
      <div style={{ flex: 1, overflow: 'auto', padding: '20px', backgroundColor: '#e2e8f0' }}>
        <div style={{ maxWidth: '700px', margin: '0 auto', backgroundColor: '#ffffff', borderRadius: '2px', boxShadow: '0 2px 16px rgba(0,0,0,0.12)', border: dragOverPreview ? '3px solid #3b82f6' : '1px solid #d1d5db', transition: 'border 0.2s ease', minHeight: '800px', position: 'relative' }}
          onDragOver={editMode ? handleDragOver : undefined} onDragLeave={editMode ? handleDragLeave : undefined} onDrop={editMode ? handleDrop : undefined}>
          {editMode && dragOverPreview && (
            <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(59,130,246,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', zIndex: 5, borderRadius: '2px' }}>
              <div style={{ padding: '14px 24px', borderRadius: '10px', backgroundColor: '#ffffff', border: '2px dashed #3b82f6', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}>
                <p style={{ margin: 0, fontSize: '13px', fontWeight: '700', color: '#2563eb' }}>Drop variable here</p>
              </div>
            </div>
          )}
          <div ref={editorRef} contentEditable={editMode} suppressContentEditableWarning onInput={() => { saveSelection(); markChanged(); }} onKeyUp={saveSelection} onMouseUp={saveSelection} onFocus={saveSelection}
            style={{ padding: '72px 72px', outline: 'none', fontSize: '11pt', lineHeight: '1.8', color: '#1f2937', fontFamily: '"Aptos", "Times New Roman", Georgia, serif', minHeight: '700px', cursor: editMode ? 'text' : 'default', position: 'relative', zIndex: 1 }} />
        </div>
      </div>
    </div>
  );
}

// =====================
// Main Modal
// =====================
export default function UploadTemplateModal({ open, serviceType, onClose, onSubmit }: UploadTemplateModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateCode, setTemplateCode] = useState('');
  const [isDefault, setIsDefault] = useState(true);
  const [requiresUserInput, setRequiresUserInput] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState('');
  const [variables, setVariables] = useState<TemplateVariable[]>([]);
  const [loopGroups, setLoopGroups] = useState<LoopGroup[]>([]);
  const [loadingVars, setLoadingVars] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeVarGroup, setActiveVarGroup] = useState<string>('employee');
  const [userInputFields, setUserInputFields] = useState<UserInputFieldDef[]>([]);
  const [detectedUserInputKeys, setDetectedUserInputKeys] = useState<string[]>([]);
  const [expandedLoops, setExpandedLoops] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<'form' | 'preview'>('form');
  const [rightTab, setRightTab] = useState<'variables' | 'user_input' | 'loops'>('variables');
  const [detectingVars, setDetectingVars] = useState(false);
  const [showFormDesigner, setShowFormDesigner] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadVariables = useCallback(async (code: string) => {
    setLoadingVars(true);
    try {
      const data = await getTemplateVariables(code); setVariables(data);
      const hasUserInput = data.some((v) => v.source === 'user_input'); setRequiresUserInput(hasUserInput);
      const loopKeys = [...new Set(data.filter((v) => v.loopKey).map((v) => v.loopKey as string))];
      setLoopGroups(loopKeys.map((lk) => ({
        key: lk,
        label: lk === 'position_history_list' ? 'Position History Loop' : lk === 'compensation_history_list' ? 'Compensation History Loop' : lk,
        description: lk === 'position_history_list' ? 'Repeating section for each position in history' : 'Repeating section for each compensation record',
        loopSyntax: `{{#${lk}}}\n  ...variables...\n{{/${lk}}}`,
        variables: data.filter((v) => v.loopKey === lk),
      })));
    } catch (error) { console.error('Failed to load variables:', error); }
    finally { setLoadingVars(false); }
  }, []);

  useEffect(() => {
    if (open && serviceType) {
      setTemplateName(''); setTemplateCode(''); setIsDefault(true); setRequiresUserInput(false);
      setSelectedFile(null); setFileKey(''); setUserInputFields([]); setDetectedUserInputKeys([]);
      setActiveTab('form'); setRightTab('variables'); setActiveVarGroup('employee'); setShowFormDesigner(false);
      loadVariables(serviceType.code);
    }
  }, [open, serviceType, loadVariables]);

  const handleFileSelected = useCallback(async (file: File) => {
    setSelectedFile(file); setFileKey(`${file.name}_${file.size}_${Date.now()}`); setActiveTab('preview');
    if (file.type === DOCX_MIME_TYPE || file.name.toLowerCase().endsWith('.docx')) {
      setDetectingVars(true);
      try {
        const knownKeys = variables.map((v) => v.key);
        const { userInputVars } = await extractVariablesFromDocx(file, knownKeys);
        if (userInputVars.length > 0) {
          setDetectedUserInputKeys(userInputVars); setRequiresUserInput(true);
          setUserInputFields((prev) => { const existingKeys = prev.map((f) => f.key); const newFields = userInputVars.filter((k) => !existingKeys.includes(k)).map((k, i) => ({ ...autoFieldFromKey(k), order: prev.length + i })); return [...prev, ...newFields]; });
          setRightTab('user_input');
        }
      } catch (error) { console.warn('Variable detection failed:', error); }
      finally { setDetectingVars(false); }
    }
  }, [variables]);

  const handleCopy = useCallback((key: string) => { navigator.clipboard.writeText(`{{${key}}}`); setCopiedKey(key); setTimeout(() => setCopiedKey(null), 2000); }, []);
  const handleDragStart = useCallback((e: React.DragEvent, key: string, isLoop = false, loopKey?: string, source?: string) => { e.dataTransfer.setData('text/plain', JSON.stringify({ key, isLoop, loopKey, source })); e.dataTransfer.effectAllowed = 'copy'; }, []);
  const handleInsertVariable = useCallback((key: string, isLoop = false, loopKey?: string, source?: string) => { window.dispatchEvent(new CustomEvent('insert-variable', { detail: { key, isLoop, loopKey, source } })); }, []);
  const handleFileModified = useCallback((modifiedFile: File) => { setSelectedFile(modifiedFile); }, []);

  const handleSubmit = async () => {
    if (!serviceType || !templateName || !templateCode || !selectedFile) return;
    setIsSubmitting(true);
    try {
      await onSubmit({ service_type_id: serviceType.id, template_name: templateName, template_code: templateCode.toUpperCase(), is_default: isDefault, requires_user_input: requiresUserInput, user_input_fields: requiresUserInput ? userInputFields : [], file: selectedFile });
      onClose();
    } catch (error) { console.error('Failed to upload template:', error); }
    finally { setIsSubmitting(false); }
  };

  const groupedVariables = useMemo(() => variables.filter((v) => !v.loopKey).reduce((acc, v) => { if (!acc[v.source]) acc[v.source] = []; acc[v.source].push(v); return acc; }, {} as Record<string, TemplateVariable[]>), [variables]);

  if (!open || !serviceType) return null;

  const inputStyle: React.CSSProperties = { width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: '500', color: '#000000', outline: 'none', backgroundColor: '#ffffff', boxSizing: 'border-box' };
  const labelStyle: React.CSSProperties = { display: 'block', fontSize: '12px', fontWeight: '700', color: '#1e293b', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '8px' };
  const tabBtnStyle = (active: boolean): React.CSSProperties => ({ padding: '6px 14px', borderRadius: '6px', fontSize: '11px', fontWeight: '700', border: 'none', cursor: 'pointer', backgroundColor: active ? '#0a0f1a' : '#f1f5f9', color: active ? '#ffffff' : '#475569', transition: 'all 0.2s ease' });

  // Variables panel renderer
  const renderVariablesPanel = () => (
    <div style={{ width: '380px', flexShrink: 0, display: 'flex', flexDirection: 'column', backgroundColor: '#f8fafc', overflow: 'hidden', borderLeft: '1px solid #e2e8f0' }}>
      <div style={{ padding: '14px 16px', borderBottom: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
          <Code size={14} style={{ color: '#0f172a' }} />
          <h4 style={{ margin: 0, fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>Template Variables</h4>
          {detectingVars && <Loader2 size={12} style={{ color: '#3b82f6', animation: 'spin 1s linear infinite', marginLeft: '4px' }} />}
        </div>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button type="button" style={tabBtnStyle(rightTab === 'variables')} onClick={() => setRightTab('variables')}>Variables</button>
          <button type="button" style={tabBtnStyle(rightTab === 'loops')} onClick={() => setRightTab('loops')}><span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Repeat size={10} /> Loops ({loopGroups.length})</span></button>
          <button type="button" style={{ ...tabBtnStyle(rightTab === 'user_input'), position: 'relative' }} onClick={() => setRightTab('user_input')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Edit3 size={10} /> User Input
              {userInputFields.length > 0 && <span style={{ backgroundColor: rightTab === 'user_input' ? '#ffffff' : '#4338ca', color: rightTab === 'user_input' ? '#4338ca' : '#ffffff', fontSize: '9px', fontWeight: '800', padding: '1px 5px', borderRadius: '9999px', minWidth: '16px', textAlign: 'center' }}>{userInputFields.length}</span>}
            </span>
          </button>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '14px 16px' }}>
        {loadingVars ? <div style={{ padding: '20px', textAlign: 'center' }}><Loader2 size={20} style={{ animation: 'spin 1s linear infinite', color: '#64748b' }} /></div>
        : rightTab === 'variables' ? (
          <>
            <p style={{ fontSize: '11px', color: '#64748b', marginBottom: '10px' }}>{activeTab === 'preview' ? <><strong>Drag</strong> into the document or <strong>click</strong> <Plus size={9} style={{ display: 'inline', verticalAlign: 'middle' }} /> to insert.</> : <><strong>Click</strong> to copy. Use in your DOCX template.</>}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginBottom: '12px' }}>
              {Object.entries(sourceConfig).map(([key, cfg]) => { if (!groupedVariables[key]) return null; return <button type="button" key={key} onClick={() => setActiveVarGroup(key)} style={{ padding: '4px 10px', borderRadius: '5px', fontSize: '10px', fontWeight: '700', border: 'none', cursor: 'pointer', backgroundColor: activeVarGroup === key ? '#0a0f1a' : cfg.bg, color: activeVarGroup === key ? '#ffffff' : cfg.color }}>{cfg.label} ({groupedVariables[key]?.length || 0})</button>; })}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              {(groupedVariables[activeVarGroup] || []).map((v) => {
                const cfg = sourceConfig[v.source] || sourceConfig.employee;
                return (
                  <div key={v.key} draggable={activeTab === 'preview'} onDragStart={(e) => handleDragStart(e, v.key, false, undefined, v.source)} onClick={() => { if (activeTab !== 'preview') handleCopy(v.key); }}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 12px', borderRadius: '8px', backgroundColor: '#ffffff', border: `1px solid ${v.required ? cfg.border : '#e2e8f0'}`, cursor: activeTab === 'preview' ? 'grab' : 'pointer', userSelect: 'none' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        {activeTab === 'preview' && <GripVertical size={10} style={{ color: '#94a3b8', flexShrink: 0 }} />}
                        <code style={{ fontSize: '11px', fontWeight: '700', color: cfg.color, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{`{{${v.key}}}`}</code>
                      </div>
                      <p style={{ margin: '2px 0 0', fontSize: '10px', color: '#64748b', paddingLeft: activeTab === 'preview' ? '15px' : '0' }}>{v.label}</p>
                    </div>
                    <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                      {activeTab === 'preview' && <button type="button" onClick={(e) => { e.stopPropagation(); handleInsertVariable(v.key, false, undefined, v.source); }} title="Insert" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '24px', height: '24px', borderRadius: '4px', border: 'none', backgroundColor: cfg.bg, cursor: 'pointer' }}><Plus size={11} style={{ color: cfg.color }} /></button>}
                      <button type="button" onClick={(e) => { e.stopPropagation(); handleCopy(v.key); }} title="Copy" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '24px', height: '24px', borderRadius: '4px', border: 'none', backgroundColor: '#f1f5f9', cursor: 'pointer' }}>{copiedKey === v.key ? <Check size={11} style={{ color: '#16a34a' }} /> : <Copy size={11} style={{ color: '#94a3b8' }} />}</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : rightTab === 'loops' ? (
          <>
            <p style={{ fontSize: '11px', color: '#64748b', marginBottom: '12px' }}>Loop sections repeat for each record.</p>
            {loopGroups.length === 0 ? <div style={{ padding: '20px', textAlign: 'center', backgroundColor: '#f1f5f9', borderRadius: '8px' }}><p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>No loop groups available.</p></div>
            : loopGroups.map((group) => {
              const isExpanded = expandedLoops.has(group.key);
              return (
                <div key={group.key} style={{ border: '1px solid #67e8f9', borderRadius: '10px', marginBottom: '12px', overflow: 'hidden', backgroundColor: '#ffffff' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', backgroundColor: '#cffafe', cursor: 'pointer' }} onClick={() => { const next = new Set(expandedLoops); if (isExpanded) next.delete(group.key); else next.add(group.key); setExpandedLoops(next); }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Repeat size={12} style={{ color: '#0891b2' }} /><span style={{ fontSize: '12px', fontWeight: '700', color: '#0891b2' }}>{group.label}</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button type="button" onClick={(e) => { e.stopPropagation(); const snippet = `{{#${group.key}}} ${group.variables.slice(0, 3).map((v) => `{{${v.key}}}`).join(' | ')} {{/${group.key}}}`; navigator.clipboard.writeText(snippet); setCopiedKey(`loop_${group.key}`); setTimeout(() => setCopiedKey(null), 2000); }} style={{ display: 'flex', alignItems: 'center', gap: '3px', padding: '3px 8px', borderRadius: '5px', border: 'none', backgroundColor: '#0891b2', color: '#ffffff', fontSize: '10px', fontWeight: '700', cursor: 'pointer' }}>{copiedKey === `loop_${group.key}` ? <Check size={9} /> : <Copy size={9} />} Copy Loop</button>
                      {isExpanded ? <ChevronDown size={14} style={{ color: '#0891b2' }} /> : <ChevronRight size={14} style={{ color: '#0891b2' }} />}
                    </div>
                  </div>
                  {group.loopSyntax && <div style={{ padding: '8px 12px', backgroundColor: '#f0fdff', borderBottom: '1px solid #67e8f9' }}><code style={{ fontSize: '10px', color: '#0e7490', whiteSpace: 'pre', display: 'block' }}>{group.loopSyntax}</code></div>}
                  {isExpanded && (
                    <div style={{ padding: '10px 12px' }}>
                      <p style={{ margin: '0 0 8px', fontSize: '10px', color: '#64748b' }}>{group.description}</p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        {group.variables.map((v) => (
                          <div key={v.key} draggable={activeTab === 'preview'} onDragStart={(e) => handleDragStart(e, v.key, false, undefined, v.source)} onClick={() => handleCopy(v.key)}
                            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 10px', borderRadius: '6px', backgroundColor: '#f0fdff', border: '1px solid #a5f3fc', cursor: activeTab === 'preview' ? 'grab' : 'pointer', userSelect: 'none' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                              {activeTab === 'preview' && <GripVertical size={9} style={{ color: '#94a3b8' }} />}
                              <div><code style={{ fontSize: '10px', fontWeight: '700', color: '#0891b2' }}>{`{{${v.key}}}`}</code><p style={{ margin: '1px 0 0', fontSize: '9px', color: '#64748b' }}>{v.label}</p></div>
                            </div>
                            <div style={{ display: 'flex', gap: '3px' }}>
                              {activeTab === 'preview' && <button type="button" onClick={(e) => { e.stopPropagation(); handleInsertVariable(v.key, false, undefined, v.source); }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '20px', height: '20px', borderRadius: '4px', border: 'none', backgroundColor: '#cffafe', cursor: 'pointer' }}><Plus size={9} style={{ color: '#0891b2' }} /></button>}
                              <button type="button" onClick={(e) => { e.stopPropagation(); handleCopy(v.key); }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '20px', height: '20px', borderRadius: '4px', border: 'none', backgroundColor: '#f1f5f9', cursor: 'pointer' }}>{copiedKey === v.key ? <Check size={9} style={{ color: '#16a34a' }} /> : <Copy size={9} style={{ color: '#94a3b8' }} />}</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </>
        ) : (
          <>
            {detectingVars && <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 12px', backgroundColor: '#eff6ff', borderRadius: '8px', marginBottom: '12px', border: '1px solid #bfdbfe' }}><Loader2 size={14} style={{ color: '#3b82f6', animation: 'spin 1s linear infinite' }} /><span style={{ fontSize: '11px', color: '#1d4ed8', fontWeight: '600' }}>Scanning document for variables...</span></div>}
            <p style={{ fontSize: '11px', color: '#64748b', marginBottom: '12px' }}>Variables not found in the system will be filled by the employee at request time.{activeTab === 'preview' && ' Drag into the document or click to insert.'}</p>

            {userInputFields.length > 0 && activeTab === 'preview' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '14px' }}>
                {userInputFields.map((field) => (
                  <div key={field.id || field.key} draggable onDragStart={(e) => handleDragStart(e, field.key, false, undefined, 'user_input')}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 12px', borderRadius: '8px', backgroundColor: '#e0e7ff', border: '1px solid #a5b4fc', cursor: 'grab', userSelect: 'none' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <GripVertical size={10} style={{ color: '#94a3b8' }} />
                      <div><code style={{ fontSize: '11px', fontWeight: '700', color: '#4338ca' }}>{`{{${field.key}}}`}</code><p style={{ margin: '1px 0 0', fontSize: '10px', color: '#6366f1' }}>{field.label}{field.required && <span style={{ color: '#dc2626' }}> *</span>}</p></div>
                    </div>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button type="button" onClick={(e) => { e.stopPropagation(); handleInsertVariable(field.key, false, undefined, 'user_input'); }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '24px', height: '24px', borderRadius: '4px', border: 'none', backgroundColor: '#a5b4fc', cursor: 'pointer' }}><Plus size={11} style={{ color: '#ffffff' }} /></button>
                      <button type="button" onClick={(e) => { e.stopPropagation(); handleCopy(field.key); }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '24px', height: '24px', borderRadius: '4px', border: 'none', backgroundColor: '#f1f5f9', cursor: 'pointer' }}>{copiedKey === field.key ? <Check size={11} style={{ color: '#16a34a' }} /> : <Copy size={11} style={{ color: '#94a3b8' }} />}</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'form' && (
              <div style={{ backgroundColor: '#f5f3ff', border: '1px solid #a5b4fc', borderRadius: '10px', padding: '14px' }}>
                <UserInputFieldBuilder fields={userInputFields} onChange={setUserInputFields} detectedKeys={detectedUserInputKeys} onOpenDesigner={() => setShowFormDesigner(true)} />
              </div>
            )}

            {activeTab === 'preview' && userInputFields.length === 0 && (
              <div style={{ padding: '20px', textAlign: 'center', backgroundColor: '#f5f3ff', borderRadius: '8px', border: '1px dashed #a5b4fc' }}>
                <Edit3 size={20} style={{ color: '#a5b4fc', margin: '0 auto 8px' }} />
                <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>No user input fields defined yet.<br />Switch to Details tab to add fields.</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
      <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', width: '1200px', maxWidth: '96vw', maxHeight: '92vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 24px 48px rgba(0,0,0,0.18)' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px', borderBottom: '1px solid #e2e8f0', flexShrink: 0 }}>
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0a0f1a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}><Upload size={20} color="#3b82f6" /> Upload Template</h3>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748b' }}>For: <strong>{serviceType.name}</strong></p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ display: 'flex', backgroundColor: '#f1f5f9', borderRadius: '8px', padding: '3px' }}>
              <button type="button" onClick={() => setActiveTab('form')} style={{ padding: '7px 18px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', border: 'none', cursor: 'pointer', backgroundColor: activeTab === 'form' ? '#ffffff' : 'transparent', color: activeTab === 'form' ? '#0f172a' : '#64748b', boxShadow: activeTab === 'form' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><FileText size={13} /> Details</span>
              </button>
              <button type="button" onClick={() => { if (selectedFile) setActiveTab('preview'); }} disabled={!selectedFile} style={{ padding: '7px 18px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', border: 'none', cursor: selectedFile ? 'pointer' : 'not-allowed', backgroundColor: activeTab === 'preview' ? '#ffffff' : 'transparent', color: activeTab === 'preview' ? '#0f172a' : selectedFile ? '#64748b' : '#cbd5e1', boxShadow: activeTab === 'preview' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><Eye size={13} /> Preview &amp; Edit</span>
              </button>
            </div>
            <button type="button" onClick={onClose} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', cursor: 'pointer' }}><X size={16} style={{ color: '#64748b' }} /></button>
          </div>
        </div>

        {/* Main content */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>
            {activeTab === 'form' ? (
              <div style={{ flex: 1, padding: '20px', overflowY: 'auto' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                  <div><label style={labelStyle}>Template Name *</label><input type="text" value={templateName} onChange={(e) => setTemplateName(e.target.value)} placeholder="e.g., Experience Letter v1" style={inputStyle} /></div>
                  <div><label style={labelStyle}>Template Code *</label><input type="text" value={templateCode} onChange={(e) => setTemplateCode(e.target.value.toUpperCase())} placeholder="e.g., EXP_LTR_V1" style={inputStyle} /></div>
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <label style={labelStyle}>Template File (DOCX) *</label>
                  <input type="file" ref={fileInputRef} onChange={(e) => { const f = e.target.files?.[0] || null; if (f) handleFileSelected(f); }} style={{ display: 'none' }} accept=".docx" />
                  <div onClick={() => fileInputRef.current?.click()} style={{ border: '2px dashed #d1d5db', borderRadius: '8px', padding: '24px', textAlign: 'center', cursor: 'pointer', backgroundColor: '#f8fafc' }}>
                    {selectedFile ? (
                      <div>
                        <FileText size={32} style={{ color: '#3b82f6', margin: '0 auto 8px' }} />
                        <p style={{ fontSize: '13px', fontWeight: '600', color: '#0f172a', margin: 0 }}>{selectedFile.name}</p>
                        <p style={{ fontSize: '11px', color: '#64748b', margin: '4px 0 0' }}>{(selectedFile.size / 1024 / 1024).toFixed(2)} MB — Click to change</p>
                        {detectingVars && <p style={{ fontSize: '11px', color: '#3b82f6', margin: '6px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}><Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} /> Scanning for variables...</p>}
                        {!detectingVars && detectedUserInputKeys.length > 0 && <p style={{ fontSize: '11px', color: '#059669', margin: '6px 0 0', fontWeight: '600' }}>✓ {detectedUserInputKeys.length} user input variable{detectedUserInputKeys.length > 1 ? 's' : ''} detected</p>}
                        <button type="button" onClick={(e) => { e.stopPropagation(); setActiveTab('preview'); }} style={{ marginTop: '10px', padding: '8px 20px', borderRadius: '6px', backgroundColor: '#0a0f1a', color: '#ffffff', fontSize: '12px', fontWeight: '700', border: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}><Eye size={13} /> Open Preview &amp; Edit</button>
                      </div>
                    ) : (
                      <><Upload size={32} style={{ color: '#94a3b8', margin: '0 auto 8px' }} /><p style={{ fontSize: '13px', fontWeight: '600', color: '#475569', margin: 0 }}>Click to select a DOCX file</p><p style={{ fontSize: '11px', color: '#94a3b8', margin: '4px 0 0' }}>Only .docx files allowed (Max 10MB)</p></>
                    )}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', cursor: 'pointer' }}>
                    <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} style={{ width: '16px', height: '16px' }} />
                    <div><p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>Set as Default</p><p style={{ margin: '2px 0 0', fontSize: '11px', color: '#64748b' }}>Used for document generation</p></div>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', backgroundColor: requiresUserInput ? '#e0e7ff' : '#f8fafc', borderRadius: '8px', border: `1px solid ${requiresUserInput ? '#a5b4fc' : '#e2e8f0'}`, cursor: 'pointer', transition: 'all 0.2s ease' }}>
                    <input type="checkbox" checked={requiresUserInput} onChange={(e) => setRequiresUserInput(e.target.checked)} style={{ width: '16px', height: '16px' }} />
                    <div>
                      <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#1f2937', display: 'flex', alignItems: 'center', gap: '6px' }}><Edit3 size={12} /> Requires User Input
                        {detectedUserInputKeys.length > 0 && <span style={{ fontSize: '10px', color: '#059669', backgroundColor: '#d1fae5', padding: '1px 6px', borderRadius: '4px', fontWeight: '700' }}>Auto-detected</span>}
                      </p>
                      <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#64748b' }}>Employee must fill extra fields</p>
                    </div>
                  </label>
                </div>

                {requiresUserInput && (
                  <div style={{ marginBottom: '16px', backgroundColor: '#f5f3ff', border: '1px solid #a5b4fc', borderRadius: '10px', padding: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Edit3 size={14} style={{ color: '#4338ca' }} /><p style={{ margin: 0, fontSize: '13px', fontWeight: '700', color: '#4338ca' }}>Define User Input Variables</p></div>
                      {userInputFields.length > 0 && <button type="button" onClick={() => setShowFormDesigner(true)} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '7px 14px', borderRadius: '7px', backgroundColor: '#059669', color: '#ffffff', fontSize: '12px', fontWeight: '700', border: 'none', cursor: 'pointer' }}><LayoutGrid size={13} /> Design Form</button>}
                    </div>
                    <p style={{ margin: '0 0 12px', fontSize: '11px', color: '#4f46e5' }}>Create variables below. Switch to Preview &amp; Edit to drag them into the document.</p>
                    <UserInputFieldBuilder fields={userInputFields} onChange={setUserInputFields} detectedKeys={detectedUserInputKeys} onOpenDesigner={() => setShowFormDesigner(true)} />
                  </div>
                )}

                <div style={{ backgroundColor: '#eff6ff', borderRadius: '8px', padding: '12px', border: '1px solid #bfdbfe' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                    <Info size={16} style={{ color: '#1d4ed8', flexShrink: 0, marginTop: '2px' }} />
                    <div>
                      <p style={{ margin: 0, fontSize: '12px', fontWeight: '600', color: '#1d4ed8' }}>How it works</p>
                      <ol style={{ margin: '8px 0 0', padding: '0 0 0 16px', fontSize: '11px', color: '#1e40af', lineHeight: 1.6 }}>
                        <li>Fill in the template details above</li>
                        <li>Upload your DOCX file — unknown variables are auto-detected</li>
                        <li>Switch to <strong>Preview &amp; Edit</strong> to see the document</li>
                        <li>Enable <strong>Edit Mode</strong> and use the toolbar or drag variables</li>
                        <li>Click <strong>Design Form</strong> to customize the employee form</li>
                        <li>Click <strong>Save Changes</strong> to update the DOCX</li>
                        <li>Click <strong>Upload Template</strong> to finish</li>
                      </ol>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              selectedFile && fileKey && <DocxPreviewEditor file={selectedFile} onFileModified={handleFileModified} fileKey={fileKey} />
            )}
          </div>
          {renderVariablesPanel()}
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px', borderTop: '1px solid #e2e8f0', flexShrink: 0 }}>
          <div>{selectedFile && <span style={{ fontSize: '12px', color: '#16a34a', display: 'flex', alignItems: 'center', gap: '6px' }}><Check size={14} /> <strong>{selectedFile.name}</strong> ready for upload</span>}</div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button type="button" onClick={onClose} style={{ padding: '10px 24px', borderRadius: '8px', backgroundColor: '#ffffff', color: '#1e293b', fontSize: '13px', fontWeight: '700', border: '1px solid #cbd5e1', cursor: 'pointer' }}>Cancel</button>
            <button type="button" onClick={handleSubmit} disabled={isSubmitting || !templateName || !templateCode || !selectedFile}
              style={{ padding: '10px 24px', borderRadius: '8px', backgroundColor: isSubmitting || !templateName || !templateCode || !selectedFile ? '#94a3b8' : '#0a0f1a', color: '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: isSubmitting || !templateName || !templateCode || !selectedFile ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
              {isSubmitting && <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />} Upload Template
            </button>
          </div>
        </div>
      </div>

      {/* Form Designer — using extracted reusable component */}
      <FormDesigner
        open={showFormDesigner}
        fields={userInputFields}
        onSave={(designedFields) => { setUserInputFields(designedFields); setShowFormDesigner(false); }}
        onClose={() => setShowFormDesigner(false)}
      />

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}