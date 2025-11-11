const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const db = require("./db");

// Import API modules
const coreApplicationAPIs = require("./server-core");
const agentApplicationAPIs = require("./server-agent");
const recordingApplicationAPIs = require("./server-record");
const reportingApplicationAPIs = require("./server-report");
const profileImage = require("./profile-image-api");
const wallboardServer = require("./server-wallboard"); 

const app = express();

app.use(cors());
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Mount APIs
app.use("/core", coreApplicationAPIs);
app.use("/agent", agentApplicationAPIs);
app.use("/record", recordingApplicationAPIs);
app.use("/report", reportingApplicationAPIs);
app.use("/", profileImage);
app.use("/wallboard", wallboardServer); 

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
