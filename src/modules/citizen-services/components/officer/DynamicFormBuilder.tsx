import { useState } from "react";
import {
  AlignLeft,
  Calendar,
  CheckSquare,
  ChevronDownSquare,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  GripVertical,
  Hash,
  PencilRuler,
  Plus,
  Sparkles,
  Trash2,
  Type,
} from "lucide-react";
import { toast } from "sonner";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { DynamicFormRenderer } from "../shared/DynamicFormRenderer";
import type { DynamicFieldDef } from "../../types/cspTypes";

interface DynamicFormBuilderProps {
  fields: DynamicFieldDef[];
  language?: "en" | "bn";
  readOnly?: boolean;
  onChange: (nextFields: DynamicFieldDef[]) => void;
}

const PALETTE: Array<{
  type: DynamicFieldDef["type"];
  labelEn: string;
  labelBn: string;
  icon: typeof Type;
  defaultSpan: 3 | 4 | 6 | 12;
}> = [
  { type: "text", labelEn: "Text Input", labelBn: "টেক্সট ইনপুট", icon: Type, defaultSpan: 6 },
  { type: "number", labelEn: "Number", labelBn: "সংখ্যা", icon: Hash, defaultSpan: 6 },
  { type: "date", labelEn: "Date Picker", labelBn: "তারিখ", icon: Calendar, defaultSpan: 6 },
  { type: "select", labelEn: "Dropdown", labelBn: "ড্রপডাউন", icon: ChevronDownSquare, defaultSpan: 6 },
  { type: "textarea", labelEn: "Long Text", labelBn: "বড় টেক্সট", icon: AlignLeft, defaultSpan: 12 },
  { type: "checkbox", labelEn: "Checkbox", labelBn: "চেকবক্স", icon: CheckSquare, defaultSpan: 12 },
];

const SPAN_CLASS: Record<number, string> = {
  3: "md:col-span-3",
  4: "md:col-span-4",
  6: "md:col-span-6",
  12: "md:col-span-12",
};

const SPAN_OPTIONS: Array<{ span: 3 | 4 | 6 | 12; label: string }> = [
  { span: 3, label: "1/4" },
  { span: 4, label: "1/3" },
  { span: 6, label: "1/2" },
  { span: 12, label: "Full" },
];

