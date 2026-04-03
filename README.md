# Similarity Judgment Task Experiment

This project contains a web-based experiment designed to estimate the similarity function between given images, implemented using the jsPsych library.

## Overview

Participants in the experiment are asked to judge which of two images is most similar to a reference image. The experiment includes a series of trials, each presenting a fixation target followed by a set of images to compare. Participants' responses and reaction times are recorded for analysis.

## Getting Started

To run the experiment locally, you will need to have a web server set up. If you do not have a web server, you can use server software like Apache or Nginx, or for development purposes, you can use a simple HTTP server in Python.

### Prerequisites

- A modern web browser (the experiment is optimized for Google Chrome).
- A local or remote web server.
- [Node.js](https://nodejs.org/) (optional, for development purposes).

### Installation

1. Clone the repository to your local machine or download the ZIP file and extract it.
2. Place the contents of the repository in your web server's root directory.
3. Ensure the `assets` directory contains all the necessary images and the `design-001.json` file with the trial design.

### Running the Experiment

1. Open your web browser and navigate to the experiment's index page (e.g., `http://localhost/index.html` if running on a local server).
2. The experiment will begin with a consent form, followed by instructions, and then the main task.

## Experiment Structure

The experiment is divided into several sections:
- A consent form (`consent_form.html`).
- Instruction screens.
- Practice trials.
- Main task trials.
- A break screen that appears every 60 trials.
- An end screen that thanks the participant and ends the experiment.

## Customization

To customize the experiment, edit the `design-001.json` file to change the trials and the `styles/experiment.scss` file to alter the styling.

## Data Collection

The responses are saved locally as a CSV file which can be configured in the `experiment.js` file. 

## Contributing

Contributions to the project are welcome. Please fork the repository and submit a pull request with your changes.

## License

This project is open-sourced under the MIT License. See the LICENSE file for more details.

## Contact

For questions and feedback, please contact [Leonardo Pettini](https://github.com/lpettini).

## Acknowledgments

- [jsPsych](https://www.jspsych.org/) library for providing the framework to build this experiment.
- Participants and contributors who have helped to improve the experiment.
