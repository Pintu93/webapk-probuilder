/**
 * Mobile Haptics API controller wrapping navigator.vibrate with
 * distinct tactile patterns, priority handling, and motor-safe throttling.
 */

class HapticsController {
  private enabled = true;
  private lastVibrateMs = 0;
  private lastPriority = 0;

  public isSupported(): boolean {
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled && this.isSupported()) {
      try {
        navigator.vibrate(0);
      } catch {
        // Ignore browser vibration restrictions
      }
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private pulse(pattern: number | number[], priority: number, minIntervalMs: number): void {
    if (!this.enabled || !this.isSupported()) return;
    const now = performance.now();
    if (now - this.lastVibrateMs < minIntervalMs && priority <= this.lastPriority) {
      return;
    }
    this.lastVibrateMs = now;
    this.lastPriority = priority;
    try {
      navigator.vibrate(pattern);
    } catch {
      // Silently ignore if blocked prior to user gesture
    }
  }

  /** Subtle weapon recoil vibration tuned per weapon class */
  public weaponFire(weaponIdx: number): void {
    if (weaponIdx === 1) {
      // AWM Sniper: heavy crisp bolt kick
      this.pulse([28, 16, 16], 2, 120);
    } else if (weaponIdx === 2) {
      // M1887 Shotgun: punchy double-barrel blast
      this.pulse([34, 18, 22], 2, 140);
    } else {
      // AK-47 Assault Rifle: tight rhythmic staccato pulse
      this.pulse(14, 1, 70);
    }
  }

  /** Subtle confirmation tap on target hit or elimination */
  public hitConfirm(headshot: boolean, eliminated: boolean): void {
    if (eliminated) {
      this.pulse(headshot ? [22, 26, 44] : [18, 22, 32], 3, 90);
    } else if (headshot) {
      this.pulse([16, 20, 26], 2, 75);
    } else {
      this.pulse(10, 1, 65);
    }
  }

  /** Tactile impact feedback when taking bullet, zone, or lethal damage */
  public damageTaken(amount: number, lethal = false): void {
    if (lethal) {
      this.pulse([70, 35, 95], 5, 0);
      return;
    }
    if (amount >= 14) {
      this.pulse([40, 22, 28], 4, 160);
    } else {
      this.pulse([24, 16, 14], 3, 180);
    }
  }

  /** Heavy chassis impact vibration scaled by vehicle collision velocity */
  public vehicleCollision(speedMps: number, isRoadkill = false): void {
    if (isRoadkill) {
      this.pulse([42, 20, 28], 4, 180);
      return;
    }
    if (speedMps >= 22) {
      // High-speed crash
      this.pulse([58, 26, 46, 20, 28], 5, 280);
    } else if (speedMps >= 12) {
      // Medium collision
      this.pulse([36, 22, 24], 4, 260);
    } else {
      // Low-speed fender bump
      this.pulse([18, 14, 12], 3, 300);
    }
  }

  /** Subtle mechanical click for turbo boost, reload, or boarding */
  public vehicleBoost(): void {
    this.pulse([16, 14, 24], 2, 220);
  }

  public tacticalTap(): void {
    this.pulse(10, 1, 80);
  }
}

export const haptics = new HapticsController();
