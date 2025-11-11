const express = require('express');
const app = express();
const jwt = require('jsonwebtoken');
const cors = require('cors');
const mysql = require('mysql');
const bodyParser = require('body-parser');
const axios = require('axios');
const multer = require('multer');
const path = require('path');
const db = require('./db');
const router = express.Router();


require('dotenv').config();

// Enable CORS
router.use(cors());

// Parse JSON bodies
router.use(express.json());

// Parse URL-encoded bodies
router.use(bodyParser.urlencoded({ extended: true }));

// Importing API routes
const getMainChart = require('./routes-core/main-dashboard-apis/mainChart-api');
const loginRoutes = require('./routes-core/login-apis/login-api');
const getNoAnswerCount = require('./routes-core/main-dashboard-apis/no-answe-count-api');
const getAbandonedCallCount = require('./routes-core/main-dashboard-apis/abandoned-call-api');
const getMissedCallChart = require('./routes-core/main-dashboard-apis/missed-call-api');
const getQueueCallChart = require('./routes-core/main-dashboard-apis/queue-calls-chart-api');
const getServiceLevel = require('./routes-core/main-dashboard-apis/service-level-api');
const getExtensionData = require('./routes-core/extesnion-apis/extesnions-api');
const InsertExtesnionData = require('./routes-core/extesnion-apis/add-extension-api');
const profileImage = require('./profile-image-api');
const deleteExtension = require('./routes-core/extesnion-apis/delete-extension-api');
const updateExtension = require('./routes-core/extesnion-apis/update-extension-api');
const getUpdateExtensionData = require('./routes-core/extesnion-apis/get-update-extension-data-api');
const getMyProfileData = require('./routes-core/my-profile-apis/my-profile-api');
const updateMyProfile = require('./routes-core/my-profile-apis/update-my-profile-api');
const getAdminMAnagerData = require('./routes-core/new-users-apis/get-users-list-api');
const addNewAdminManager = require('./routes-core/new-users-apis/add-new-user-api');
const deleteAdminMAnager = require('./routes-core/new-users-apis/delete-user-register-api');
const addNewNightMode = require('./routes-core/night-mode/night-mode');
const offNewNightMode = require('./routes-core/night-mode/night-mode-off');
const sqlGetNightModeStatus = require('./routes-core/night-mode/get-nightMode-state');
const getNumberOfQueueCount = require('./routes-core/queue-apis/get-number-of-queue-count');
const getQueueName = require('./routes-core/queue-apis/get-queue-data-apis');
const getNumberOfAgentCount = require('./routes-core/queue-apis/get-number-of-agent-count');
const addNewQueue = require('./routes-core/queue-apis/add-new-queue-apis');
const deleteQueue = require('./routes-core/queue-apis/delete-queue-apis');
const getEditQueue = require('./routes-core/queue-apis/get-edit-queues-apis');
const getAgentDataQueue = require('./routes-core/queue-apis/get-agent-for-queue-apis');
const addAgentForQueue = require('./routes-core/queue-apis/add-agent-for-queue-apis');
const addMobileAgentForQueue = require('./routes-core/queue-apis/add-mobile-agent-for-queue-apis'); // mobile agent
const deleteQueueAgent = require('./routes-core/queue-apis/delete-queue-agent-apis');
const getAgentMobileDataQueue = require('./routes-core/queue-apis/get-agent-mobile-data-queue-apis');
const getVoicemailData = require('./routes-core/notification-apis/get-voicemail-data-api');
const getVoicemailDataCount = require('./routes-core/notification-apis/get-voicemail-data-count-api');
const getVoicemailCount = require('./routes-core/notification-apis/get-voicemail-count-api');
const getCallBackCount = require('./routes-core/notification-apis/get-callback-count-api');
const getOutBoundCount = require('./routes-core/notification-apis/get-outbound-call-count-api');
const getAgentLoggingCount = require('./routes-core/main-dashboard-apis/get-logged-agent-count-apis');
const extensions = require('./routes-core/extesnion-apis/extesnions-api');
const getEditExtensions = require('./routes-core/extesnion-apis/get-update-extension-data-api');
const getEditSupervisorsData = require('./routes-core/new-users-apis/get-edit-user-api');
const getLicenseData = require('./routes-core/license-apis/get-license-data-api');
const addNewLicense = require('./routes-core/license-apis/add-new-license-api');
const updateLicense = require('./routes-core/license-apis/update-license-api');
const getPjsipContacts = require('./routes-core/ami-code-apis/get-register-endpoints-api');
const getAgentLoggingList = require('./routes-core/main-dashboard-apis/get-logged-agent-count-apis');
const getUpdateIVR = require('./routes-core/ami-code-apis/get-IVR-code-config');
const updateUpdateIVR = require('./routes-core/ami-code-apis/get-IVR-code-config');
const logout = require('./routes-core/login-apis/logout-api');

// Using API routes
router.use('/api', getMainChart);
router.use('/api', loginRoutes);
router.use('/api', getNoAnswerCount);
router.use('/api', getAbandonedCallCount);
router.use('/api', getMissedCallChart);
router.use('/api', getQueueCallChart);
router.use('/api', getServiceLevel);
router.use('/api', getExtensionData);
router.use('/api', InsertExtesnionData);
router.use('/', profileImage);
router.use('/api', deleteExtension);
router.use('/api', updateExtension);
router.use('/api', getUpdateExtensionData);
router.use('/api', getMyProfileData);
router.use('/api', updateMyProfile);
router.use('/api',getAdminMAnagerData);
router.use('/api', addNewAdminManager);
router.use('/api', deleteAdminMAnager);
router.use('/api', addNewNightMode);
router.use('/api', offNewNightMode);
router.use('/api', sqlGetNightModeStatus);
router.use('/api', getNumberOfQueueCount);
router.use('/api', getQueueName);
router.use('/api', getNumberOfAgentCount);
router.use('/api', addNewQueue);
router.use('/api', deleteQueue);
router.use('/api', getEditQueue);
router.use('/api', getAgentDataQueue);
router.use('/api', addAgentForQueue);
router.use('/api', addMobileAgentForQueue); // add mobile agent
router.use('/api', deleteQueueAgent);
router.use('/api', getAgentMobileDataQueue);
router.use('/api', getVoicemailData);
router.use('/api', getVoicemailDataCount);
router.use('/api', getVoicemailCount);
router.use('/api', getCallBackCount);
router.use('/api', getOutBoundCount);
router.use('/api', getAgentLoggingCount);
router.use('/api', extensions);
router.use('/api', getEditExtensions);
router.use('/api', getEditSupervisorsData);
router.use('/api', getLicenseData);
router.use('/api', addNewLicense);
router.use('/api', updateLicense);
router.use('/api', getPjsipContacts);
router.use('/api', getAgentLoggingList);
router.use('/api', getUpdateIVR);
router.use('/api', updateUpdateIVR);
router.use('/api', logout);


module.exports = router;

