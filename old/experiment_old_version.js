/**
 * @title Similarity Judgment Task
 * @description Estimate similarity function between given images.
 * @version 4.0.0
 *
 * @assets assets/
 */

// Import stylesheet
import "../styles/experiment.scss";

import jsPsychFullscreen from "@jspsych/plugin-fullscreen";
import jsPsychHtmlKeyboardResponse from "@jspsych/plugin-html-keyboard-response";
import jsPsychPreload from "@jspsych/plugin-preload";
import jsPsychExternalHtml from "@jspsych/plugin-external-html";
import jsPsychInstructions from "@jspsych/plugin-instructions";
import jsPsychSurveyText from "@jspsych/plugin-survey-text";
import jsPsychCallFunction from '@jspsych/plugin-call-function';

import { initJsPsych } from "jspsych";
import { experimentConfig } from "../src/experiment_config.js";

/**
 * This function will be executed by jsPsych Builder and is expected to run the jsPsych experiment
 *
 * @type {import("jspsych-builder").RunFunction}
 */
export async function run({
  assetPaths,
  input = {},
  environment,
  title,
  version,
}) {
  // Unpack configuration variables
  const { trialSettings, browserCheck } = experimentConfig;
  const designFileTraining = experimentConfig.assetPaths.designFileTraining;
  // const designFile = experimentConfig.assetPaths.designFile;
  const stimuliFolder = experimentConfig.assetPaths.stimuliFolder;
  const {
    fixationDuration,
    feedbackDuration,
    // maxResponseTime,
    predefinedITIs,
    choices,
    breakInterval,
  } = trialSettings;

  // URLs for the FastAPI endpoints --
  // This will have to be the Vercel URL. Localhost only for development
  // const getURL = 'http://127.0.0.1:8000/select_random_design';
  // const sendURL = 'http://127.0.0.1:8000/submit_participant_data';

  const getURL = "https://similarity-judgment-task.vercel.app/";
  const sendURL = "https://similarity-judgment-task.vercel.app/";

  // Variable to store the selected design name
  let selectedDesignName = "";

  // GET REQUEST
  async function fetchAndSetDesignName() {
    try {
      // Fetch design name
      const response = await fetch(getURL);
      if (!response.ok) {
        throw new Error(
          `HTTP error when fetching design! Status: ${response.status}`
        );
      }
      const data = await response.json();
      selectedDesignName = data.design_file_name; 
      console.log("Received design name:", selectedDesignName);
      jsPsych.data.addProperties({ db_design_file: selectedDesignName });

    } catch (error) {
      console.error("Error in the GET request:", error);
    }
  }

  // POST REQUEST
  async function sendParticipantData(participantID, studyID, sessionID) {
    try {
      // Ensure design name is fetched and valid
      if (!selectedDesignName) {
        console.log("Design name not set. Fetching now...");
        await fetchAndSetDesignName();
        // Double-check after fetching; throw if still not set
        if (!selectedDesignName) {
          throw new Error("Design name is not defined after fetching.");
        }
      }

      // Prepare data to be sent
      const sendData = {
        participant_id: participantID,
        study_id: studyID,
        session_id: sessionID,
        design_file_name: selectedDesignName,
      };

      // Send participant data
      const response = await fetch(sendURL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(sendData),
      });

      if (!response.ok) {
        // Try to parse error details from response
        let errorInfo = "";
        try {
          const errorData = await response.json();
          errorInfo = errorData.message || JSON.stringify(errorData); // Customize this depending on the error structure
        } catch (parseError) {
          errorInfo = `Unable to parse server response: ${parseError}`;
        }
        throw new Error(
          `HTTP error when sending data! Status: ${response.status}. ${errorInfo}`
        );
      }

      const responseData = await response.json();
      console.log("Response from server:", responseData);
    } catch (error) {
      console.error("Error in the POST request:", error);
    }
  }

  // Request from and send data to Database
  var databaseInteraction = {
    type: jsPsychCallFunction,
    func: () => {
      // Within JATOS/Prolific
      if (typeof jatos !== "undefined") {
        console.log('Scraping information from JATOS URL')
        var participantID = jatos.urlQueryParameters.PROLIFIC_PID;
        var studyID = jatos.urlQueryParameters.STUDY_ID
        var sessionID = jatos.urlQueryParameters.SESSION_ID
    
        console.log('Prolific participant ID:', participantID)
        console.log('Prolific study ID:', studyID)
        console.log('Prolific session ID:', sessionID)

        
      //for local development ouside JATOS
      } else {

        console.warn('Attention: Participant ID not found in the URL. Generating a test ID.');
        // Generate ID based on date and time
        const now = new Date();
        const timestamp = now.getTime(); 
        participantID = 'participant_TEST_' + timestamp; 
        studyID = 'study_TEST';
        sessionID = 'session_TEST';
        console.log('Generated test participant ID:', participantID);
        console.log('Generated test study ID:', studyID);
        console.log('Generated test session ID:', sessionID);
        }
      
      // Add info
      jsPsych.data.addProperties({ prolific_participant_id: participantID });
      jsPsych.data.addProperties({ prolific_study_id: studyID });
      jsPsych.data.addProperties({ prolific_session_id: sessionID });


      // Fetch design
      fetchAndSetDesignName().then(() => {
        sendParticipantData(participantID, studyID, sessionID);
      });
    },
    data: {
      task: 'fetch-and-send-data'
    },
    on_finish: function () {
      console.log('Data fetched successfully');
    }
  };

  var jsPsych = initJsPsych({
    use_webaudio: false,
    on_interaction_data_update: function (data) {
      console.log(JSON.stringify(data));
      if (data.event == "fullscreenexit") {
        console.log("exited fullscreen");
        jsPsych.pauseExperiment();
        console.log("experiment paused.");
        // hide the contents of the current trial
        jsPsych.getDisplayElement().style.visibility = "hidden";
        // add a div that contains a message and button to re-enter fullscreen
        jsPsych
          .getDisplayElement()
          .insertAdjacentHTML(
            "beforebegin",
            '<div id="message-div" style="margin: auto; width: 100%; text-align: center;">' +
              "<p>Please remain in fullscreen mode during the task.</p>" +
              "<p>Click the button below, you will enter fullscreen mode.</p>" +
              '<button id="jspsych-fullscreen-btn" class="jspsych-btn">Continue</button></div>'
          );
        // call the request fullscreen function when the button is clicked
        document
          .querySelector("#jspsych-fullscreen-btn")
          .addEventListener("click", function () {
            var element = document.documentElement;
            if (element.requestFullscreen) {
              element.requestFullscreen();
            } else if (element.mozRequestFullScreen) {
              element.mozRequestFullScreen();
            } else if (element.webkitRequestFullscreen) {
              element.webkitRequestFullscreen();
            } else if (element.msRequestFullscreen) {
              element.msRequestFullscreen();
            }
          });
        // Temporarily show the cursor for the entire page
        document.body.classList.add("show-cursor");
        document.documentElement.classList.add("show-cursor");
        /// Initialize a flag to indicate whether the experiment is active
        let experimentIsActive = true;

        // Add an event listener for handling immediate exit
        window.addEventListener("keydown", function (e) {
          if (e.key === "Escape" && experimentIsActive) {
            e.preventDefault(); // Prevent any default behavior associated with the Escape key
            var isConfirmed = confirm(
              "Are you sure you want to exit the experiment?"
            );
            if (isConfirmed) {
              // End the experiment here
              experimentIsActive = false; // Set the flag to false as the experiment is ending
              var msg_div = document.querySelector("#message-div");
              if (msg_div !== null) {
                // remove the message
                msg_div.remove();
                // hide the cursor again for the entire page
                document.body.classList.remove("show-cursor");
                document.documentElement.classList.remove("show-cursor");
              }
              // show the contents of the current trial again
              jsPsych.getDisplayElement().style.visibility = "visible";
              jsPsych.resumeExperiment();
              jsPsych.endExperiment("You have exited the experiment.");
            }
          }
        }); // Keep the listener active but add a check for experimentIsActive

        // { once: true }
      }
      if (data.event == "fullscreenenter") {
        console.log("entered fullscreen");
        // when entering fullscreen, check to see if the participant is re-entering fullscreen,
        // i.e., the 'please enter fullscreen' message is on the page
        var msg_div = document.querySelector("#message-div");
        if (msg_div !== null) {
          // remove the message
          msg_div.remove();
          // hide the cursor again for the entire page
          document.body.classList.remove("show-cursor");
          document.documentElement.classList.remove("show-cursor");
        }
        // Introduce a pause before resuming the experiment
        setTimeout(() => {
          jsPsych.getDisplayElement().style.visibility = "visible";
          jsPsych.resumeExperiment();
          console.log("experiment resumed.");
        }, 1000); // Pause for 1000 milliseconds before resuming
      }
    },
    on_finish: function () {
      // Collect interaction data before ending the experiment
      collectInteractionData();

      // Combine the interaction data from all trials
      var combinedInteractionData = [].concat.apply([], allInteractionData);
      console.log("Combined Interaction Data:", combinedInteractionData); // Add this line
      // Parse the combined interaction data string to convert it to a JSON array
      var parsedInteractionData = JSON.parse(combinedInteractionData[0]);
      // Save the combined interaction data in jsPsych data
      jsPsych.data.get().addToLast({ interactionData: parsedInteractionData });

      // Save main experiment data
      // jsPsych.data.get().localSave("csv", "experiment_data.csv");
      // Convert the jsPsych data to JSON
      var jsonData = jsPsych.data.get().json();

      // End the experiment with a message
      jsPsych.endExperiment(
        "The experiment is now complete. Thank you for your participation."
      );
    },
  });

  // Define a variable to keep track of the experiment status
  var experimentRunning = true;

  // Initialize an array to store interaction data
  var allInteractionData = [];

  // Define a function to collect and store interaction data
  function collectInteractionData() {
    var interactionData = jsPsych.data.getInteractionData().json();
    console.log("Collected Interaction Data:", interactionData); // Add this line
    allInteractionData.push(interactionData);
  }


  var check_browser = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: function() {
        var userAgent = navigator.userAgent;
        var isChrome = /Chrome/.test(userAgent) && /Google Inc/.test(navigator.vendor);
        var isMobile = /Mobi|Android/i.test(userAgent);
        if (isMobile) {
            return "<p>You must use a desktop/laptop computer to participate in this experiment.</p>";
        } else if (!isChrome) {
            return "<p>You must use Chrome as your browser to complete this experiment.</p>";
        }
        // No message if criteria are met, and auto-advance
        return "";
    },
    choices: "NO_KEYS", // No keys allowed
    trial_duration: function() {
        var userAgent = navigator.userAgent;
        var isChrome = /Chrome/.test(userAgent) && /Google Inc/.test(navigator.vendor);
        var isMobile = /Mobi|Android/i.test(userAgent);
        if (!isMobile && isChrome) {
            return 500; // Move on quickly if conditions are right
        }
        return null; // Otherwise, stay on the page indefinitely
    },
    on_finish: function(data) {
        var userAgent = navigator.userAgent;
        var isChrome = /Chrome/.test(userAgent) && /Google Inc/.test(navigator.vendor);
        var isMobile = /Mobi|Android/i.test(userAgent);
        if (isMobile || !isChrome) {
            jsPsych.endExperiment("<p>Your current setup does not meet the requirements for this experiment.</p>");
        }
    }
  };

  // Load training design
  const design_training_response = await fetch(designFileTraining);
  const trialDesignTraining = await design_training_response.json();
  // Extract unique image filenames
  const imageFilenamesTraining = new Set();
  trialDesignTraining.forEach((trialTraining) => {
    imageFilenamesTraining.add(trialTraining.anchor);
    imageFilenamesTraining.add(trialTraining.probe1);
    imageFilenamesTraining.add(trialTraining.probe2);
  });
  // Convert the Set to an Array and prepend the folder path
  const imagesToPreloadTraining = Array.from(imageFilenamesTraining).map(
    (filename) => `assets/stimuli_training/${filename}.png`
  );

  // Load and parse the design JSON file
  console.log(`try to get assets/design_batches/${selectedDesignName}`)
  const design_response = await fetch(`assets/design_batches/${selectedDesignName}`);
  console.log(`Design file loaded succesfully from assets/design_batches/${selectedDesignName}`)
  const trialDesign = await design_response.json();
  // Extract unique image filenames
  const imageFilenames = new Set();
  trialDesign.forEach((trial) => {
    imageFilenames.add(trial.anchor);
    imageFilenames.add(trial.probe1);
    imageFilenames.add(trial.probe2);
  });
  const totalTrials = trialDesign.length;
  console.log("Total number of trials:", totalTrials);

  // Convert the Set to an Array and prepend the folder path
  const imagesToPreload = Array.from(imageFilenames).map(
    (filename) => `assets/stimuli_task/${filename}.png`
  );
  // Add other assets manually
  imagesToPreload.push("assets/procedural/fixation_target.png");
  imagesToPreload.push("assets/ui/instructions_example_trial.png");
  jsPsych.data.addProperties({ design_file_test: designFile });

  // Log information in the console
  console.log(
    "Images to preload for training:",
    imagesToPreloadTraining.sort()
  );
  console.log("Images to preload for experiment:", imagesToPreload.sort());

  // Preload assets
  var preload = {
    type: jsPsychPreload,
    images: [imagesToPreload, imagesToPreloadTraining],
    show_progress_bar: true,
    message: "Please wait while the experiment loads.",
    error_message:
      "The experiment failed to load. Please contact the researcher.",
  };

  var should_be_in_fullscreen = false;
  var enter_fullscreen = {
    type: jsPsychFullscreen,
    fullscreen_mode: true,
    on_start: function () {
      should_be_in_fullscreen = true; //
    },
  };

  // sample function that might be used to check if a participant has given
  // consent to participate.
  var check_consent = function (elem) {
    if (document.getElementById("consent_checkbox").checked) {
      return true;
    } else {
      alert(
        "If you wish to participate, you must check the box next to the statement 'I agree to participate in this study.'"
      );
      return false;
    }
  };

  // Define a trial to display the consent form (after fullscreen setup)
  var show_consent_form = {
    type: jsPsychExternalHtml,
    url: "assets/ui/consent_form.html",
    cont_btn: "start",
    check_fn: check_consent, // Only execute the consent check if this trial is reached
  };

  /* Show instructions */

  var instructions = {
    type: jsPsychInstructions,
    pages: [
      "Welcome to the Similarity Judgment experiment!<br><br>" +
        "As a participant, your insights will help us understand how we compare and relate visual information.<br>" +
        "We truly appreciate your contribution.",

      "In every trial, you will see <b>three images</b>: one on top and two on the bottom.<br>" +
        "<br>" +
        '<img src="assets/ui/instructions_example_trial.png"></img>' +
        "<br>" +
        "Your task is to judge which of two images on the bottom is most similar to the image on the top.",

      `Use "${choices[0]}" and "${choices[1]}" to make your choice.` +
        "<br>" +
        '<img src="assets/ui/instructions_example_trial.png"></img>' +
        "<br>" +
        `If you think the image on the left is the most similar to the image on the top, press "${choices[0]}" <br>If you think the image on the right is the most similar to the image on the top, press "${choices[1]}" <br>` +
        "Please try to always respond within 5 seconds. If you're not sure, just answer with your best guess.",

      `Before starting the real experiment, you will perform a few practice trials to get familiar with the task.<br>` +
        `The experiment will consist of ${totalTrials} trials.<br>You will be able to take a short break every ${breakInterval} trials.`,

      "At the end of the experiment, we will share a fun fact with you!",
    ],
    button_label_next: "Continue",
    button_label_previous: "Go back",
    show_clickable_nav: true,
  };

  var attentionCheck = {
    type: jsPsychSurveyText,
    questions: [
      {
        prompt:
          "To confirm your understanding of the instructions: What should you press if you think the image on the left is more similar to the reference image?",
        name: "attentionCheckResponse",
        required: true,
        rows: 1,
        columns: 10,
      },
    ],
    button_label: "Submit",
    on_finish: function (data) {
      // Initialize a variable to hold the response. Default to an empty string.
      var response = "";

      // Check if data.response exists and if it has the 'attentionCheckResponse' property
      if (data.response && "attentionCheckResponse" in data.response) {
        // If so, safely extract the response, trim it, and convert to lowercase
        response = data.response.attentionCheckResponse.trim().toLowerCase();
      } else {
        // Log or handle the case where response data is missing
        console.error("Response data is missing or the trial was aborted.");
        // Optionally, handle the specific scenario of an aborted trial
        if (data.response === undefined) {
          console.log("Trial was likely aborted.");
        }
      }

      var lastTrialIndex = jsPsych.data.get().count() - 1;
      var lastTrialData = jsPsych.data.get().values()[lastTrialIndex];
      lastTrialData.correctResponse = response === choices[0]; // Assuming 'choices[0]' is your expected correct response
    },
  };

  var attentionCheck2 = {
    type: jsPsychSurveyText,
    questions: [
      {
        prompt:
          "What should you press if you think the image on the right is more similar to the reference image?",
        name: "attentionCheckResponse",
        required: true,
        rows: 1,
        columns: 10,
      },
    ],
    button_label: "Submit",
    on_finish: function (data) {
      // Initialize a variable to hold the response. Default to an empty string.
      var response = "";

      // Check if data.response exists and if it has the 'attentionCheckResponse' property
      if (data.response && "attentionCheckResponse" in data.response) {
        // If so, safely extract the response, trim it, and convert to lowercase
        response = data.response.attentionCheckResponse.trim().toLowerCase();
      } else {
        // Log or handle the case where response data is missing
        console.error("Response data is missing or the trial was aborted.");
        // Optionally, handle the specific scenario of an aborted trial
        if (data.response === undefined) {
          console.log("Trial was likely aborted.");
        }
      }
      var lastTrialIndex = jsPsych.data.get().count() - 1;
      var lastTrialData = jsPsych.data.get().values()[lastTrialIndex];
      lastTrialData.correctResponse = response === choices[1]; // Assuming 'choices[0]' is your expected correct response
    },
  };

  var feedbackAttentionCheck = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: function () {
      var lastTrialData = jsPsych.data.getLastTrialData().values()[0];
      if (lastTrialData.correctResponse) {
        // Change this message to your desired feedback for a correct response
        return "<p style='font-size: 20px; color: green;'>Great job, that's correct!</p>";
      } else {
        // Change this message to your desired feedback for an incorrect response
        return "<p style='font-size: 20px; color: red;'>Oops, that's not right. Try again!</p>";
      }
    },
    choices: "NO_KEYS",
    trial_duration: 1000, // Adjust duration as needed
  };

  var loopAttentionCheck = {
    timeline: [attentionCheck, feedbackAttentionCheck],
    loop_function: function () {
      // Retrieve the last two trials data
      var lastTwoTrialsData = jsPsych.data.get().last(2).values();

      // Check if there are at least two trials
      if (lastTwoTrialsData.length >= 2) {
        // Get the attention check trial data, which is the second to last trial
        var attentionCheckData = lastTwoTrialsData[0];

        // Log the data for debugging (optional)
        console.log("Attention Check Data:", attentionCheckData);

        // Continue the loop only if the response in the attention check was incorrect
        return !attentionCheckData.correctResponse;
      } else {
        // If there are not enough trials, log an error and exit the loop
        console.error("Not enough trial data found.");
        return false;
      }
    },
  };

  var loopAttentionCheck2 = {
    timeline: [attentionCheck2, feedbackAttentionCheck],
    loop_function: function () {
      // Retrieve the last two trials data
      var lastTwoTrialsData = jsPsych.data.get().last(2).values();

      // Check if there are at least two trials
      if (lastTwoTrialsData.length >= 2) {
        // Get the attention check trial data, which is the second to last trial
        var attentionCheckData = lastTwoTrialsData[0];

        // Log the data for debugging (optional)
        console.log("Attention Check Data:", attentionCheckData);

        // Continue the loop only if the response in the attention check was incorrect
        return !attentionCheckData.correctResponse;
      } else {
        // If there are not enough trials, log an error and exit the loop
        console.error("Not enough trial data found.");
        return false;
      }
    },
  };
  
  var practice_start = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus:
      '<p>You are about to start the practice trials!<br>Please place your fingers on the response keys "f" and "j" <br> Press the spacebar when you are ready to.</p>',
    data: {
      task: "practice_start",
    },
  };

  var main_task_start = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `<p>The practice trials have ended!<br>Now you will do the actual experiment. Please try to keep your focus on the task and to do it as well as you can. 
      <p>Press the space bar to begin the experiment.</p>
      <p>Good luck!</p>`,
    data: {
      task: "main_task_start",
    },
  };

  var breakCounter = 0;

  var fixation = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus:
      '<img src="assets/procedural/fixation_target.png" class="fixation-dot">',
    choices: "NO_KEYS",
    trial_duration: function () {
      // Select a random ITI duration from the predefined array
      var random_index = Math.floor(Math.random() * predefinedITIs.length);
      var selected_ITI = predefinedITIs[random_index];
      console.log("Selected ITI " + selected_ITI);
      return selected_ITI;
    },
    data: function () {
      return {
        trial_n: jsPsych.timelineVariable("trial_n"),
        task: "fixation",
      };
    },
    on_start: function (trial) {
      // Apply the 'hidden-cursor' class to the body element
      document.body.classList.add("hidden-cursor");
    },
  };

  // Training
  var trialTraining = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: function () {
      // Dynamic image paths for each trial
      const anchorImage = `assets/stimuli_training/${jsPsych.timelineVariable(
        "anchor"
      )}.png`;
      const probe1Image = `assets/stimuli_training/${jsPsych.timelineVariable(
        "probe1"
      )}.png`;
      const probe2Image = `assets/stimuli_training/${jsPsych.timelineVariable(
        "probe2"
      )}.png`;

      // Constructing the HTML for the stimulus
      return `
      <div id="trial-container">
        <img src="assets/procedural/fixation_target.png" class="fixation-dot">
        <img src="${anchorImage}" class="anchor-image trial-image">
        <img src="${probe1Image}" class="probe-image-left trial-image">
        <img src="${probe2Image}" class="probe-image-right trial-image">
      </div>
    `;
    },
    choices: choices,
    // trial_duration: maxResponseTime,
    data: function () {
      return {
        task: "trial_training",
        trial_n: jsPsych.timelineVariable("trial_n"),
        category: jsPsych.timelineVariable("category"),
        anchor: jsPsych.timelineVariable("anchor"),
        probe1: jsPsych.timelineVariable("probe1"),
        probe2: jsPsych.timelineVariable("probe2"),
      };
    },
    on_start: function (trial) {
      // Apply the 'hidden-cursor' class to the body element
      document.body.classList.add("hidden-cursor");
    },
    on_finish: function (data) {
      // Log other responses
      switch (data.response) {
        case choices[0]: // Left image
          data.chosen_img = "left";
          console.log("Participant chose the left image.");
          break;
        case choices[1]: // Right image
          data.chosen_img = "right";
          console.log("Participant chose the right image.");
          break;
        default:
          data.chosen_img = "none";
          console.log("Participant did not respond.");
      }
    },
  };

  var feedbackTraining = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: function () {
      // Retrieve the last trial's data
      const lastTrialData = jsPsych.data.getLastTrialData().values()[0];

      // Dynamic image paths from the last trial
      const anchorImage = `assets/stimuli_training/${lastTrialData.anchor}.png`;
      const probe1Image = `assets/stimuli_training/${lastTrialData.probe1}.png`;
      const probe2Image = `assets/stimuli_training/${lastTrialData.probe2}.png`;

      console.log(lastTrialData);
      console.log(lastTrialData.chosen_img);

      let opacityProbe1 = "1";
      let opacityProbe2 = "1";
      // Determine which image was selected and apply transparency
      if (lastTrialData.chosen_img === "left") {
        console.log("Change opacity left");
        opacityProbe1 = "0.5";
        opacityProbe2 = "1";
      } else if (lastTrialData.chosen_img === "right") {
        console.log("Change opacity right");
        opacityProbe1 = "1";
        opacityProbe2 = "0.5";
      }

      // Constructing the HTML for the feedback stimulus
      return `
        <div id="trial-container">
          <img src="assets/procedural/fixation_target.png" class="fixation-dot">
          <img src="${anchorImage}" class="anchor-image trial-image">
          <img src="${probe1Image}" class="probe-image-left trial-image" style="opacity: ${opacityProbe1};">
          <img src="${probe2Image}" class="probe-image-right trial-image" style="opacity: ${opacityProbe2};">
        </div>
      `;
    },
    trial_duration: feedbackDuration, // Display for 1 second
    choices: "NO_KEYS", // No response required
    data: function () {
      return {
        task: "feedback_training",
        trial_n: jsPsych.timelineVariable("trial_n"),
      };
    },
  };

  
