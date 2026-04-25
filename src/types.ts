/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface HardwareSpec {
  id: string;
  name: string;
  category: "GPU" | "CPU" | "RAM" | "Motherboard" | "Storage" | "PSU" | "Phone" | "Other";
  specs: Record<string, string>;
  commonProblems: Array<{
    problem: string;
    solution: string;
  }>;
  compatibilityTags: string[];
}

export interface DetectionResult {
  id: string;
  label: string;
  confidence: number;
  bbox: [number, number, number, number]; // [x, y, width, height]
  timestamp: number;
}
