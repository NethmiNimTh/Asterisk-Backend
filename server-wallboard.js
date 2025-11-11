// CommonJS version
const express = require("express");
const cors = require("cors");

// Import wallboard routes
const getSummary = require("./routes-wallboard/get-wallboard-summary-api");
const getQueueStatus = require("./routes-wallboard/get-queue-status-api");
const getAgentStatus = require("./routes-wallboard/get-agent-status-api");
const getServiceLevel = require("./routes-wallboard/get-service-level-api");
const getCallVolumeTrend = require("./routes-wallboard/get-call-volume-trend-api");

// Create a router, not a full app
const router = express.Router();

router.use(cors());
router.use(express.json());

// Mount routes under this router
router.use("/summary", getSummary);
router.use("/queue-status", getQueueStatus);
router.use("/agent-status", getAgentStatus);
router.use("/service-level", getServiceLevel);
router.use("/call-volume-trend", getCallVolumeTrend);

module.exports = router; // Export router, not app