export function DynamicFormBuilder({
  fields,
  language = "en",
  readOnly = false,
  onChange,
}: DynamicFormBuilderProps) {
  const isBn = language === "bn";
  const [selectedId, setSelectedId] = useState<string | null>(fields[0]?.id || null);
  const [canvasMode, setCanvasMode] = useState<"BUILD" | "PREVIEW">("BUILD");
  const [liveValues, setLiveValues] = useState<Record<string, string | number | boolean>>({});
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [dragOverCanvas, setDragOverCanvas] = useState(false);
  const [dragPaletteType, setDragPaletteType] = useState<DynamicFieldDef["type"] | null>(null);
  const [newOptionText, setNewOptionText] = useState("");

  const selectedField = fields.find((f) => f.id === selectedId) || null;

  const createField = (type: DynamicFieldDef["type"]): DynamicFieldDef => {
    const meta = PALETTE.find((p) => p.type === type)!;
    const suffix = Date.now().toString().slice(-4);
    return {
      id: `cf-${Date.now()}-${Math.floor(Math.random() * 99)}`,
      key: `${type}_${suffix}`,
      labelEn: `New ${meta.labelEn}`,
      labelBn: `নতুন ${meta.labelBn}`,
      type,
      required: false,
      colSpan: meta.defaultSpan,
      placeholderEn: type === "textarea" ? "Enter details..." : type === "date" ? "" : `Enter ${meta.labelEn.toLowerCase()}...`,
      options:
        type === "select"
          ? [
              { value: "OPTION_1", labelEn: "Option 1", labelBn: "বিকল্প ১" },
              { value: "OPTION_2", labelEn: "Option 2", labelBn: "বিকল্প ২" },
            ]
          : undefined,
    };
  };

  const addFieldAt = (type: DynamicFieldDef["type"], index?: number) => {
    if (readOnly) return;
    const next = [...fields];
    const item = createField(type);
    if (index === undefined || index < 0 || index > next.length) {
      next.push(item);
    } else {
      next.splice(index, 0, item);
    }
    onChange(next);
    setSelectedId(item.id);
    toast.success(`Added "${item.labelEn}"`);
  };

  const updateField = (id: string, patch: Partial<DynamicFieldDef>) => {
    if (readOnly) return;
    onChange(fields.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  };

  const duplicateField = (field: DynamicFieldDef) => {
    if (readOnly) return;
    const idx = fields.findIndex((f) => f.id === field.id);
    const copy: DynamicFieldDef = {
      ...field,
      id: `cf-${Date.now()}`,
      key: `${field.key}_copy_${Date.now().toString().slice(-3)}`,
      labelEn: `${field.labelEn} (Copy)`,
      labelBn: `${field.labelBn} (কপি)`,
    };
    const next = [...fields];
    next.splice(idx + 1, 0, copy);
    onChange(next);
    setSelectedId(copy.id);
  };

  const removeField = (id: string) => {
    if (readOnly) return;
    const next = fields.filter((f) => f.id !== id);
    onChange(next);
    if (selectedId === id) setSelectedId(next[0]?.id || null);
    toast.success("Field removed.");
  };

  const moveField = (idx: number, dir: -1 | 1) => {
    if (readOnly) return;
    const target = idx + dir;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    onChange(next);
    setSelectedId(item.id);
  };

  const addQuickBlock = (kind: "CONTACT" | "ADDRESS") => {
    if (readOnly) return;
    const ts = Date.now().toString().slice(-4);
    const items: DynamicFieldDef[] =
      kind === "CONTACT"
        ? [
            { id: `cf-q1-${ts}`, key: `contact_nid_${ts}`, labelEn: "National ID (NID)", labelBn: "জাতীয় পরিচয়পত্র", type: "text", required: true, colSpan: 6, placeholderEn: "10 / 13 / 17 digits" },
            { id: `cf-q2-${ts}`, key: `contact_mob_${ts}`, labelEn: "Mobile Number", labelBn: "মোবাইল নম্বর", type: "text", required: true, colSpan: 6, placeholderEn: "01XXXXXXXXX" },
          ]
        : [
            { id: `cf-q3-${ts}`, key: `addr_dist_${ts}`, labelEn: "District", labelBn: "জেলা", type: "text", required: true, colSpan: 6, placeholderEn: "e.g. Dhaka" },
            { id: `cf-q4-${ts}`, key: `addr_ward_${ts}`, labelEn: "Ward / Union", labelBn: "ওয়ার্ড / ইউনিয়ন", type: "text", required: true, colSpan: 6, placeholderEn: "e.g. Ward-15" },
            { id: `cf-q5-${ts}`, key: `addr_full_${ts}`, labelEn: "Full Street Address", labelBn: "পূর্ণ ঠিকানা", type: "textarea", required: true, colSpan: 12, placeholderEn: "House, Road, Area..." },
          ];
    onChange([...fields, ...items]);
    setSelectedId(items[0].id);
    toast.success(kind === "CONTACT" ? "Added NID + Mobile pair!" : "Added Address block!");
  };

  const handleDropOnCard = (targetIdx: number) => {
    if (readOnly) return;
    if (dragPaletteType) {
      addFieldAt(dragPaletteType, targetIdx);
    } else if (dragIndex !== null && dragIndex !== targetIdx) {
      const next = [...fields];
      const [moved] = next.splice(dragIndex, 1);
      next.splice(targetIdx, 0, moved);
      onChange(next);
      setSelectedId(moved.id);
    }
    setDragIndex(null);
    setDragOverIndex(null);
    setDragOverCanvas(false);
    setDragPaletteType(null);
  };

  const handleDropOnCanvas = () => {
    if (readOnly) return;
    if (dragPaletteType) {
      addFieldAt(dragPaletteType);
    }
    setDragIndex(null);
    setDragOverIndex(null);
    setDragOverCanvas(false);
    setDragPaletteType(null);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start w-full max-w-full overflow-x-hidden">
      {/* LEFT: Draggable Field Palette */}
      <div className="xl:col-span-2 min-w-0 rounded-xl bg-card border border-border/80 p-3 shadow-xs space-y-2">
        <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground px-1">
          {isBn ? "ফিল্ড প্যালেট (ড্র্যাগ করুন)" : "Field Palette"}
        </div>
        <div className="grid grid-cols-2 xl:grid-cols-1 gap-1.5">
          {PALETTE.map((p) => {
            const Icon = p.icon;
            return (
              <button
                key={p.type}
                type="button"
                disabled={readOnly}
                draggable={!readOnly}
                onDragStart={() => {
                  setDragPaletteType(p.type);
                  setDragIndex(null);
                }}
                onDragEnd={() => {
                  setDragPaletteType(null);
                  setDragOverIndex(null);
                }}
                onClick={() => addFieldAt(p.type)}
                className="flex items-center gap-2 px-2.5 py-2 rounded-lg border border-border bg-background hover:border-primary/60 hover:bg-primary/5 hover:translate-x-0.5 active:scale-[0.97] text-xs font-semibold text-foreground cursor-grab active:cursor-grabbing disabled:opacity-50 transition-all duration-150"
                title="Drag onto canvas or click to add"
              >
                <Icon className="size-3.5 text-primary shrink-0" />
                <span className="truncate">{isBn ? p.labelBn : p.labelEn}</span>
              </button>
            );
          })}
        </div>
        <p className="text-[10px] text-muted-foreground px-1 pt-1 leading-snug">
          {isBn
            ? "ফিল্ড ক্লিক বা ড্র্যাগ করে মাঝখানের ফর্মে ফেলুন, আর রিসাইজ/সাজান।"
            : "Click or drag a field onto the canvas. Drag cards to reorder & pick width."}
        </p>
      </div>

      {/* CENTER: Live 12-Column Drag & Drop Canvas */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (dragPaletteType) setDragOverCanvas(true);
        }}
        onDragLeave={() => setDragOverCanvas(false)}
        onDrop={handleDropOnCanvas}
        className={`xl:col-span-7 min-w-0 rounded-xl border-2 border-dashed p-4 min-h-[440px] space-y-3 transition-all duration-200 ${
          dragOverCanvas
            ? "border-primary bg-primary/8 scale-[1.005] shadow-md"
            : "border-border bg-muted/25"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-muted-foreground">
          <div className="inline-flex items-center rounded-lg bg-card border border-border p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => setCanvasMode("BUILD")}
              className={`h-7 px-2.5 rounded-md inline-flex items-center gap-1 cursor-pointer transition-all ${
                canvasMode === "BUILD"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <PencilRuler className="size-3" />
              {isBn ? "বিল্ড" : "Build"}
            </button>
            <button
              type="button"
              onClick={() => setCanvasMode("PREVIEW")}
              className={`h-7 px-2.5 rounded-md inline-flex items-center gap-1 cursor-pointer transition-all ${
                canvasMode === "PREVIEW"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Eye className="size-3" />
              {isBn ? "লাইভ প্রিভিউ" : "Live Preview"}
            </button>
          </div>
          {!readOnly && canvasMode === "BUILD" && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => addQuickBlock("CONTACT")}
                className="h-6 px-2 rounded-md border border-primary/25 bg-primary/5 hover:bg-primary/15 text-primary text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-all active:scale-95"
              >
                <Sparkles className="size-2.5" />
                + NID/Mobile
              </button>
              <button
                type="button"
                onClick={() => addQuickBlock("ADDRESS")}
                className="h-6 px-2 rounded-md border border-primary/25 bg-primary/5 hover:bg-primary/15 text-primary text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-all active:scale-95"
              >
                <Sparkles className="size-2.5" />
                + Address Block
              </button>
            </div>
          )}
        </div>

        {fields.length === 0 ? (
          <div className="rounded-lg border border-dashed border-primary/30 bg-card/60 py-20 text-center text-xs text-muted-foreground">
            {isBn
              ? "বাম দিক থেকে ফিল্ড এখানে ড্র্যাগ করুন বা ক্লিক করে যোগ করুন।"
              : "Drag a field here from the palette or click a field type to start building."}
          </div>
        ) : canvasMode === "PREVIEW" ? (
          <div className="rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-3 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border/70 pb-2">
              <span className="text-[11px] font-extrabold text-primary uppercase tracking-wider">
                {isBn ? "রিয়েল-টাইম ইন্টারঅ্যাক্টিভ ফর্ম প্রিভিউ" : "Interactive Live Form Preview"}
              </span>
              <button
                type="button"
                onClick={() => setLiveValues({})}
                className="text-[10.5px] font-bold text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {isBn ? "রিসেট" : "Reset Inputs"}
              </button>
            </div>
            <DynamicFormRenderer
              fields={fields}
              values={liveValues}
              language={isBn ? "bn" : "en"}
              onChange={(k, v) => setLiveValues((prev) => ({ ...prev, [k]: v }))}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            {fields.map((field, idx) => {
              const span = field.colSpan || (field.type === "textarea" || field.type === "checkbox" ? 12 : 6);
              const isSelected = field.id === selectedId;
              const isDragOver = dragOverIndex === idx;
              return (
                <div
                  key={field.id}
                  draggable={!readOnly}
                  onDragStart={(e) => {
                    e.stopPropagation();
                    setDragIndex(idx);
                    setDragPaletteType(null);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDragOverIndex(idx);
                  }}
                  onDragLeave={() => {
                    if (dragOverIndex === idx) setDragOverIndex(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleDropOnCard(idx);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  onClick={() => setSelectedId(field.id)}
                  className={`${SPAN_CLASS[span]} group rounded-xl bg-card border-2 p-3 transition-all duration-300 ease-out cursor-pointer animate-in fade-in zoom-in-95 ${
                    dragIndex === idx
                      ? "opacity-45 scale-[0.96] border-primary/50"
                      : isDragOver
                        ? "border-primary ring-4 ring-primary/20 bg-primary/5 scale-[1.02]"
                        : isSelected
                          ? "border-primary shadow-md ring-2 ring-primary/10"
                          : "border-border/80 hover:border-primary/40 hover:shadow-xs"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <GripVertical className="size-3.5 text-muted-foreground/60 cursor-grab shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-foreground truncate">
                          {isBn ? field.labelBn : field.labelEn}
                          {field.required && <span className="text-destructive ml-0.5">*</span>}
                        </div>
                        <div className="text-[9.5px] font-mono text-muted-foreground truncate">
                          {field.type} • {field.key}
                          {field.section ? ` • ${field.section}` : ""}
                        </div>
                      </div>
                    </div>
                    {!readOnly && (
                      <div className="flex items-center gap-0.5 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            moveField(idx, -1);
                          }}
                          className="size-6 rounded hover:bg-muted grid place-items-center text-muted-foreground hover:text-foreground cursor-pointer disabled:opacity-30"
                          title="Move earlier"
                        >
                          <ChevronLeft className="size-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === fields.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            moveField(idx, 1);
                          }}
                          className="size-6 rounded hover:bg-muted grid place-items-center text-muted-foreground hover:text-foreground cursor-pointer disabled:opacity-30"
                          title="Move later"
                        >
                          <ChevronRight className="size-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateField(field);
                          }}
                          className="size-6 rounded hover:bg-muted grid place-items-center text-muted-foreground hover:text-foreground cursor-pointer"
                          title="Duplicate"
                        >
                          <Copy className="size-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeField(field.id);
                          }}
                          className="size-6 rounded hover:bg-destructive/10 grid place-items-center text-destructive cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Mini Field Skeleton Preview */}
                  {field.type === "textarea" ? (
                    <div className="h-12 rounded-lg border border-border/70 bg-muted/20 px-2.5 py-1.5 text-[10px] text-muted-foreground">
                      {field.placeholderEn || "Multi-line text..."}
                    </div>
                  ) : field.type === "checkbox" ? (
                    <div className="flex items-center gap-2 text-[10.5px] text-muted-foreground py-1">
                      <span className="size-3.5 rounded border border-border bg-white inline-block" />
                      <span>{isBn ? field.labelBn : field.labelEn}</span>
                    </div>
                  ) : field.type === "select" ? (
                    <div className="h-8 rounded-lg border border-border/70 bg-muted/20 px-2.5 flex items-center justify-between text-[10px] text-muted-foreground">
                      <span className="truncate">
                        {(field.options || []).map((o) => o.labelEn).join(", ") || "No options"}
                      </span>
                      <span>▾</span>
                    </div>
                  ) : (
                    <div className="h-8 rounded-lg border border-border/70 bg-muted/20 px-2.5 flex items-center text-[10px] text-muted-foreground truncate">
                      {field.type === "date" ? "YYYY-MM-DD" : field.placeholderEn || `Enter ${field.type}...`}
                    </div>
                  )}

                  {/* Quick Width Toggle Pills */}
                  {!readOnly && (
                    <div className="flex items-center gap-1 mt-2 pt-2 border-t border-border/50">
                      <span className="text-[9.5px] text-muted-foreground mr-1">Width:</span>
                      {SPAN_OPTIONS.map((opt) => (
                        <button
                          key={opt.span}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateField(field.id, { colSpan: opt.span });
                          }}
                          className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold cursor-pointer ${
                            span === opt.span
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* RIGHT: Live Field Properties Inspector */}
      <div className="xl:col-span-3 min-w-0 rounded-xl bg-card border border-border/80 p-4 shadow-xs space-y-3.5 overflow-hidden">
        <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-primary border-b border-border pb-2">
          {isBn ? "ফিল্ড প্রপার্টিজ (লাইভ এডিট)" : "Field Properties Inspector"}
        </div>

        {!selectedField ? (
          <div className="py-12 text-center text-xs text-muted-foreground">
            {isBn
              ? "বিস্তারিত বদলাতে ক্যানভাসের যেকোনো ফিল্ডে ক্লিক করুন।"
              : "Click any field on the canvas to edit its label, size, type, placeholder, options & required state."}
          </div>
        ) : (
          <div
            key={selectedField.id}
            className="space-y-3 text-xs animate-in fade-in slide-in-from-right-2 duration-200"
          >
            <FormInput
              label="Label (English)"
              disabled={readOnly}
              value={selectedField.labelEn}
              onChange={(e) => updateField(selectedField.id, { labelEn: e.target.value })}
            />
            <FormInput
              label="Label (Bangla)"
              disabled={readOnly}
              value={selectedField.labelBn}
              onChange={(e) => updateField(selectedField.id, { labelBn: e.target.value })}
            />
            <div className="space-y-3">
              <FormInput
                label="Field Key"
                disabled={readOnly}
                value={selectedField.key}
                onChange={(e) =>
                  updateField(selectedField.id, {
                    key: e.target.value.replace(/\s+/g, "_"),
                  })
                }
              />
              <FormSelect
                label="Field Type"
                disabled={readOnly}
                value={selectedField.type}
                onChange={(e) => {
                  const nextType = e.target.value as DynamicFieldDef["type"];
                  updateField(selectedField.id, {
                    type: nextType,
                    options:
                      nextType === "select" && !selectedField.options?.length
                        ? [
                            { value: "OPTION_1", labelEn: "Option 1", labelBn: "বিকল্প ১" },
                            { value: "OPTION_2", labelEn: "Option 2", labelBn: "বিকল্প ২" },
                          ]
                        : selectedField.options,
                  });
                }}
                options={PALETTE.map((p) => ({ value: p.type, label: p.labelEn }))}
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-foreground">
                {isBn ? "ফিল্ডের সাইজ (গ্রিড প্রস্থ)" : "Field Size (Grid Width)"}
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {SPAN_OPTIONS.map((opt) => {
                  const active =
                    (selectedField.colSpan ||
                      (selectedField.type === "textarea" || selectedField.type === "checkbox" ? 12 : 6)) === opt.span;
                  return (
                    <button
                      key={opt.span}
                      type="button"
                      disabled={readOnly}
                      onClick={() => updateField(selectedField.id, { colSpan: opt.span })}
                      className={`h-8 rounded-lg border text-[11px] font-bold cursor-pointer ${
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <FormInput
                label="Placeholder (EN)"
                disabled={readOnly}
                value={selectedField.placeholderEn || ""}
                onChange={(e) => updateField(selectedField.id, { placeholderEn: e.target.value })}
              />
              <FormInput
                label="Section (Optional)"
                disabled={readOnly}
                value={selectedField.section || ""}
                onChange={(e) => updateField(selectedField.id, { section: e.target.value })}
                placeholder="e.g. Business Info"
              />
            </div>

            {selectedField.type === "select" && (
              <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-2">
                <div className="text-[11px] font-bold text-foreground">Dropdown Options</div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {(selectedField.options || []).map((opt, idx) => (
                    <div key={`${opt.value}-${idx}`} className="flex items-center justify-between gap-2 text-[11px] bg-card px-2 py-1 rounded border border-border/70">
                      <span className="truncate font-medium">{opt.labelEn}</span>
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={() =>
                            updateField(selectedField.id, {
                              options: (selectedField.options || []).filter((_, i) => i !== idx),
                            })
                          }
                          className="text-destructive cursor-pointer"
                          aria-label="Remove option"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {!readOnly && (
                  <div className="flex items-center gap-1.5 pt-1">
                    <input
                      type="text"
                      value={newOptionText}
                      onChange={(e) => setNewOptionText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && newOptionText.trim()) {
                          e.preventDefault();
                          const val = newOptionText.trim();
                          updateField(selectedField.id, {
                            options: [
                              ...(selectedField.options || []),
                              {
                                value: val.toUpperCase().replace(/\s+/g, "_"),
                                labelEn: val,
                                labelBn: val,
                              },
                            ],
                          });
                          setNewOptionText("");
                        }
                      }}
                      placeholder="Add option & press Enter"
                      className="flex-1 h-8 px-2.5 rounded-lg border border-border bg-card text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newOptionText.trim()) return;
                        const val = newOptionText.trim();
                        updateField(selectedField.id, {
                          options: [
                            ...(selectedField.options || []),
                            {
                              value: val.toUpperCase().replace(/\s+/g, "_"),
                              labelEn: val,
                              labelBn: val,
                            },
                          ],
                        });
                        setNewOptionText("");
                      }}
                      className="h-8 px-2.5 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold cursor-pointer inline-flex items-center"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}

            <label className="flex items-center gap-2 p-2.5 rounded-lg border border-border bg-muted/20 font-semibold cursor-pointer">
              <input
                type="checkbox"
                disabled={readOnly}
                checked={selectedField.required}
                onChange={(e) => updateField(selectedField.id, { required: e.target.checked })}
                className="size-4 accent-primary"
              />
              <span>{isBn ? "আবশ্যক ফিল্ড (Required)" : "Required field"}</span>
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
