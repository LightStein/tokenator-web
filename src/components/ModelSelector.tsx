import { useCallback, useEffect, useRef, useState } from "react";
import type { Model } from "@/types";
import { getModels } from "@/api/models";

interface ModelSelectorProps {
  selectedModel: string;
  onSelect: (modelId: string) => void;
}

export function ModelSelector({ selectedModel, onSelect }: ModelSelectorProps) {
  const [models, setModels] = useState<Model[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function fetchModels() {
      try {
        const data = await getModels();
        setModels(data);
        // Auto-select first model if none selected
        if (!selectedModel && data.length > 0 && data[0]) {
          onSelect(data[0].model_id);
        }
      } catch {
        // Use a fallback model for Phase 1
        setModels([
          {
            model_id: "qwen2.5-72b-gptq-int4",
            display_name: "Qwen 2.5 72B",
            parameters: "72B",
            quantization: "GPTQ-Int4",
            available_nodes: 0,
            pipeline_depth: 6,
            cost_per_token: 6,
            status: "available",
          },
        ]);
        if (!selectedModel) {
          onSelect("qwen2.5-72b-gptq-int4");
        }
      } finally {
        setIsLoading(false);
      }
    }
    fetchModels();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selected = models.find((m) => m.model_id === selectedModel);

  const handleSelect = useCallback(
    (modelId: string) => {
      onSelect(modelId);
      setIsOpen(false);
    },
    [onSelect],
  );

  const statusColor = (status: string) => {
    switch (status) {
      case "available":
        return "bg-credit-green";
      case "degraded":
        return "bg-credit-amber";
      default:
        return "bg-credit-red";
    }
  };

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-lg bg-surface px-3 py-1.5 text-sm text-gray-200 transition-colors hover:bg-surface-hover"
        disabled={isLoading}
      >
        {selected && (
          <span
            className={`h-2 w-2 rounded-full ${statusColor(selected.status)}`}
          />
        )}
        <span>{selected?.display_name ?? "Select model"}</span>
        <ChevronIcon isOpen={isOpen} />
      </button>

      {isOpen && models.length > 0 && (
        <div className="absolute left-0 top-full z-50 mt-1 min-w-[280px] rounded-lg border border-border bg-surface-hover shadow-xl">
          {models.map((model) => (
            <button
              key={model.model_id}
              onClick={() => handleSelect(model.model_id)}
              className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-active ${
                model.model_id === selectedModel ? "bg-surface-active" : ""
              }`}
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${statusColor(model.status)}`}
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-gray-200">
                  {model.display_name}
                </div>
                <div className="text-xs text-gray-500">
                  {model.parameters} / {model.quantization} /{" "}
                  {model.cost_per_token} credits/token
                </div>
              </div>
              {model.model_id === selectedModel && (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="shrink-0 text-accent"
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ChevronIcon({ isOpen }: { isOpen: boolean }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
