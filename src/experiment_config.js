/**
 * @file experiment_config.js
 * Centralised configuration for the Similarity Judgment Task.
 *
 * Edit this file to adjust timing, response keys, block structure, and
 * asset paths without touching the main experiment logic.
 */

export const experimentConfig = {
  title: "Similarity Judgment Task",
  version: "prolific",

  assetPaths: {
    // JSON file listing all practice trial definitions
    designFileTraining: "assets/design_training/design_training.json",
    // Folder containing the main task stimuli (excluded from git)
    stimuliFolder: "assets/stimuli_task/",
  },

  trialSettings: {
    fixationDuration: 500,        // ms
    feedbackDuration: 1000,       // ms — how long the post-trial feedback is shown
    maxResponseTime: 5000,        // ms — triggers a speed warning if exceeded
    predefinedITIs: [500, 600, 700, 800, 900, 1000], // inter-trial intervals (ms), sampled uniformly
    choices: ["f", "j"],          // left / right response keys
    breakInterval: 48,            // number of main trials between rest breaks
    totalBlocks: 6,
    minPerBlock: 3,               // approximate minutes per block (shown in instructions)
  },

  browserCheck: {
    requiredBrowser: "chrome",
    minScreenWidth: 800,
    minScreenHeight: 600,
  },
};
