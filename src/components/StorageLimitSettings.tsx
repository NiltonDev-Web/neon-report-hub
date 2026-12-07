import { useState, useEffect } from "react";
import { Settings, HardDrive, Save, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  DEFAULT_STORAGE_LIMIT_MB,
  MAX_STORAGE_LIMIT_MB,
  MIN_STORAGE_LIMIT_MB,
  SLIDER_MAX_STORAGE_MB,
  STORAGE_PRESETS_MB,
  clampStorageLimitMb,
  formatStorageMb,
  getStorageLimitConfig,
  saveStorageLimitConfig,
  type StorageLimitConfig,
} from "@/lib/storageLimit";

type Props = {
  onSave?: (config: StorageLimitConfig) => void;
};

type Unit = "MB" | "GB";

function toInputState(mb: number): { unit: Unit; raw: string } {
  if (mb >= 1024 && mb % 1024 === 0) {
    return { unit: "GB", raw: String(mb / 1024) };
  }
  return { unit: "MB", raw: String(mb) };
}

export const StorageLimitSettings = ({ onSave }: Props) => {
  const [open, setOpen] = useState(false);
  const [warnMb, setWarnMb] = useState(DEFAULT_STORAGE_LIMIT_MB);
  const [unit, setUnit] = useState<Unit>("MB");
  const [inputValue, setInputValue] = useState(String(DEFAULT_STORAGE_LIMIT_MB));

  const applyMb = (nextMb: number) => {
    const clamped = clampStorageLimitMb(nextMb);
    setWarnMb(clamped);
    const next = toInputState(clamped);
    setUnit(next.unit);
    setInputValue(next.raw);
  };

  useEffect(() => {
    if (open) {
      applyMb(getStorageLimitConfig().warnLimitMb);
    }
  }, [open]);

  const handleUnitChange = (nextUnit: Unit) => {
    if (nextUnit === unit) return;
    setUnit(nextUnit);
    if (nextUnit === "GB") {
      const gb = warnMb / 1024;
      setInputValue(Number.isInteger(gb) ? String(gb) : gb.toFixed(2));
    } else {
      setInputValue(String(warnMb));
    }
  };

  const handleManualInput = (raw: string) => {
    setInputValue(raw);
    const parsed = Number(raw.replace(",", "."));
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const mb = unit === "GB" ? parsed * 1024 : parsed;
    setWarnMb(clampStorageLimitMb(mb));
  };

  const handleSave = () => {
    const parsed = Number(inputValue.replace(",", "."));
    const candidateMb =
      Number.isFinite(parsed) && parsed > 0
        ? unit === "GB"
          ? parsed * 1024
          : parsed
        : warnMb;
    const saved = saveStorageLimitConfig({ warnLimitMb: candidateMb });
    onSave?.(saved);
    setOpen(false);
    toast.success(`Limite de armazenamento alterado para ${formatStorageMb(saved.warnLimitMb)}`);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
          title="Alterar limite de armazenamento"
          aria-label="Alterar limite de armazenamento"
        >
          <Settings className="w-3.5 h-3.5 mr-1" />
          Alterar
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md bg-background border border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display tracking-wider">
            <HardDrive className="w-5 h-5 neon-text-blue" />
            CONFIGURAR ARMAZENAMENTO
          </DialogTitle>
          <DialogDescription>
            Ajuste o espaço reservado para relatórios, fotos e importações de backup conforme a
            necessidade do seu dia a dia.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">

          <div className="space-y-2">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Atalhos rápidos
            </span>
            <div className="grid grid-cols-3 gap-2">
              {STORAGE_PRESETS_MB.map((preset) => {
                const active = warnMb === preset;
                return (
                  <Button
                    key={preset}
                    type="button"
                    variant={active ? "default" : "outline"}
                    size="sm"
                    onClick={() => applyMb(preset)}
                    className={
                      active
                        ? "bg-gradient-neon text-background font-bold"
                        : "text-xs"
                    }
                  >
                    {formatStorageMb(preset)}
                  </Button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="storage-limit-input" className="text-sm font-medium block">
              Valor personalizado ({formatStorageMb(MIN_STORAGE_LIMIT_MB)} a{" "}
              {formatStorageMb(MAX_STORAGE_LIMIT_MB)})
            </label>
            <div className="flex items-center gap-2">
              <Input
                id="storage-limit-input"
                type="number"
                inputMode="decimal"
                min={unit === "GB" ? 0.1 : MIN_STORAGE_LIMIT_MB}
                max={unit === "GB" ? MAX_STORAGE_LIMIT_MB / 1024 : MAX_STORAGE_LIMIT_MB}
                step={unit === "GB" ? "0.5" : "50"}
                value={inputValue}
                onChange={(e) => handleManualInput(e.target.value)}
                className="tabular-nums"
              />
              <div className="flex rounded-md border border-border overflow-hidden shrink-0">
                {(["MB", "GB"] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => handleUnitChange(u)}
                    className={`px-3 py-2 text-xs font-semibold transition-colors ${
                      unit === u
                        ? "bg-primary text-primary-foreground"
                        : "bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Ajuste fino (até 10 GB)</span>
              <span className="text-sm font-bold neon-text-lime tabular-nums">
                {formatStorageMb(warnMb)}
              </span>
            </div>

            <Slider
              min={MIN_STORAGE_LIMIT_MB}
              max={SLIDER_MAX_STORAGE_MB}
              step={50}
              value={[Math.min(warnMb, SLIDER_MAX_STORAGE_MB)]}
              onValueChange={([v]) => applyMb(v)}
              className="w-full"
            />

            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{formatStorageMb(MIN_STORAGE_LIMIT_MB)}</span>
              <span>{formatStorageMb(SLIDER_MAX_STORAGE_MB)}</span>
            </div>
          </div>

          <div className="rounded-md border border-border bg-muted/30 p-3 space-y-1 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">Como funciona:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>
                <span className="text-yellow-300">Alerta amarelo</span> ao atingir{" "}
                <strong>75%</strong> do limite configurado.
              </li>
              <li>
                <span className="text-destructive">Alerta vermelho</span> ao atingir{" "}
                <strong>90%</strong> do limite configurado.
              </li>
              <li>O limite configurado também ajusta o tamanho máximo aceito na importação de backups.</li>
            </ul>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => applyMb(DEFAULT_STORAGE_LIMIT_MB)}
              className="text-xs text-muted-foreground"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              Padrão ({formatStorageMb(DEFAULT_STORAGE_LIMIT_MB)})
            </Button>

            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="button" size="sm" onClick={handleSave} className="bg-gradient-neon text-background font-bold">
                <Save className="w-4 h-4 mr-1" />
                Salvar
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
