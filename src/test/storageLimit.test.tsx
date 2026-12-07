import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import {
  DEFAULT_STORAGE_LIMIT_MB,
  MAX_STORAGE_LIMIT_MB,
  MIN_STORAGE_LIMIT_MB,
  STORAGE_LIMIT_KEY,
  formatStorageMb,
  getStorageLimitConfig,
  saveStorageLimitConfig,
} from "@/lib/storageLimit";
import { getMaxImportBytes } from "@/lib/storage";
import { StorageUsagePanel } from "@/components/StorageUsagePanel";

// Mock ResizeObserver for Radix Slider in jsdom
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverMock;

describe("storageLimit helpers", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("returns default limit when localStorage is empty or invalid", () => {
    expect(getStorageLimitConfig()).toEqual({ warnLimitMb: DEFAULT_STORAGE_LIMIT_MB });
    localStorage.setItem(STORAGE_LIMIT_KEY, "invalid");
    expect(getStorageLimitConfig()).toEqual({ warnLimitMb: DEFAULT_STORAGE_LIMIT_MB });
    localStorage.setItem(STORAGE_LIMIT_KEY, "10");
    expect(getStorageLimitConfig()).toEqual({ warnLimitMb: DEFAULT_STORAGE_LIMIT_MB });
  });

  it("persists and clamps values within supported bounds", () => {
    expect(saveStorageLimitConfig({ warnLimitMb: 2048 })).toEqual({ warnLimitMb: 2048 });
    expect(getStorageLimitConfig()).toEqual({ warnLimitMb: 2048 });

    expect(saveStorageLimitConfig({ warnLimitMb: 5 })).toEqual({ warnLimitMb: MIN_STORAGE_LIMIT_MB });
    expect(saveStorageLimitConfig({ warnLimitMb: 999999 })).toEqual({ warnLimitMb: MAX_STORAGE_LIMIT_MB });
  });

  it("formats MB and GB labels cleanly", () => {
    expect(formatStorageMb(250)).toBe("250 MB");
    expect(formatStorageMb(1024)).toBe("1 GB");
    expect(formatStorageMb(1536)).toBe("1.5 GB");
  });

  it("scales backup import cap with configured limit while preserving 50 MB floor", () => {
    expect(getMaxImportBytes()).toBe(500 * 1024 * 1024);
    saveStorageLimitConfig({ warnLimitMb: 2048 });
    expect(getMaxImportBytes()).toBe(2048 * 1024 * 1024);
  });
});

describe("StorageUsagePanel", () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(navigator, "storage", {
      configurable: true,
      value: {
        estimate: vi.fn().mockResolvedValue({
          usage: 400 * 1024 * 1024, // 400 MB used
          quota: 4096 * 1024 * 1024, // 4 GB system quota
        }),
      },
    });
  });

  it("shows alert when usage exceeds 75% of configured limit and updates when user changes limit", async () => {
    render(<StorageUsagePanel />);

    // Default limit is 500 MB; 400 MB / 500 MB = 80.0% -> warn
    await waitFor(() => {
      expect(screen.getByText(/80\.0%/)).toBeInTheDocument();
    });
    expect(screen.getByText(/mais de 75%/)).toBeInTheDocument();

    // Open storage limit dialog and pick 2 GB preset
    fireEvent.click(screen.getByRole("button", { name: /Alterar limite de armazenamento/i }));
    fireEvent.click(screen.getByRole("button", { name: "2 GB" }));
    fireEvent.click(screen.getByRole("button", { name: /Salvar/i }));

    // 400 MB / 2048 MB = 19.5% -> ok
    await waitFor(() => {
      expect(screen.getByText(/19\.5%/)).toBeInTheDocument();
    });
    expect(screen.getByText(/Espaço suficiente disponível\./)).toBeInTheDocument();
    expect(getStorageLimitConfig()).toEqual({ warnLimitMb: 2048 });
  });
});
