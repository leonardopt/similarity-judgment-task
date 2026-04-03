/**
 * @title Similarity Judgment Task
 * @description Experiment to estimate the underlying similarity function between given image variations.
 * @version prolific-v2.0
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
import jsPsychCallFunction from "@jspsych/plugin-call-function";

import { initJsPsych } from "jspsych";
import { experimentConfig } from "./experiment_config.js";

/**
 * @type {import("jspsych-builder").RunFunction}
 */

export async function run() {
  const { trialSettings, browserCheck } = experimentConfig;
  const designFileTraining = experimentConfig.assetPaths.designFileTraining;
  const {
    feedbackDuration,
    predefinedITIs,
    choices,
    breakInterval,
    totalBlocks,
    minPerBlock,
  } = trialSettings;

  // Allocator API: GET reserves a design slot, POST records the participant.
  const getURL = "https://similarity-judgment-task.vercel.app/";
  const sendURL = "https://similarity-judgment-task.vercel.app/";

  /**
   * Reserve an experiment design from the Supabase allocator API.
   * The returned design filename is stored in jsPsych data under db_design_file.
   *
   * @returns {Promise<string|null>} The design filename, or null on failure.
   */
  async function getDesignFromSupabase() {
    let selectedDesignName = null;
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

    return selectedDesignName;
  }

  /**
   * Submit participant metadata to the Supabase allocator API.
   * Called immediately after design selection to lock the slot to this participant.
   *
   * @param {string} selectedDesignName - Design filename returned by getDesignFromSupabase.
   * @param {string} participantID - Prolific or generated participant ID.
   * @param {string} studyID - Prolific study ID.
   * @param {string} sessionID - Prolific session ID.
   */
  async function postDataToSupabase(
    selectedDesignName,
    participantID,
    studyID,
    sessionID
  ) {
    try {
      // Ensure design name is fetched and valid
      if (!selectedDesignName) {
        console.log("Design name not set. Fetching now...");
        await getDesignFromSupabase();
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

  /**
   * Snapshot the current jsPsych interaction data and append it to allInteractionData.
   * Called at each break and at experiment end so no data is lost if the session is
   * interrupted before on_finish fires.
   */
  function collectInteractionData() {
    var interactionData = jsPsych.data.getInteractionData().json();
    console.log("Collected Interaction Data:", interactionData);
    allInteractionData.push(interactionData);
  }

  /**
   * Push all jsPsych data collected so far to JATOS as a result data snapshot.
   * Safe to call multiple times (e.g. at each break); JATOS appends each call.
   * No-ops gracefully when running outside JATOS (local dev / Vercel preview).
   */
  function submitDataToJatos() {
    console.log("Trying to submit data to JATOS.");
    if (typeof jatos !== "undefined") {
      var data = jsPsych.data.get().json();
      jatos.submitResultData(
        data,
        function () { console.log("Data updated successfully to JATOS"); },
        function (error) { console.log("Error submitting data: " + error); }
      );
    } else {
      console.log("JATOS not defined: data not sent.");
    }
  }

  /**
   * Ensure a stimulus filename ends with .png.
   * Design JSON files omit the extension for brevity; this normalises them.
   *
   * @param {string} filename
   * @returns {string}
   */
  function addExtensionIfNeeded(filename) {
    return filename.endsWith(".png") ? filename : `${filename}.png`;
  }
  
  // Initialise the jsPsych object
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
        });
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
      console.log("Combined Interaction Data:", combinedInteractionData);

      // Parse the combined interaction data string to convert it to a JSON array
      var parsedInteractionData = JSON.parse(combinedInteractionData[0]);

      // Save the combined interaction data in jsPsych data
      jsPsych.data.get().addToLast({ interactionData: parsedInteractionData });

      // Convert the jsPsych data to JSON
      var jsonData = jsPsych.data.get().json();

      // End the experiment with a message
      jsPsych.endExperiment(
        "The experiment is now complete. Thank you for your participation."
      );
    },
  });

  /**
   * Build and return the full jsPsych timeline.
   *
   * Handles participant ID extraction (from Prolific via JATOS URL params, or
   * a timestamp-based fallback for local dev), fetches and reserves the assigned
   * design file from Supabase, preloads all stimuli, and assembles the full
   * sequence: browser check → consent → fullscreen → preload → instructions →
   * attention checks → practice → main task (with breaks) → debriefing → end.
   *
   * @returns {Promise<Array>} Resolved jsPsych timeline array.
   */
  async function setupTimeline() {
    if (typeof jatos !== "undefined") {
      console.log("Running within JATOS environment.");

      // Attempt to scrape Prolific ID, study ID, and session ID from JATOS URL query parameters
      var participantID = jatos.urlQueryParameters.PROLIFIC_PID || "";
      var studyID = jatos.urlQueryParameters.STUDY_ID;
      var sessionID = jatos.urlQueryParameters.SESSION_ID;

      // Check if Prolific ID was not found and generate one if necessary
      if (participantID === "") {
        console.warn("Prolific participant ID not found. Generating a new ID.");
        const now = new Date();
        const timestamp = now.getTime();
        participantID = "PROLIFIC_TEST_" + timestamp;
        var studyID = "study_TEST";
        var sessionID = "session_TEST";
      }

    } else {
      console.warn(
        "Running outside JATOS environment. Generating test IDs for local development."
      );
      // Generate ID based on date and time for local development or environments outside JATOS
      const now = new Date();
      const timestamp = now.getTime();
      var participantID = "participant_TEST_" + timestamp;
      var studyID = "study_TEST";
      var sessionID = "session_TEST";

    }

    // Add info
    jsPsych.data.addProperties({ prolific_participant_id: participantID });
    jsPsych.data.addProperties({ prolific_study_id: studyID });
    jsPsych.data.addProperties({ prolific_session_id: sessionID });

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
      (filename) => `assets/stimuli_training/${addExtensionIfNeeded(filename)}`
    );

    // Get design file
    let selectedDesignName = await getDesignFromSupabase();
    // Send post request to Supabase
    postDataToSupabase(
      selectedDesignName,
      participantID,
      studyID,
      sessionID
    );
    
    const design_response = await fetch(
      `assets/design_batches/${selectedDesignName}`
    );
    console.log(
      `Design file loaded successfully from assets/design_batches/${selectedDesignName}`
    );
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
      (filename) => `assets/stimuli_task/${addExtensionIfNeeded(filename)}`
    );
    // Add other assets manually
    imagesToPreload.push("assets/procedural/fixation_target.png");
    imagesToPreload.push("assets/ui/instructions_example_trial.png");
    jsPsych.data.addProperties({ design_file_test: selectedDesignName });

    // Log information in the console
    console.log(
      "Images to preload for training:",
      imagesToPreloadTraining.sort()
    );
    console.log(
      `Images to preload for experiment from ${selectedDesignName}:`,
      imagesToPreload.sort()
    );

    // Show consent form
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

    // Preload assets
    var preload = {
      type: jsPsychPreload,
      images: [imagesToPreload, imagesToPreloadTraining],
      show_progress_bar: true,
      message: "Please wait while the experiment loads.",
      error_message:
        "The experiment failed to load. Please contact the researcher.",
    };

    // Check if browser is Chrome and that participants are using a desktop computer
    var check_browser = {
      type: jsPsychHtmlKeyboardResponse,
      stimulus: function () {
        var userAgent = navigator.userAgent;
        var isChrome =
          /Chrome/.test(userAgent) && /Google Inc/.test(navigator.vendor);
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
      trial_duration: function () {
        var userAgent = navigator.userAgent;
        var isChrome =
          /Chrome/.test(userAgent) && /Google Inc/.test(navigator.vendor);
        var isMobile = /Mobi|Android/i.test(userAgent);
        if (!isMobile && isChrome) {
          return 500; // Move on quickly if conditions are right
        }
        return null; // Otherwise, stay on the page indefinitely
      },
      on_finish: function (data) {
        var userAgent = navigator.userAgent;
        var isChrome =
          /Chrome/.test(userAgent) && /Google Inc/.test(navigator.vendor);
        var isMobile = /Mobi|Android/i.test(userAgent);
        if (isMobile || !isChrome) {
          jsPsych.endExperiment(
            "<p>Your current setup does not meet the requirements for this experiment.</p>"
          );
        }
      },
    };

    var should_be_in_fullscreen = false;
    var enter_fullscreen = {
      type: jsPsychFullscreen,
      fullscreen_mode: true,
      on_start: function () {
        should_be_in_fullscreen = true; //
      },
    };

    // Instructions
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

          '<img src="assets/ui/instructions_example_trial.png"></img>' +
          "<br>" +
          `Use "${choices[0]}" and "${choices[1]}" to make your choice.` + "<br>" +
          `If you think the image on the left is the most similar to the image on the top, press "${choices[0]}" <br>If you think the image on the right is the most similar to the image on the top, press "${choices[1]}" <br>` +
          "Please try to always respond within 5 seconds. If you're not sure, just answer with your best guess.",

        `Before starting the real experiment, you will perform a few practice trials to get familiar with the task.<br>` +
          `The experiment will consist of ${totalBlocks} blocks lasting about ${minPerBlock} minutes each.<br>You will be able to take a short break in between blocks.`,

        "At the end of the experiment, we will share a fun fact with you!",
      ],
      button_label_next: "Continue",
      button_label_previous: "Go back",
      show_clickable_nav: true,
      on_finish: submitDataToJatos(),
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

    // Define attention checks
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
          submitDataToJatos()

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

    // Display message at the beginning of the practice session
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
      on_finish: submitDataToJatos(),
    };

    // Fixation target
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

    // Training trials
    var trialTraining = {
      type: jsPsychHtmlKeyboardResponse,
      stimulus: function () {
        // Dynamic image paths for each trial
        const anchorImage = `assets/stimuli_training/${addExtensionIfNeeded(
          jsPsych.timelineVariable("anchor")
        )}`;
        const probe1Image = `assets/stimuli_training/${addExtensionIfNeeded(
          jsPsych.timelineVariable("probe1")
        )}`;
        const probe2Image = `assets/stimuli_training/${addExtensionIfNeeded(
          jsPsych.timelineVariable("probe2")
        )}`;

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

    // Define feedback for practice session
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

    // If participants don't reply quickly enough, ask them to be quicker
    var timeWarning = {
      type: jsPsychHtmlKeyboardResponse,
      stimulus: function () {
        var warn_msg =
          "<div id='trial-container' style='color: red; font-size: 24px;'>Please try to respond faster.</div>";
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
        let lastMainData = jsPsych.data
          .get()
          .filter({ task: "trial_training" })
          .last(1)
          .values()[0];
        console.log("RT:", lastMainData ? lastMainData.rt : "No data", "ms");
        // Check if the last trial's reaction time exceeds the threshold
        if (lastMainData && lastMainData.rt > 5000) {
          return true;
        } else {
          return false;
        }
      },
    };

    var conditional_warning_main = {
      timeline: [timeWarning],
      conditional_function: function () {
        let lastMainData = jsPsych.data
          .get()
          .filter({ task: "trial" })
          .last(1)
          .values()[0];
        console.log("RT:", lastMainData ? lastMainData.rt : "No data", "ms");
        // Check if the last trial's reaction time exceeds the threshold
        if (lastMainData && lastMainData.rt > 5000) {
          return true;
        } else {
          return false;
        }
      },
    };

    // Main task
    var trial = {
      type: jsPsychHtmlKeyboardResponse,
      stimulus: function () {
        // Dynamic image paths for each trial
        const anchorImage = `assets/stimuli_task/${addExtensionIfNeeded(
          jsPsych.timelineVariable("anchor")
        )}`;
        const probe1Image = `assets/stimuli_task/${addExtensionIfNeeded(
          jsPsych.timelineVariable("probe1")
        )}`;
        const probe2Image = `assets/stimuli_task/${addExtensionIfNeeded(
          jsPsych.timelineVariable("probe2")
        )}`;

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
      data: function () {
        return {
          task: "trial",
          block: blockCounter,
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

    // Define feedback
    var feedback = {
      type: jsPsychHtmlKeyboardResponse,
      stimulus: function () {
        // Retrieve the last trial's data
        const lastTrialData = jsPsych.data.getLastTrialData().values()[0];

        // Dynamic image paths from the last trial
        const anchorImage = `assets/stimuli_task/${addExtensionIfNeeded(
          lastTrialData.anchor
        )}`;
        const probe1Image = `assets/stimuli_task/${addExtensionIfNeeded(
          lastTrialData.probe1
        )}`;
        const probe2Image = `assets/stimuli_task/${addExtensionIfNeeded(
          lastTrialData.probe2
        )}`;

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

    // Conditional Break Screen
    var break_screen = {
      type: jsPsychHtmlKeyboardResponse,
      stimulus: function () {
        var completedTrials = jsPsych.data
          .get()
          .filter({ task: "trial" })
          .count();
        blockCounter++;
        var break_msg = `
        <div style="text-align: center; margin: 20px;">
          <h2>Break Time</h2>
          <p>Great! You have completed <strong>${blockCounter}</strong> out of <strong>${totalBlocks}</strong> blocks.</p>
          <p>You can now take a short break (2-3 minutes).</p>
          <p><em>Press any key to continue when you're ready to resume the experiment.</em></p>
        </div>
      `;
        return break_msg;
      },
      data: {
        task: "break_screen",
      },
    };

    var saveData = {
      type: jsPsychCallFunction,
      func: function() {
        console.log('Attempting to save data before the break...');
        submitDataToJatos()
    }
  }

    // Initialise break counter
    var breakCounter = 0;
    var blockCounter = 0;
    // Define logic for conditional break between trials
    var conditional_break = {
      timeline: [
        saveData,
        break_screen
      ],      conditional_function: function () {
        // Increment the break counter
        breakCounter++;
        // Check if it's time for a break (every 62 trials, not counting the first one)
        // and ensure the breakCounter is not equal to the total number of trials
        if (
          breakCounter % breakInterval === 0 &&
          breakCounter !== 0 &&
          breakCounter !== totalTrials
        ) {
          return true;
        } else {
          return false;
        }
      },
    };

    // Practice trials
    var practice = {
      timeline: [
        fixation,
        trialTraining,
        feedbackTraining,
        conditional_warning_training,
      ],
      timeline_variables: trialDesignTraining,
    };

    // Test trials
    var test = {
      timeline: [
        fixation,
        trial,
        feedback,
        conditional_warning_main,
        conditional_break,
      ],
      timeline_variables: trialDesign,
    };

    // Show a debriefing questionnaire page
    var debriefing = {
      type: jsPsychSurveyText,
      preamble: `The experiment is finished! <br>Thank you for your participation. We would greatly appreciate your feedback. Your insights are invaluable and will help us enhance future studies. Thank you again for your valuable contributions!`,
      questions: [
        {prompt: "1) How did you find the study?", name: 'FindStudy', rows: 5, columns: 70},
        {prompt: "2) Did you encounter any technical problems? Please describe.", name: 'TechProblems', rows: 5, columns: 70},
        {prompt: "3) Did you use any specific strategies during the experiment?", name: 'Strategies', rows: 10, columns: 70},
        {prompt: "4) Do you have any other feedback for us?", name: 'Feedback', rows: 5, columns: 70}
      ],
      button_label: 'Submit and Complete the Experiment',
      on_start: function() {
        document.body.classList.add("show-cursor");
        document.documentElement.classList.add("show-cursor");
      }
    
    };

    // Display message at the end of the experiment
    var end = {
      type: jsPsychHtmlKeyboardResponse,
      stimulus: `<p>Please do not close the browser until you get redirected to Prolific! Thank you for participating in our experiment.<br>Fun fact: all images were generated using AI!</p>`,
      trial_duration: 1500,
    };

    // --- Timeline assembly ---
    // Sequence: browser check → consent → fullscreen → preload → instructions
    //           → attention checks → practice → main task (breaks inline) → debrief → end
    let timeline = [];
    timeline.push(check_browser);
    timeline.push(show_consent_form);
    timeline.push(enter_fullscreen);
    timeline.push(preload);
    timeline.push(instructions);
    timeline.push(loopAttentionCheck);   // loops until participant answers correctly
    timeline.push(loopAttentionCheck2);
    timeline.push(practice_start);
    timeline.push(practice);
    timeline.push(main_task_start);
    timeline.push(test);                 // conditional_break is embedded inside test
    timeline.push(saveData);            // final data push before debriefing
    timeline.push(debriefing);
    timeline.push(end);

    return timeline;
  }

  // Accumulates snapshots from collectInteractionData() called at each break
  var allInteractionData = [];

  const timeline = await setupTimeline();
  await jsPsych.run(timeline);
  // jsPsych must be returned so JATOS can retrieve the result data after the
  // experiment ends. Locally the data is available on finish, but on JATOS the
  // return value is the only reliable handoff point.
  return jsPsych;
}
