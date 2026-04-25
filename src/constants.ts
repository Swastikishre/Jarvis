/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { HardwareSpec } from "./types";

export const HARDWARE_DATABASE: HardwareSpec[] = [
  {
    id: "iphone-15-pro",
    name: "iPhone 15 Pro",
    category: "Phone",
    specs: {
      "Display": "6.1-inch Super Retina XDR",
      "Chip": "A17 Pro",
      "Memory": "8GB RAM",
      "Connector": "USB-C (USB 3)",
      "Chassis": "Titanium"
    },
    commonProblems: [
      {
        problem: "Minor thermal throttling under load",
        solution: "Update to latest iOS; avoid charging during heavy gaming."
      }
    ],
    compatibilityTags: ["ios", "usb-c", "magsafe"]
  },
  {
    id: "s24-ultra",
    name: "Samsung Galaxy S24 Ultra",
    category: "Phone",
    specs: {
      "Display": "6.8-inch Dynamic AMOLED 2X",
      "CPU": "Snapdragon 8 Gen 3 for Galaxy",
      "RAM": "12GB",
      "Storage": "256GB/512GB/1TB",
      "Battery": "5000mAh"
    },
    commonProblems: [
      {
        problem: "Vivid display profile saturation",
        solution: "Adjust Screen Mode settings to 'Vivid' and use the brightness slider for customization."
      }
    ],
    compatibilityTags: ["android", "spen", "qi2"]
  },
  {
    id: "rtx-4090",
    name: "NVIDIA GeForce RTX 4090",
    category: "GPU",
    specs: {
      "VRAM": "24GB GDDR6X",
      "Power Pins": "16-pin (12VHPWR)",
      "Length": "304mm",
      "Architecture": "Ada Lovelace",
      "TDP": "450W"
    },
    commonProblems: [
      {
        problem: "12VHPWR connector melting",
        solution: "Ensure the connector is fully seated and not bent near the terminal."
      },
      {
        problem: "Coil whine",
        solution: "Underclock the voltage or limit the frame rate in specific applications."
      }
    ],
    compatibilityTags: ["pcie-4.0", "atx-3.0"]
  },
  {
    id: "ryzen-9-7950x",
    name: "AMD Ryzen 9 7950X",
    category: "CPU",
    specs: {
      "Cores/Threads": "16/32",
      "Base Clock": "4.5GHz",
      "Boost Clock": "5.7GHz",
      "Socket": "AM5",
      "TDP": "170W"
    },
    commonProblems: [
      {
        problem: "High idle temperatures",
        solution: "Adjust PBO settings to 'Eco Mode' or set a negative curve optimizer offset."
      }
    ],
    compatibilityTags: ["am5", "ddr5"]
  },
  {
    id: "b650-motherboard",
    name: "ASUS ROG Strix B650-E",
    category: "Motherboard",
    specs: {
      "Chipset": "B650",
      "Socket": "AM5",
      "RAM Slots": "4x DDR5",
      "PCIe": "Gen 5.0 x16",
      "Form Factor": "ATX"
    },
    commonProblems: [
      {
        problem: "Long boot times",
        solution: "Enable 'Memory Context Restore' in the BIOS."
      }
    ],
    compatibilityTags: ["am5", "atx"]
  },
  {
    id: "corsair-ddr5",
    name: "Corsair Vengeance 32GB DDR5",
    category: "RAM",
    specs: {
      "Capacity": "32GB (2x16GB)",
      "Speed": "6000MHz",
      "Latency": "CL36",
      "Type": "DDR5"
    },
    commonProblems: [
      {
        problem: "XMP/EXPO instability",
        solution: "Ensure BIOs is updated to the latest version for better memory compatibility."
      }
    ],
    compatibilityTags: ["ddr5"]
  }
];

export const SYSTEM_MESSAGES = {
  BOOT_SEQUENCE: "Initializing Hardware Jarvis System...",
  SCANNING: "Neural net active. Scanning for hardware modules...",
  PART_DETECTED: "Hardware identified: ",
  COMPATIBILITY_CHECK: "Checking system alignment...",
};
