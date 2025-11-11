const express = require('express');
const app = express();
const router = express.Router();
const jwt = require('jsonwebtoken');
const cors = require('cors');
const mysql = require('mysql');
const bodyParser = require('body-parser');
const axios = require('axios');
const multer = require('multer');
const path = require('path');
const db = require('./db');

require('dotenv').config();

// Enable CORS
router.use(cors());

// Parse JSON bodies
router.use(express.json());

// Parse URL-encoded bodies
router.use(bodyParser.urlencoded({ extended: true }));

// Importing API routes
const deleteExtension = require('./routes-agent/extesnion-apis/delete-extension-api');
const deleteAdminMAnager = require('./routes-agent/new-users-apis/delete-user-register-api');
const deleteQueue = require('./routes-agent/queue-apis/delete-queue-apis');
const deleteQueueAgent = require('./routes-agent/queue-apis/delete-queue-agent-apis');

const getMissCallCount = require('./routes-agent/notification-apis/get-miss-call-count-api');
const getIncomeCallCount = require('./routes-agent/notification-apis/get-inbound-call-count-api');
const getOutBoundCount = require('./routes-agent/notification-apis/get-outbound-call-count-api');
const getMainOutBoundChart = require('./routes-agent/main-dashboard-apis/mainChart-outbound-api');
const getMainMissedCallChart = require('./routes-agent/main-dashboard-apis/mainChartMissedCall-api')
const getAgentServiceLevel = require('./routes-agent/main-dashboard-apis/get-agent-service-level-api');
const getInboundCallList = require('./routes-agent/call-details-apis/get-income-call-details-api');
const getOutboundCallList = require('./routes-agent/call-details-apis/get-outgoing-call-details-api');
const getContactList = require('./routes-agent/call-details-apis/get-contact-details-api');
const addContactData = require('./routes-agent/call-details-apis/add-new-contact-api');
const getLogoutReasons = require('./routes-agent/agent_database/get-logout_reasons-api');
const postLogoutReasons = require('./routes-agent/agent_database/post-logout-reason-api');
const postLogoutTime = require('./routes-agent/agent_database/post-login-time-apis');
const postReadyTime = require('./routes-agent/agent_database/post-ready-time-apis');
const getNotReadyReasons = require('./routes-agent/agent_database/get-not-ready_reasons-api');
const postNotReadyReason = require('./routes-agent/agent_database/post-not-ready-time-reason-post-api');
const postBlasterContacts = require('./routes-agent/agent_database/post-update-blaster-contacts-api');
const getBlasterContactList = require('./routes-agent/agent_database/get-blaster-call-contact-list-api');
const getBlasterNumbers = require('./routes-agent/agent_database/get-blaster-number-list-api');
const startBulkCalls = require('./routes-agent/call-details-apis/start-bulk-call-api');
const getSipDnis = require('./routes-agent/call-details-apis/get-sip-dnis-api');
const postBlasterSettings = require('./routes-agent/call-details-apis/post-blaster-settings-api');
const getLiveCustomerData = require('./routes-agent/call_data/get-call-data-api');
const verifyToken = require('./routes-agent/login-apis/verify-token-api');
const loginConfirm = require('./routes-agent/login-apis/login-confirm-api');

const profileImage = require('./profile-image-api');
const getNoAnswerCount = require('./routes-agent/main-dashboard-apis/no-answe-count-api');
const getAbandonedCallCount = require('./routes-agent/main-dashboard-apis/abandoned-call-api');
const getMissedCallChart = require('./routes-agent/main-dashboard-apis/missed-call-api');
const getQueueCallChart = require('./routes-agent/main-dashboard-apis/queue-calls-chart-api');
const getServiceLevel = require('./routes-agent/main-dashboard-apis/service-level-api');
const getExtensionData = require('./routes-agent/extesnion-apis/extesnions-api');
const getMainChart = require('./routes-agent/main-dashboard-apis/mainChart-api');
const getUpdateExtensionData = require('./routes-agent/extesnion-apis/get-update-extension-data-api');
const getMyProfileData = require('./routes-agent/my-profile-apis/my-profile-api');
const getAdminMAnagerData = require('./routes-agent/new-users-apis/get-users-list-api');
const getNumberOfQueueCount = require('./routes-agent/queue-apis/get-number-of-queue-count');
const getQueueName = require('./routes-agent/queue-apis/get-queue-data-apis');
const getNumberOfAgentCount = require('./routes-agent/queue-apis/get-number-of-agent-count');
const getEditQueue = require('./routes-agent/queue-apis/get-edit-queues-apis');
const getAgentDataQueue = require('./routes-agent/queue-apis/get-agent-for-queue-apis');
const getAgentMobileDataQueue = require('./routes-agent/queue-apis/get-agent-mobile-data-queue-apis');
const sqlGetNightModeStatus = require('./routes-agent/night-mode/get-nightMode-state');


