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

router.use('/audio', express.static(path.join(__dirname, 'audio')));

// Importing API routes
const getMainChart = require('./routes-record/main-dashboard-apis/mainChart-api');
const loginRoutes = require('./routes-record/login-apis/login-api');
const getNoAnswerCount = require('./routes-record/main-dashboard-apis/no-answe-count-api');
const getAbandonedCallCount = require('./routes-record/main-dashboard-apis/abandoned-call-api');
const getMissedCallChart = require('./routes-record/main-dashboard-apis/missed-call-api');
const getQueueCallChart = require('./routes-record/main-dashboard-apis/queue-calls-chart-api');
const getServiceLevel = require('./routes-record/main-dashboard-apis/service-level-api');
const getExtensionData = require('./routes-record/extesnion-apis/extesnions-api');
const InsertExtesnionData = require('./routes-record/extesnion-apis/add-extension-api');
const profileImage = require('./profile-image-api');
const deleteExtension = require('./routes-record/extesnion-apis/delete-extension-api');
const updateExtension = require('./routes-record/extesnion-apis/update-extension-api');
const getUpdateExtensionData = require('./routes-record/extesnion-apis/get-update-extension-data-api');
const getMyProfileData = require('./routes-record/my-profile-apis/my-profile-api');
const updateMyProfile = require('./routes-record/my-profile-apis/update-my-profile-api');
const getAdminMAnagerData = require('./routes-record/new-users-apis/get-users-list-api');
const addNewAdminManager = require('./routes-record/new-users-apis/add-new-user-api');
const deleteAdminMAnager = require('./routes-record/new-users-apis/delete-user-register-api');
const addNewNightMode = require('./routes-record/night-mode/night-mode');
const offNewNightMode = require('./routes-record/night-mode/night-mode-off');
const sqlGetNightModeStatus = require('./routes-record/night-mode/get-nightMode-state');
const getNumberOfQueueCount = require('./routes-record/queue-apis/get-number-of-queue-count');
const getQueueName = require('./routes-record/queue-apis/get-queue-data-apis');
const getNumberOfAgentCount = require('./routes-record/queue-apis/get-number-of-agent-count');
const addNewQueue = require('./routes-record/queue-apis/add-new-queue-apis');
const deleteQueue = require('./routes-record/queue-apis/delete-queue-apis');
const getEditQueue = require('./routes-record/queue-apis/get-edit-queues-apis');
const getAgentDataQueue = require('./routes-record/queue-apis/get-agent-for-queue-apis');
const addAgentForQueue = require('./routes-record/queue-apis/add-agent-for-queue-apis');
const addMobileAgentForQueue = require('./routes-record/queue-apis/add-mobile-agent-for-queue-apis'); // mobile agent
const deleteQueueAgent = require('./routes-record/queue-apis/delete-queue-agent-apis');
const getAgentMobileDataQueue = require('./routes-record/queue-apis/get-agent-mobile-data-queue-apis');
const getVoicemailData = require('./routes-record/notification-apis/get-voicemail-data-api');
const getVoicemailDataCount = require('./routes-record/notification-apis/get-voicemail-data-count-api');
const getVoicemailCount = require('./routes-record/notification-apis/get-voicemail-count-api');
const getCallBackCount = require('./routes-record/notification-apis/get-callback-count-api');
const getOutBoundCount = require('./routes-record/notification-apis/get-outbound-call-count-api');
const getAgentLoggingCount = require('./routes-record/main-dashboard-apis/get-logged-agent-count-apis');
const getLastTenCalls = require('./routes-record/main-dashboard-apis/get-last-ten-calls-api');
const getQuickDateRange = require('./routes-record/quick-search-apis/quick-search-date-range-api');
const getAdvancedDateRange = require('./routes-record/quick-search-apis/advanced-search-date-range-api');
const addNewContact = require('./routes-record/quick-search-apis/add-new-contact-api');
const getContactDetail = require('./routes-record/quick-search-apis/get-contact-detail-api');
const AddCommentCDR = require('./routes-record/quick-search-apis/add-cdr-comment-api');
const DeleteCommentCDR = require('./routes-record/quick-search-apis/add-cdr-comment-api');
const UpdateCommentCDR = require('./routes-record/quick-search-apis/add-cdr-comment-api');
const logout = require('./routes-record/login-apis/logout-api');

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
router.use('/api', getLastTenCalls);
router.use('/api', getQuickDateRange);
router.use('/api', getAdvancedDateRange);
router.use('/api', addNewContact);
router.use('/api', getContactDetail);
router.use('/api', AddCommentCDR);
router.use('/api', DeleteCommentCDR);
router.use('/api', UpdateCommentCDR);
router.use('/api', logout);

module.exports = router;

