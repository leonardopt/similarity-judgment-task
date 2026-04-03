# Similarity Judgment Task

This repository contains the task implementation for an online behavioral study on perceived similarity between naturalistic images. 

The web-based `jsPsych` experiment collects three-alternative similarity judgments on AI-generated image stimuli. The production experiment is built from `src/experiment.js` with `jspsych-builder`, uses Git LFS for large stimulus assets, and can run locally for development or inside JATOS for deployment to Prolific.

## Study Context

This project belongs to a three-stage study pipeline:

1. Stage 1: synthesis and model-based perceptual scaling of the stimulus set
2. Stage 2: psychophysical validation via similarity judgements
3. Stage 3: behavioral validation in a delayed match-to-sample task

This repository is for Stage 2 infrastructure. It serves design allocation and participant submission handling used during psychophysical similarity-judgement data collection.

## Task Overview

- Each trial presents one anchor image and two probe images
- Participants choose which probe is more similar to the anchor
- The experiment includes consent, instructions, comprehension checks, practice trials, main trials, breaks, and an end screen
- The runtime supports local testing as well as JATOS/Prolific deployment

## Research Notes

- The consent flow and participant messaging are included in `assets/ui/consent_form.html`
- Participant routing is designed for Prolific recruitment and JATOS deployment
- Design-batch assignment is handled through the allocator endpoint so participants can be distributed across predefined trial sets
- Trial timing, browser constraints, and asset paths are centralized in `src/experiment_config.js`

## What This Repo Contains

- Experiment source code in `src/`
- Styling in `styles/`
- Task and training assets in `assets/`
- jsPsych build configuration via `package.json`

## Repository Structure

- `src/experiment.js`: canonical experiment entrypoint
- `src/experiment_config.js`: central configuration for timings, paths, and browser checks
- `styles/experiment.scss`: experiment styling
- `assets/design_training/`: practice-trial design JSON
- `assets/design_batches/`: main task design batches assigned by the allocator API
- `assets/stimuli_training/`: practice images
- `assets/stimuli_task/`: main stimulus set tracked with Git LFS
- `assets/ui/`: consent form and instructional UI assets

## Requirements

- Node.js 18+ recommended
- npm
- Git LFS

Install Git LFS before cloning if you want the full stimulus set:

```bash
git lfs install
git clone <repo-url>
cd similarity-judgment-task
npm install
```

## Local Development

Start the experiment locally:

```bash
npm run start
```

Create a production build:

```bash
npm run build
```

Create a JATOS-compatible package:

```bash
npm run jatos
```

When running outside JATOS, the experiment generates test participant, study, and session IDs automatically.

## Runtime Integrations

The experiment supports two runtime modes:

- Local development: generates test IDs and runs without JATOS
- JATOS + Prolific: reads `PROLIFIC_PID`, `STUDY_ID`, and `SESSION_ID` from JATOS URL parameters

During startup, the experiment also contacts the allocator endpoint at `https://similarity-judgment-task.vercel.app/` to reserve a design batch and record the participant assignment.

## Data Flow

- Practice trials are loaded from `assets/design_training/design_training.json`
- Main-task design files are fetched from `assets/design_batches/`
- Stimuli are preloaded from `assets/stimuli_training/` and `assets/stimuli_task/`
- jsPsych trial data is stored in-session and can be submitted to JATOS during breaks and at experiment end

## Citation And References

If you use this repository in academic work, please cite:

> Pettini, L., Bogler, C., Doeller, C., & Haynes, J.-D. (2025). Synthesis and perceptual scaling of high-resolution naturalistic images using Stable Diffusion. *Behavior Research Methods, 58*(1), 24.  
> https://doi.org/10.3758/s13428-025-02889-8

## Contact

For questions about the study or repository, contact [Leonardo Pettini](https://github.com/lpettini).

## Notes For Public Use

- Large assets are tracked with Git LFS; a plain Git clone without LFS will not fetch the full stimuli
- Generated folders such as `.jspsych-builder/`, `packaged/`, `build/`, and `dist/` are intentionally ignored
- Legacy or scratch assets that are not needed for the public source tree should stay untracked

## License

MIT. See `LICENSE`.