const loginRoutes = require('./routes-agent/login-apis/login-api');
const InsertExtesnionData = require('./routes-agent/extesnion-apis/add-extension-api');
const addNewAdminManager = require('./routes-agent/new-users-apis/add-new-user-api');
const addAgentForQueue = require('./routes-agent/queue-apis/add-agent-for-queue-apis');
const addMobileAgentForQueue = require('./routes-agent/queue-apis/add-mobile-agent-for-queue-apis'); // mobile agent
const addNewQueue = require('./routes-agent/queue-apis/add-new-queue-apis');
const addNewNightMode = require('./routes-agent/night-mode/night-mode');

const offNewNightMode = require('./routes-agent/night-mode/night-mode-off');
const updateExtension = require('./routes-agent/extesnion-apis/update-extension-api');
const updateMyProfile = require('./routes-agent/my-profile-apis/update-my-profile-api');

// Using API routes
// Agent Application Get APIs
router.use('/', profileImage);
router.use('/api', getMainChart);
router.use('/api', getNoAnswerCount);
router.use('/api', getAbandonedCallCount);
router.use('/api', getMissedCallChart);
router.use('/api', getQueueCallChart);
router.use('/api', getServiceLevel);
router.use('/api', getExtensionData);
router.use('/api', getUpdateExtensionData);
router.use('/api', getMyProfileData);
router.use('/api', getAdminMAnagerData);
router.use('/api', getNumberOfQueueCount);
router.use('/api', getQueueName);
router.use('/api', getNumberOfAgentCount);
router.use('/api', getEditQueue);
router.use('/api', getAgentDataQueue);
router.use('/api', getAgentMobileDataQueue);
router.use('/api', getMissCallCount);
router.use('/api', getIncomeCallCount);
router.use('/api', getOutBoundCount);
router.use('/api', getMainOutBoundChart);
router.use('/api', getMainMissedCallChart);
router.use('/api', getAgentServiceLevel);
router.use('/api', getInboundCallList);
router.use('/api', getOutboundCallList);
router.use('/api', getContactList);
router.use('/api', getLogoutReasons);
router.use('/api', getNotReadyReasons);
router.use('/api', getBlasterContactList);
router.use('/api', getBlasterNumbers);
router.use('/api', getSipDnis);
router.use('/api', getLiveCustomerData);
router.use('/api', sqlGetNightModeStatus);

// Agent Application Post APIs
router.use('/api', loginRoutes);
router.use('/api', loginConfirm);
router.use('/api', InsertExtesnionData);
router.use('/api', addNewAdminManager);
router.use('/api', addNewNightMode);
router.use('/api', addNewQueue);
router.use('/api', addAgentForQueue);
router.use('/api', addMobileAgentForQueue);
router.use('/api', addContactData);
router.use('/api', postLogoutReasons);
router.use('/api', postLogoutTime);
router.use('/api', postReadyTime);
router.use('/api', postNotReadyReason);
router.use('/api', postBlasterContacts);
router.use('/api', verifyToken);
router.use('/api', postBlasterSettings);
router.use('/api', startBulkCalls);

// Agent Application Upload APIs
router.use('/api', updateExtension);
router.use('/api', updateMyProfile);
router.use('/api', offNewNightMode);


// Agent Application Delete APIs
router.use('/api', deleteExtension);
router.use('/api', deleteAdminMAnager);
router.use('/api', deleteQueue);
router.use('/api', deleteQueueAgent);

module.exports = router;