var timeWarning = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: function () {
    var warn_msg = "<div id='trial-container' style='color: red; font-size: 24px;'>Please try to respond faster.</div>";
    return warn_msg;
  },
  data: {
    task: "timeWarning",
  },
  trial_duration: 2000,
};

var conditional_warning_training = {
  timeline: [timeWarning],
  conditional_function: function () {
    // Increment the break counter
    let lastMainData = jsPsych.data.get().filter({task: 'trial_training'}).last(1).values()[0];
    // Check if it's time for a break (every 60 trials, not counting the first one)
    // and ensure the breakCounter is not equal to the total number of trials
    console.log("RT:", lastMainData ? lastMainData.rt : "No data", "ms");
    // Check if the last trial's reaction time exceeds the threshold
    if (lastMainData && lastMainData.rt > 5000) {
      return true;
    } else {
      return false;
    };
  }
};

var conditional_warning_main = {
  timeline: [timeWarning],
  conditional_function: function () {
    // Increment the break counter
    let lastMainData = jsPsych.data.get().filter({task: 'trial'}).last(1).values()[0];
    // Check if it's time for a break (every 60 trials, not counting the first one)
    // and ensure the breakCounter is not equal to the total number of trials
    console.log("RT:", lastMainData ? lastMainData.rt : "No data", "ms");
    // Check if the last trial's reaction time exceeds the threshold
    if (lastMainData && lastMainData.rt > 5000) {
      return true;
    } else {
      return false;
    };
  }
};
  

  // Main task

  var trial = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: function () {
      // Dynamic image paths for each trial
      const anchorImage = `assets/stimuli_task/${jsPsych.timelineVariable(
        "anchor"
      )}.png`;
      const probe1Image = `assets/stimuli_task/${jsPsych.timelineVariable(
        "probe1"
      )}.png`;
      const probe2Image = `assets/stimuli_task/${jsPsych.timelineVariable(
        "probe2"
      )}.png`;

      // Constructing the HTML for the stimulus
      return `
      <div id="trial-container">
        <img src="assets/procedural/fixation_target.png" class="fixation-dot">
        <img src="${anchorImage}" class="anchor-image trial-image">
        <img src="${probe1Image}" class="probe-image-left trial-image">
        <img src="${probe2Image}" class="probe-image-right trial-image">
      </div>
    `;
    },
    choices: choices,
    // trial_duration: maxResponseTime,
    data: function () {
      return {
        task: "trial",
        trial_n: jsPsych.timelineVariable("trial_n"),
        category: jsPsych.timelineVariable("category"),
        anchor: jsPsych.timelineVariable("anchor"),
        probe1: jsPsych.timelineVariable("probe1"),
        probe2: jsPsych.timelineVariable("probe2"),
      };
    },
    on_start: function (trial) {
      // Apply the 'hidden-cursor' class to the body element
      document.body.classList.add("hidden-cursor");
    },
    on_finish: function (data) {
      // Log other responses
      switch (data.response) {
        case choices[0]: // Left image
          data.chosen_img = "left";
          console.log("Participant chose the left image.");
          break;
        case choices[1]: // Right image
          data.chosen_img = "right";
          console.log("Participant chose the right image.");
          break;
        default:
          data.chosen_img = "none";
          console.log("Participant did not respond.");
      }
    },
  };

  var feedback = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: function () {
      // Retrieve the last trial's data
      const lastTrialData = jsPsych.data.getLastTrialData().values()[0];

      // Dynamic image paths from the last trial
      const anchorImage = `assets/stimuli_task/${lastTrialData.anchor}.png`;
      const probe1Image = `assets/stimuli_task/${lastTrialData.probe1}.png`;
      const probe2Image = `assets/stimuli_task/${lastTrialData.probe2}.png`;

      console.log(lastTrialData);
      console.log(lastTrialData.chosen_img);

      let opacityProbe1 = "1";
      let opacityProbe2 = "1";
      // Determine which image was selected and apply transparency
      if (lastTrialData.chosen_img === "left") {
        console.log("Change opacity left");
        opacityProbe1 = "0.5";
        opacityProbe2 = "1";
      } else if (lastTrialData.chosen_img === "right") {
        console.log("Change opacity right");
        opacityProbe1 = "1";
        opacityProbe2 = "0.5";
      }

      // Constructing the HTML for the feedback stimulus
      return `
        <div id="trial-container">
          <img src="assets/procedural/fixation_target.png" class="fixation-dot">
          <img src="${anchorImage}" class="anchor-image trial-image">
          <img src="${probe1Image}" class="probe-image-left trial-image" style="opacity: ${opacityProbe1};">
          <img src="${probe2Image}" class="probe-image-right trial-image" style="opacity: ${opacityProbe2};">
        </div>
      `;
    },
    trial_duration: feedbackDuration, // Display for 1 second
    choices: "NO_KEYS", // No response required
    data: function () {
      return {
        task: "feedback",
        trial_n: jsPsych.timelineVariable("trial_n"),
      };
    },
  };

  var break_screen = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: function () {
      var completedTrials = jsPsych.data
        .get()
        .filter({ task: "trial" })
        .count();
      var break_msg = `
        <div style="text-align: center; margin: 20px;">
          <h2>Break Time</h2>
          <p>You have completed <strong>${completedTrials}</strong> out of <strong>${totalTrials}</strong> trials.</p>
          <p>Please take a short break.</p>
          <p><em>Press any key to continue when you're ready to resume the experiment.</em></p>
        </div>
      `;
      return break_msg;
    },
    data: {
      task: "break_screen",
    },
  };

  // -------- Experiment Structure -------- //

  // Conditional Break Screen
  var conditional_break = {
    timeline: [break_screen],
    conditional_function: function () {
      // Increment the break counter
      breakCounter++;
      // Check if it's time for a break (every 60 trials, not counting the first one)
      // and ensure the breakCounter is not equal to the total number of trials
      if (breakCounter % breakInterval === 0 && breakCounter !== 0 && breakCounter !== totalTrials) {
        return true;
      } else {
        return false;
      }
    }
  };
  

  /* create the practice */

  var practice = {
    timeline: [fixation, trialTraining, feedbackTraining, conditional_warning_training], 
    timeline_variables: trialDesignTraining
};


  /* create the test */

  var test = {
    timeline: [fixation, trial, feedback, conditional_warning_main, conditional_break],
    timeline_variables: trialDesign,
  };

  /* create the end screen */
  var end = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `<p>You're done! Thank you for participating in our experiment.<br>Fun fact: all images were generated using AI!</p>`,
    // on_load: function(){
    //   jsPsych.data.get().localSave('csv', 'results.csv');
    // }
    trial_duration: 3000,
  };

  // --- Timeline --- //
  // Initialise variable
  var timeline = [];
  // Load assets and check browser
  timeline.push(check_browser);
  timeline.push(show_consent_form);
  // Fetch data from database and send participant number
  timeline.push(databaseInteraction); 
  // Switch to fullscreen
  timeline.push(enter_fullscreen);
  // Preload assets
  timeline.push(preload);
  // Show instructions
  timeline.push(instructions);
  // Add the conditional attention checks
  timeline.push(loopAttentionCheck);
  timeline.push(loopAttentionCheck2);
  timeline.push(practice_start);
  timeline.push(practice);
  timeline.push(main_task_start);
  timeline.push(test);

  timeline.push(conditional_break);
  // End experiment
  timeline.push(end);

  await jsPsych.run(timeline);

  // [Leonardo 26.02.24] You need to return jsPsych, or JATOS won't save the results
  // when developing locally, it returns the results at the end (or if the experiment is aborted),
  // but that's not the case on JATOS.
  return jsPsych;
}
