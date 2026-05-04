import { describe, expect, it, vi } from "vitest";
import { playNotificationSound, SOUND_LABELS } from "./sounds";

describe("sounds", () => {
  it("labels exist for backend sound ids", () => {
    expect(SOUND_LABELS["soft-bell"]).toBeDefined();
    expect(SOUND_LABELS["digital-ping"]).toBeDefined();
  });

  it("playNotificationSound does not throw with mocked AudioContext", () => {
    const start = vi.fn();
    const stop = vi.fn();
    const connect = vi.fn();
    const osc = { type: "sine", frequency: { value: 0 }, connect, start, stop };
    const gain = { gain: { value: 0, exponentialRampToValueAtTime: vi.fn() }, connect };
    connect.mockImplementation(() => gain);
    gain.connect.mockImplementation(() => ({}));

    class FakeCtx {
      state = "running" as AudioContextState;
      currentTime = 0;
      destination = {};
      resume = vi.fn().mockResolvedValue(undefined);
      createOscillator = () => osc as unknown as OscillatorNode;
      createGain = () => gain as unknown as GainNode;
    }

    vi.stubGlobal("AudioContext", FakeCtx as unknown as typeof AudioContext);

    expect(() => playNotificationSound("soft-bell")).not.toThrow();
    expect(() => playNotificationSound("unknown-sound")).not.toThrow();

    vi.unstubAllGlobals();
  });
});
