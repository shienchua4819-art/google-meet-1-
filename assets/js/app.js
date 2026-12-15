(() => {
    'use strict';

    const STORAGE_NAME_KEY = 'gm_display_name';

    function getStoredName() {
        const saved = (localStorage.getItem(STORAGE_NAME_KEY) || '').trim();
        return saved || 'Google User';
    }

    function setStoredName(name) {
        const clean = (name || '').trim().slice(0, 50) || 'Google User';
        localStorage.setItem(STORAGE_NAME_KEY, clean);
        return clean;
    }

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function getInitial(name) {
        const trimmed = (name || 'G').trim();
        return trimmed ? trimmed.charAt(0).toUpperCase() : 'G';
    }

    function showToast(message) {
        const container = document.getElementById('toastContainer');
        if (!container) return;
        const item = document.createElement('div');
        item.className = 'toast-item';
        item.textContent = message;
        container.appendChild(item);
        setTimeout(() => {
            item.style.opacity = '0';
            item.style.transition = 'opacity 0.25s ease';
            setTimeout(() => item.remove(), 260);
        }, 2800);
    }

    async function copyToClipboard(text, successMessage = '会议链接已复制到剪贴板') {
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
            } else {
                const temp = document.createElement('textarea');
                temp.value = text;
                temp.style.position = 'fixed';
                temp.style.opacity = '0';
                document.body.appendChild(temp);
                temp.select();
                document.execCommand('copy');
                temp.remove();
            }
            showToast(successMessage);
        } catch (err) {
            showToast('复制失败，请手动复制链接');
        }
    }

    function formatMeetingCodeInput(raw) {
        const trimmed = raw.trim();
        if (trimmed.includes('http://') || trimmed.includes('https://') || trimmed.includes('room.php')) {
            return trimmed;
        }
        const alnum = trimmed.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10);
        if (alnum.length <= 3) return alnum;
        if (alnum.length <= 7) return `${alnum.slice(0, 3)}-${alnum.slice(3)}`;
        return `${alnum.slice(0, 3)}-${alnum.slice(3, 7)}-${alnum.slice(7, 10)}`;
    }

    function generatePeerId() {
        return 'peer_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
    }

    // =========================================================================
    // HOME PAGE (index.php)
    // =========================================================================
    function initHomePage() {
        const navDateTime = document.getElementById('navDateTime');
        const helpMenuBtn = document.getElementById('helpMenuBtn');
        const helpDropdown = document.getElementById('helpDropdown');
        const openShortcutsHelpBtn = document.getElementById('openShortcutsHelpBtn');
        const openFeedbackHelpBtn = document.getElementById('openFeedbackHelpBtn');

        const shortcutsModal = document.getElementById('shortcutsModal');
        const closeShortcutsModalBtn = document.getElementById('closeShortcutsModalBtn');
        const feedbackModal = document.getElementById('feedbackModal');
        const closeFeedbackModalBtn = document.getElementById('closeFeedbackModalBtn');
        const cancelFeedbackBtn = document.getElementById('cancelFeedbackBtn');
        const submitFeedbackBtn = document.getElementById('submitFeedbackBtn');
        const feedbackTextarea = document.getElementById('feedbackTextarea');

        const homeSettingsBtn = document.getElementById('homeSettingsBtn');
        const settingsModal = new MeetSettingsModal();

        const profileMenuBtn = document.getElementById('profileMenuBtn');
        const profileDropdown = document.getElementById('profileDropdown');
        const navAvatarInitial = document.getElementById('navAvatarInitial');
        const profileLargeInitial = document.getElementById('profileLargeInitial');
        const profileDisplayNameLabel = document.getElementById('profileDisplayNameLabel');
        const profileNameInput = document.getElementById('profileNameInput');
        const saveProfileNameBtn = document.getElementById('saveProfileNameBtn');

        const newMeetingBtn = document.getElementById('newMeetingBtn');
        const newMeetingMenu = document.getElementById('newMeetingMenu');
        const createMeetingLaterBtn = document.getElementById('createMeetingLaterBtn');
        const startInstantMeetingBtn = document.getElementById('startInstantMeetingBtn');

        const laterMeetingModal = document.getElementById('laterMeetingModal');
        const closeLaterModalBtn = document.getElementById('closeLaterModalBtn');
        const laterMeetingUrlInput = document.getElementById('laterMeetingUrlInput');
        const copyLaterLinkBtn = document.getElementById('copyLaterLinkBtn');
        const laterMeetingCodeText = document.getElementById('laterMeetingCodeText');

        const meetingCodeInput = document.getElementById('meetingCodeInput');
        const joinMeetingBtn = document.getElementById('joinMeetingBtn');
        const homeJoinError = document.getElementById('homeJoinError');

        function updateClock() {
            if (!navDateTime) return;
            const now = new Date();
            const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const dateStr = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
            navDateTime.textContent = `${timeStr} • ${dateStr}`;
        }
        updateClock();
        setInterval(updateClock, 15000);

        function renderProfile(name) {
            const init = getInitial(name);
            if (navAvatarInitial) navAvatarInitial.textContent = init;
            if (profileLargeInitial) profileLargeInitial.textContent = init;
            if (profileDisplayNameLabel) profileDisplayNameLabel.textContent = name;
            if (profileNameInput) profileNameInput.value = name;
        }
        renderProfile(getStoredName());

        saveProfileNameBtn?.addEventListener('click', () => {
            const saved = setStoredName(profileNameInput?.value || '');
            renderProfile(saved);
            profileDropdown?.classList.remove('open');
            showToast(`已保存名称: ${saved}`);
        });

        function closeAllDropdowns() {
            helpDropdown?.classList.remove('open');
            profileDropdown?.classList.remove('open');
            newMeetingMenu?.classList.remove('open');
        }

        helpMenuBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = helpDropdown?.classList.contains('open');
            closeAllDropdowns();
            if (!isOpen) helpDropdown?.classList.add('open');
        });

        profileMenuBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = profileDropdown?.classList.contains('open');
            closeAllDropdowns();
            if (!isOpen) profileDropdown?.classList.add('open');
        });

        newMeetingBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = newMeetingMenu?.classList.contains('open');
            closeAllDropdowns();
            if (!isOpen) newMeetingMenu?.classList.add('open');
        });

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.dropdown-wrapper') && !e.target.closest('.new-meeting-wrapper')) {
                closeAllDropdowns();
            }
        });

        openShortcutsHelpBtn?.addEventListener('click', () => {
            closeAllDropdowns();
            shortcutsModal?.classList.add('open');
        });
        closeShortcutsModalBtn?.addEventListener('click', () => shortcutsModal?.classList.remove('open'));

        openFeedbackHelpBtn?.addEventListener('click', () => {
            closeAllDropdowns();
            feedbackModal?.classList.add('open');
        });
        const closeFeedback = () => feedbackModal?.classList.remove('open');
        closeFeedbackModalBtn?.addEventListener('click', closeFeedback);
        cancelFeedbackBtn?.addEventListener('click', closeFeedback);
        submitFeedbackBtn?.addEventListener('click', () => {
            if (!(feedbackTextarea?.value || '').trim()) return;
            feedbackTextarea.value = '';
            closeFeedback();
            showToast('Thank you for your feedback!');
        });

        homeSettingsBtn?.addEventListener('click', () => {
            closeAllDropdowns();
            settingsModal.open('audio');
        });

        createMeetingLaterBtn?.addEventListener('click', async () => {
            closeAllDropdowns();
            try {
                const res = await fetch('api/room.php?action=create', { method: 'POST' });
                const data = await res.json();
                if (!data.success) throw new Error(data.error || '创建失败');
                if (laterMeetingUrlInput) laterMeetingUrlInput.value = data.roomUrl;
                if (laterMeetingCodeText) laterMeetingCodeText.textContent = data.code;
                laterMeetingModal?.classList.add('open');
            } catch (err) {
                showToast(err.message);
            }
        });

        closeLaterModalBtn?.addEventListener('click', () => laterMeetingModal?.classList.remove('open'));
        copyLaterLinkBtn?.addEventListener('click', () => {
            if (laterMeetingUrlInput?.value) copyToClipboard(laterMeetingUrlInput.value);
        });

        startInstantMeetingBtn?.addEventListener('click', async () => {
            closeAllDropdowns();
            try {
                const res = await fetch('api/room.php?action=create', { method: 'POST' });
                const data = await res.json();
                if (!data.success) throw new Error(data.error || '创建失败');
                window.location.href = `room.php?code=${encodeURIComponent(data.code)}`;
            } catch (err) {
                showToast(err.message);
            }
        });

        meetingCodeInput?.addEventListener('input', () => {
            const formatted = formatMeetingCodeInput(meetingCodeInput.value);
            meetingCodeInput.value = formatted;
            if (joinMeetingBtn) joinMeetingBtn.disabled = formatted.trim().length === 0;
            if (homeJoinError) homeJoinError.textContent = '';
        });

        async function handleJoinSubmit() {
            const raw = (meetingCodeInput?.value || '').trim();
            if (!raw) return;
            try {
                const res = await fetch(`api/room.php?action=validate&code=${encodeURIComponent(raw)}`);
                const data = await res.json();
                if (!res.ok || !data.success || !data.valid) {
                    throw new Error(data.error || '无效的会议号或链接');
                }
                window.location.href = `room.php?code=${encodeURIComponent(data.code)}`;
            } catch (err) {
                if (homeJoinError) homeJoinError.textContent = err.message;
            }
        }

        joinMeetingBtn?.addEventListener('click', handleJoinSubmit);
        meetingCodeInput?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleJoinSubmit();
            }
        });

        // Carousel
        const carousel = document.getElementById('homeCarousel');
        const slides = Array.from(document.querySelectorAll('.carousel-slide'));
        const dots = Array.from(document.querySelectorAll('.carousel-dot'));
        let currentSlide = 0;
        let carouselTimer = null;

        function goToSlide(index) {
            if (!slides.length) return;
            currentSlide = (index + slides.length) % slides.length;
            slides.forEach((s, i) => s.classList.toggle('active', i === currentSlide));
            dots.forEach((d, i) => d.classList.toggle('active', i === currentSlide));
        }

        function startCarouselAuto() {
            clearInterval(carouselTimer);
            carouselTimer = setInterval(() => goToSlide(currentSlide + 1), 5000);
        }

        document.getElementById('carouselPrevBtn')?.addEventListener('click', () => goToSlide(currentSlide - 1));
        document.getElementById('carouselNextBtn')?.addEventListener('click', () => goToSlide(currentSlide + 1));
        dots.forEach((dot) => dot.addEventListener('click', () => goToSlide(Number(dot.dataset.slide || 0))));
        carousel?.addEventListener('mouseenter', () => clearInterval(carouselTimer));
        carousel?.addEventListener('mouseleave', startCarouselAuto);
        startCarouselAuto();
    }

    // =========================================================================
    // ROOM CONTROLLER (room.php)
    // =========================================================================
    function initRoomPage() {
        const body = document.body;
        const meetingCode = body.dataset.meetingCode || '';
        const meetingUrl = body.dataset.meetingUrl || window.location.href;
        const peerId = generatePeerId();

        const lobbyView = document.getElementById('lobbyView');
        const conferenceView = document.getElementById('conferenceView');
        const exitView = document.getElementById('exitView');

        const lobbyVideoBox = document.getElementById('lobbyVideoBox');
        const lobbyVideoPreview = document.getElementById('lobbyVideoPreview');
        const lobbyCameraOffState = document.getElementById('lobbyCameraOffState');
        const lobbyAvatarInitial = document.getElementById('lobbyAvatarInitial');
        const lobbyCameraStatusText = document.getElementById('lobbyCameraStatusText');
        const retryCameraBtn = document.getElementById('retryCameraBtn');
        const lobbyPreviewNameTag = document.getElementById('lobbyPreviewNameTag');
        const lobbyMicStateBadge = document.getElementById('lobbyMicStateBadge');
        const lobbyMicToggleBtn = document.getElementById('lobbyMicToggleBtn');
        const lobbyCamToggleBtn = document.getElementById('lobbyCamToggleBtn');
        const lobbySettingsBtn = document.getElementById('lobbySettingsBtn');
        const lobbyDisplayNameInput = document.getElementById('lobbyDisplayNameInput');
        const lobbyJoinNowBtn = document.getElementById('lobbyJoinNowBtn');
        const lobbyPresentNowBtn = document.getElementById('lobbyPresentNowBtn');
        const lobbyCopyInviteBtn = document.getElementById('lobbyCopyInviteBtn');
        const lobbyCopyLinkBtn = document.getElementById('lobbyCopyLinkBtn');
        const lobbyBgPresets = document.getElementById('lobbyBgPresets');

        const videoGrid = document.getElementById('videoGrid');
        const reactionsLayer = document.getElementById('reactionsLayer');
        const captionsOverlay = document.getElementById('captionsOverlay');
        const captionsContent = document.getElementById('captionsContent');
        const recIndicator = document.getElementById('recIndicator');
        const recTimer = document.getElementById('recTimer');
        const localScreenShareBanner = document.getElementById('localScreenShareBanner');
        const stopShareBannerBtn = document.getElementById('stopShareBannerBtn');
        const topAddPeopleBtn = document.getElementById('topAddPeopleBtn');
        const roomClock = document.getElementById('roomClock');

        const inviteModal = document.getElementById('inviteModal');
        const closeInviteModalBtn = document.getElementById('closeInviteModalBtn');
        const inviteModalUrlInput = document.getElementById('inviteModalUrlInput');
        const inviteModalCopyBtn = document.getElementById('inviteModalCopyBtn');

        const roomMicBtn = document.getElementById('roomMicBtn');
        const roomCamBtn = document.getElementById('roomCamBtn');
        const roomCaptionsBtn = document.getElementById('roomCaptionsBtn');
        const roomReactionsBtn = document.getElementById('roomReactionsBtn');
        const reactionPicker = document.getElementById('reactionPicker');
        const roomScreenShareBtn = document.getElementById('roomScreenShareBtn');
        const roomRaiseHandBtn = document.getElementById('roomRaiseHandBtn');
        const roomBgToggleBtn = document.getElementById('roomBgToggleBtn');
        const roomBgPicker = document.getElementById('roomBgPicker');
        const roomBgPresets = document.getElementById('roomBgPresets');
        const roomRecordBtn = document.getElementById('roomRecordBtn');
        const roomSettingsBtn = document.getElementById('roomSettingsBtn');
        const roomLeaveBtn = document.getElementById('roomLeaveBtn');

        const sideDrawer = document.getElementById('sideDrawer');
        const drawerInfo = document.getElementById('drawerInfo');
        const drawerPeople = document.getElementById('drawerPeople');
        const drawerChat = document.getElementById('drawerChat');
        const toggleInfoDrawerBtn = document.getElementById('toggleInfoDrawerBtn');
        const togglePeopleDrawerBtn = document.getElementById('togglePeopleDrawerBtn');
        const toggleChatDrawerBtn = document.getElementById('toggleChatDrawerBtn');
        const drawerCopyLinkBtn = document.getElementById('drawerCopyLinkBtn');
        const peopleAddOthersBtn = document.getElementById('peopleAddOthersBtn');
        const peopleSearchInput = document.getElementById('peopleSearchInput');
        const participantsList = document.getElementById('participantsList');
        const drawerPeopleCountBadge = document.getElementById('drawerPeopleCountBadge');
        const barPeopleCount = document.getElementById('barPeopleCount');

        const chatMessagesList = document.getElementById('chatMessagesList');
        const chatEmptyState = document.getElementById('chatEmptyState');
        const chatForm = document.getElementById('chatForm');
        const chatMessageInput = document.getElementById('chatMessageInput');
        const chatUnreadBadge = document.getElementById('chatUnreadBadge');
        const chatQuickEmojis = document.getElementById('chatQuickEmojis');

        const exitCountdownSec = document.getElementById('exitCountdownSec');
        const rejoinMeetingBtn = document.getElementById('rejoinMeetingBtn');
        const exitStarRating = document.getElementById('exitStarRating');
        const feedbackThanksMsg = document.getElementById('feedbackThanksMsg');

        let displayName = getStoredName();
        let inMeeting = false;
        let activeDrawer = null;
        let unreadChatCount = 0;
        let handRaised = false;
        let captionsEnabled = false;
        let recognition = null;
        let captionLines = [];
        let pinnedPeerId = null;
        let virtualBgMode = 'none';

        let mediaRecorder = null;
        let recordedChunks = [];
        let recordingInterval = null;
        let recordingSeconds = 0;
        let exitCountdownTimer = null;

        const participantMap = new Map();
        const remoteStreams = new Map();
        const speakingPeers = new Set();

        if (lobbyDisplayNameInput) lobbyDisplayNameInput.value = displayName;
        updateLobbyNameDisplay(displayName);

        function updateLobbyNameDisplay(name) {
            const init = getInitial(name);
            if (lobbyAvatarInitial) lobbyAvatarInitial.textContent = init;
            if (lobbyPreviewNameTag) lobbyPreviewNameTag.textContent = name;
        }

        lobbyDisplayNameInput?.addEventListener('input', () => {
            displayName = (lobbyDisplayNameInput.value || '').trim() || 'Google User';
            updateLobbyNameDisplay(displayName);
        });

        function updateRoomClock() {
            if (!roomClock) return;
            roomClock.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }
        updateRoomClock();
        setInterval(updateRoomClock, 15000);

        // 邀请弹窗控制
        function openInviteModal() {
            inviteModal?.classList.add('open');
            copyToClipboard(meetingUrl, '已打开邀请窗口并自动复制链接');
        }
        closeInviteModalBtn?.addEventListener('click', () => inviteModal?.classList.remove('open'));
        inviteModal?.addEventListener('click', (e) => {
            if (e.target === inviteModal) inviteModal.classList.remove('open');
        });
        inviteModalCopyBtn?.addEventListener('click', () => {
            if (inviteModalUrlInput?.value) copyToClipboard(inviteModalUrlInput.value);
        });

        const signaling = new MeetSignaling({
            code: meetingCode,
            peerId,
            name: displayName,
            pollIntervalMs: 750,
            onParticipants: (list) => {
                participantMap.clear();
                for (const p of list) {
                    participantMap.set(p.peerId, p);
                }
                webrtc.syncParticipants(list);
                renderParticipantsList();
                renderVideoGrid();
            },
            onSignal: (sig) => webrtc.handleSignal(sig),
            onEvent: (ev) => handleIncomingRoomEvent(ev)
        });

        const webrtc = new MeetWebRTC({
            peerId,
            signaling,
            onRemoteStream: (remoteId, stream) => {
                remoteStreams.set(remoteId, stream);
                renderVideoGrid();
            },
            onRemoteStreamRemoved: (remoteId) => {
                remoteStreams.delete(remoteId);
                if (pinnedPeerId === remoteId) pinnedPeerId = null;
                renderVideoGrid();
            },
            onSpeakingChange: (id, isSpeaking) => {
                if (isSpeaking) speakingPeers.add(id);
                else speakingPeers.delete(id);
                const tile = document.querySelector(`.video-tile[data-peer-id="${CSS.escape(id)}"]`);
                if (tile) tile.classList.toggle('speaking', isSpeaking);
            },
            onScreenShareStopped: () => {
                updateScreenShareUI(false);
                signaling.sendScreenShareState(false).catch(() => {});
                renderVideoGrid();
            },
            onLocalStreamUpdated: (stream) => {
                if (!inMeeting && lobbyVideoPreview) {
                    lobbyVideoPreview.srcObject = stream;
                }
                renderVideoGrid();
            }
        });

        const settingsModal = new MeetSettingsModal({
            onDeviceChange: async (devices) => {
                await webrtc.switchDevices(devices);
                if (!inMeeting) syncLobbyPreviewUI();
                else renderVideoGrid();
                showToast('音视频设备已切换');
            }
        });

        async function initLobbyPreview() {
            await webrtc.initLocalMedia({ micOn: true, camOn: true, virtualBgMode });
            if (lobbyVideoPreview) {
                lobbyVideoPreview.srcObject = webrtc.localStream;
                lobbyVideoPreview.play().catch(() => {});
            }
            syncLobbyPreviewUI();
        }

        function syncLobbyPreviewUI() {
            const hasVideo = webrtc.camOn && webrtc.localStream.getVideoTracks().length > 0;
            if (lobbyVideoPreview) {
                lobbyVideoPreview.classList.toggle('hidden', !hasVideo);
            }
            if (lobbyCameraOffState) {
                lobbyCameraOffState.classList.toggle('hidden', hasVideo);
                if (!hasVideo && lobbyCameraStatusText) {
                    lobbyCameraStatusText.textContent = webrtc.rawCameraStream?.getVideoTracks().length
                        ? '摄像头已关闭'
                        : '未检测到可用摄像头（或已被其他标签页占用）';
                }
            }
            if (lobbyMicStateBadge) {
                lobbyMicStateBadge.textContent = webrtc.micOn ? '麦克风已开启' : '麦克风已静音';
            }
            updateToggleButtonIcons(lobbyMicToggleBtn, webrtc.micOn, 'mic');
            updateToggleButtonIcons(lobbyCamToggleBtn, webrtc.camOn, 'cam');
        }

        function updateToggleButtonIcons(btn, isOn, kind) {
            if (!btn) return;
            btn.classList.toggle('off', !isOn);
            const onIcon = btn.querySelector(`.icon-${kind}-on`);
            const offIcon = btn.querySelector(`.icon-${kind}-off`);
            if (onIcon) onIcon.classList.toggle('hidden', !isOn);
            if (offIcon) offIcon.classList.toggle('hidden', isOn);
        }

        // 虚拟背景选择（无论是否开摄像头都能看到背景变化）
        function applyVirtualBgSelection(mode) {
            virtualBgMode = mode;
            document.querySelectorAll('.bg-preset-btn').forEach((btn) => {
                btn.classList.toggle('active', btn.dataset.bg === mode);
            });

            if (lobbyVideoBox) {
                lobbyVideoBox.classList.remove('bg-blur', 'bg-office', 'bg-sunset', 'bg-library');
                if (mode !== 'none') lobbyVideoBox.classList.add(`bg-${mode}`);
            }

            webrtc.setVirtualBackground(mode).then(() => {
                if (!inMeeting) syncLobbyPreviewUI();
                else renderVideoGrid();
            });
            showToast(mode === 'none' ? '已关闭虚拟背景' : `已切换背景: ${mode}`);
        }

        lobbyBgPresets?.addEventListener('click', (e) => {
            const btn = e.target.closest('.bg-preset-btn');
            if (btn) applyVirtualBgSelection(btn.dataset.bg || 'none');
        });

        roomBgPresets?.addEventListener('click', (e) => {
            const btn = e.target.closest('.bg-preset-btn');
            if (btn) {
                applyVirtualBgSelection(btn.dataset.bg || 'none');
                roomBgPicker?.classList.add('hidden');
            }
        });

        retryCameraBtn?.addEventListener('click', async () => {
            const ok = await webrtc.toggleCamera(true);
            if (lobbyVideoPreview && webrtc.localStream) {
                lobbyVideoPreview.srcObject = webrtc.localStream;
                lobbyVideoPreview.play().catch(() => {});
            }
            syncLobbyPreviewUI();
            if (!ok) {
                showToast('无法访问摄像头，请检查浏览器权限或关闭占用摄像头的其他页面');
            }
        });

        lobbyMicToggleBtn?.addEventListener('click', () => {
            webrtc.toggleMicrophone();
            syncLobbyPreviewUI();
        });

        lobbyCamToggleBtn?.addEventListener('click', async () => {
            await webrtc.toggleCamera();
            syncLobbyPreviewUI();
        });

        lobbySettingsBtn?.addEventListener('click', () => settingsModal.open('video'));
        roomSettingsBtn?.addEventListener('click', () => settingsModal.open('video'));

        lobbyCopyInviteBtn?.addEventListener('click', openInviteModal);
        lobbyCopyLinkBtn?.addEventListener('click', () => copyToClipboard(meetingUrl));

        // 进入会议
        async function enterMeeting(startPresenting = false) {
            displayName = setStoredName(lobbyDisplayNameInput?.value || displayName);
            inMeeting = true;

            lobbyView?.classList.add('hidden');
            exitView?.classList.add('hidden');
            conferenceView?.classList.remove('hidden');

            participantMap.set(peerId, {
                peerId,
                name: displayName,
                micOn: webrtc.micOn,
                camOn: webrtc.camOn,
                screenSharing: false,
                handRaised: false
            });

            updateRoomControlsUI();
            renderParticipantsList();
            renderVideoGrid();

            await signaling.join({
                name: displayName,
                micOn: webrtc.micOn,
                camOn: webrtc.camOn,
                screenSharing: false,
                handRaised: false
            });

            if (startPresenting) {
                await toggleScreenShare();
            }
        }

        lobbyJoinNowBtn?.addEventListener('click', () => enterMeeting(false));
        lobbyPresentNowBtn?.addEventListener('click', () => enterMeeting(true));

        // 会议内控制
        function updateRoomControlsUI() {
            updateToggleButtonIcons(roomMicBtn, webrtc.micOn, 'mic');
            updateToggleButtonIcons(roomCamBtn, webrtc.camOn, 'cam');
            roomRaiseHandBtn?.classList.toggle('active-feature', handRaised);
            roomCaptionsBtn?.classList.toggle('active-feature', captionsEnabled);
            roomScreenShareBtn?.classList.toggle('active-feature', webrtc.isScreenSharing);
        }

        function updateScreenShareUI(active) {
            roomScreenShareBtn?.classList.toggle('active-feature', active);
            localScreenShareBanner?.classList.toggle('hidden', !active);
        }

        async function toggleRoomMic() {
            const state = webrtc.toggleMicrophone();
            updateRoomControlsUI();
            if (participantMap.has(peerId)) participantMap.get(peerId).micOn = state;
            renderParticipantsList();
            renderVideoGrid();
            await signaling.sendMediaState(webrtc.micOn, webrtc.camOn).catch(() => {});
            showToast(state ? '麦克风已开启' : '麦克风已静音');
        }

        async function toggleRoomCam() {
            const state = await webrtc.toggleCamera();
            updateRoomControlsUI();
            if (participantMap.has(peerId)) participantMap.get(peerId).camOn = state;
            renderParticipantsList();
            renderVideoGrid();
            await signaling.sendMediaState(webrtc.micOn, webrtc.camOn).catch(() => {});
            showToast(state ? '摄像头已开启' : '摄像头已关闭');
        }

        roomMicBtn?.addEventListener('click', toggleRoomMic);
        roomCamBtn?.addEventListener('click', toggleRoomCam);

        // 投屏演示
        async function toggleScreenShare() {
            if (webrtc.isScreenSharing) {
                await webrtc.stopScreenShare();
                updateScreenShareUI(false);
                await signaling.sendScreenShareState(false).catch(() => {});
                renderVideoGrid();
                showToast('已停止投屏');
            } else {
                try {
                    await webrtc.startScreenShare();
                    updateScreenShareUI(true);
                    await signaling.sendScreenShareState(true).catch(() => {});
                    renderVideoGrid();
                    showToast('正在向所有人投屏演示');
                } catch (err) {
                    showToast('已取消投屏或浏览器不支持屏幕共享');
                }
            }
        }

        roomScreenShareBtn?.addEventListener('click', toggleScreenShare);
        stopShareBannerBtn?.addEventListener('click', toggleScreenShare);

        // 举手功能
        roomRaiseHandBtn?.addEventListener('click', async () => {
            handRaised = !handRaised;
            updateRoomControlsUI();
            if (participantMap.has(peerId)) participantMap.get(peerId).handRaised = handRaised;
            renderParticipantsList();
            renderVideoGrid();
            await signaling.sendHandRaise(handRaised).catch(() => {});
            showToast(handRaised ? '你已举手 ✋' : '已放下手');
        });

        // 背景弹窗
        roomBgToggleBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            roomBgPicker?.classList.toggle('hidden');
        });

        document.addEventListener('click', (e) => {
            if (!e.target.closest('#roomBgPicker') && !e.target.closest('#roomBgToggleBtn')) {
                roomBgPicker?.classList.add('hidden');
            }
        });

        // 表情包发送与动画
        roomReactionsBtn?.addEventListener('click', () => {
            reactionPicker?.classList.toggle('hidden');
        });

        reactionPicker?.addEventListener('click', async (e) => {
            const choice = e.target.closest('.reaction-choice');
            if (!choice) return;
            const emoji = choice.dataset.reaction || '👍';
            const label = choice.dataset.label || '';
            spawnFloatingReaction(emoji, `${displayName} (我)`);
            await signaling.sendReaction(emoji, label).catch(() => {});
        });

        function spawnFloatingReaction(emoji, senderName) {
            if (!reactionsLayer) return;
            const el = document.createElement('div');
            el.className = 'floating-reaction';
            el.style.left = `${15 + Math.random() * 70}%`;
            el.innerHTML = `
                <span class="floating-reaction-emoji">${escapeHtml(emoji)}</span>
                <span class="floating-reaction-sender">${escapeHtml(senderName)}</span>
            `;
            reactionsLayer.appendChild(el);
            setTimeout(() => el.remove(), 3300);
        }

        // 实时字幕
        function toggleCaptions() {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SpeechRecognition) {
                showToast('当前浏览器不支持语音识别实时字幕');
                return;
            }
            captionsEnabled = !captionsEnabled;
            updateRoomControlsUI();
            captionsOverlay?.classList.toggle('hidden', !captionsEnabled);
            if (captionsEnabled) {
                startSpeechRecognition(SpeechRecognition);
                showToast('实时字幕已开启');
            } else {
                stopSpeechRecognition();
                showToast('实时字幕已关闭');
            }
        }

        function startSpeechRecognition(SpeechRecognition) {
            stopSpeechRecognition();
            recognition = new SpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = 'zh-CN';

            recognition.onresult = (event) => {
                let interim = '';
                let finalChunk = '';
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    const transcript = event.results[i][0].transcript;
                    if (event.results[i].isFinal) finalChunk += transcript;
                    else interim += transcript;
                }
                if (finalChunk.trim()) {
                    addCaptionLine(displayName, finalChunk.trim());
                    signaling.sendCaption(finalChunk.trim(), true).catch(() => {});
                } else if (interim.trim()) {
                    renderCaptionPreview(displayName, interim.trim());
                }
            };

            recognition.onend = () => {
                if (captionsEnabled && inMeeting) {
                    try { recognition.start(); } catch (_) {}
                }
            };
            try { recognition.start(); } catch (_) {}
        }

        function stopSpeechRecognition() {
            if (recognition) {
                try {
                    recognition.onend = null;
                    recognition.stop();
                } catch (_) {}
                recognition = null;
            }
        }

        function addCaptionLine(speaker, text) {
            captionLines.push({ speaker, text });
            if (captionLines.length > 3) captionLines.shift();
            renderCaptions();
        }

        function renderCaptionPreview(speaker, interimText) {
            if (!captionsContent) return;
            const pastHtml = captionLines
                .map((l) => `<div class="caption-line"><span class="caption-speaker">${escapeHtml(l.speaker)}:</span><span>${escapeHtml(l.text)}</span></div>`)
                .join('');
            captionsContent.innerHTML = pastHtml +
                `<div class="caption-line"><span class="caption-speaker">${escapeHtml(speaker)}:</span><span>${escapeHtml(interimText)}</span></div>`;
        }

        function renderCaptions() {
            if (!captionsContent) return;
            captionsContent.innerHTML = captionLines
                .map((l) => `<div class="caption-line"><span class="caption-speaker">${escapeHtml(l.speaker)}:</span><span>${escapeHtml(l.text)}</span></div>`)
                .join('');
        }

        roomCaptionsBtn?.addEventListener('click', toggleCaptions);

        // 录制会议
        function toggleRecording() {
            if (mediaRecorder && mediaRecorder.state === 'recording') stopRecording();
            else startRecording();
        }

        function startRecording() {
            const streamToRecord = webrtc.localStream;
            if (!streamToRecord || streamToRecord.getTracks().length === 0) {
                showToast('没有可录制的音视频流');
                return;
            }
            try {
                recordedChunks = [];
                mediaRecorder = new MediaRecorder(streamToRecord);
                mediaRecorder.ondataavailable = (e) => {
                    if (e.data && e.data.size > 0) recordedChunks.push(e.data);
                };
                mediaRecorder.onstop = () => {
                    const blob = new Blob(recordedChunks, { type: 'video/webm' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `GoogleMeet-${meetingCode}-${Date.now()}.webm`;
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    setTimeout(() => URL.revokeObjectURL(url), 5000);
                    showToast('录制文件已下载 (WebM)');
                };
                mediaRecorder.start(1000);
                recordingSeconds = 0;
                recIndicator?.classList.remove('hidden');
                roomRecordBtn?.classList.add('active-feature');
                recordingInterval = setInterval(() => {
                    recordingSeconds++;
                    const m = String(Math.floor(recordingSeconds / 60)).padStart(2, '0');
                    const s = String(recordingSeconds % 60).padStart(2, '0');
                    if (recTimer) recTimer.textContent = `${m}:${s}`;
                }, 1000);
                showToast('开始录制会议');
            } catch (_) {
                showToast('当前浏览器不支持录制');
            }
        }

        function stopRecording() {
            clearInterval(recordingInterval);
            recIndicator?.classList.add('hidden');
            roomRecordBtn?.classList.remove('active-feature');
            if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop();
        }

        roomRecordBtn?.addEventListener('click', toggleRecording);

        // 视频网格渲染
        function renderVideoGrid() {
            if (!videoGrid || !inMeeting) return;

            const allParticipants = [];
            const localInfo = participantMap.get(peerId) || {
                peerId,
                name: displayName,
                micOn: webrtc.micOn,
                camOn: webrtc.camOn,
                screenSharing: webrtc.isScreenSharing,
                handRaised
            };
            allParticipants.push({ ...localInfo, isLocal: true, stream: webrtc.localStream });

            for (const [remoteId, pInfo] of participantMap.entries()) {
                if (remoteId === peerId) continue;
                allParticipants.push({
                    ...pInfo,
                    isLocal: false,
                    stream: remoteStreams.get(remoteId) || null
                });
            }

            videoGrid.dataset.count = String(Math.min(6, allParticipants.length));
            videoGrid.classList.toggle('has-pinned', Boolean(pinnedPeerId && participantMap.has(pinnedPeerId)));

            const existingIds = new Set(allParticipants.map((p) => p.peerId));
            Array.from(videoGrid.querySelectorAll('.video-tile')).forEach((el) => {
                if (!existingIds.has(el.dataset.peerId)) el.remove();
            });

            for (const p of allParticipants) {
                let tile = videoGrid.querySelector(`.video-tile[data-peer-id="${CSS.escape(p.peerId)}"]`);
                if (!tile) {
                    tile = createVideoTileElement(p);
                    videoGrid.appendChild(tile);
                }
                updateVideoTileElement(tile, p);
            }
        }

        function createVideoTileElement(p) {
            const tile = document.createElement('div');
            tile.className = 'video-tile';
            tile.dataset.peerId = p.peerId;
            tile.innerHTML = `
                <video autoplay playsinline ${p.isLocal ? 'muted' : ''}></video>
                <div class="tile-avatar-fallback">
                    <div class="tile-avatar-circle"></div>
                </div>
                <div class="tile-top-left">
                    <span class="tile-hand-badge hidden">✋ 已举手</span>
                </div>
                <div class="tile-top-right">
                    <button type="button" class="tile-action-btn btn-pin-tile" title="固定画面">📌</button>
                    <button type="button" class="tile-action-btn btn-pip-tile" title="画中画">⧉</button>
                    <button type="button" class="tile-action-btn btn-fs-tile" title="全屏">⛶</button>
                </div>
                <div class="tile-bottom-bar">
                    <span class="tile-name-label"></span>
                    <span class="tile-mic-badge"></span>
                </div>
            `;

            const videoEl = tile.querySelector('video');
            tile.querySelector('.btn-pin-tile')?.addEventListener('click', () => {
                pinnedPeerId = pinnedPeerId === p.peerId ? null : p.peerId;
                renderVideoGrid();
            });

            tile.querySelector('.btn-pip-tile')?.addEventListener('click', async () => {
                try {
                    if (document.pictureInPictureElement) await document.exitPictureInPicture();
                    else if (videoEl && videoEl.readyState >= 2) await videoEl.requestPictureInPicture();
                } catch (_) {}
            });

            tile.querySelector('.btn-fs-tile')?.addEventListener('click', () => {
                if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
                else tile.requestFullscreen().catch(() => {});
            });

            return tile;
        }

        function updateVideoTileElement(tile, p) {
            tile.classList.toggle('is-local', Boolean(p.isLocal));
            tile.classList.toggle('is-screen', Boolean(p.screenSharing));
            tile.classList.toggle('pinned', pinnedPeerId === p.peerId);
            tile.classList.toggle('speaking', speakingPeers.has(p.peerId));

            // 未开摄像头时也同步虚拟背景底色
            if (p.isLocal && virtualBgMode !== 'none' && !p.camOn) {
                tile.style.background = virtualBgMode === 'office'
                    ? 'linear-gradient(135deg, #0f172a, #1e3a8a)'
                    : virtualBgMode === 'sunset'
                    ? 'linear-gradient(135deg, #4c1d95, #ea580c)'
                    : virtualBgMode === 'library'
                    ? 'linear-gradient(135deg, #14532d, #78350f)'
                    : '#334155';
            } else {
                tile.style.background = '';
            }

            const videoEl = tile.querySelector('video');
            if (videoEl && p.stream && videoEl.srcObject !== p.stream) {
                videoEl.srcObject = p.stream;
                videoEl.play().catch(() => {});
            }

            const hasVideoTrack = Boolean(p.stream && p.stream.getVideoTracks().length > 0);
            const showVideo = hasVideoTrack && (p.camOn || p.screenSharing);

            const fallback = tile.querySelector('.tile-avatar-fallback');
            const avatarCircle = tile.querySelector('.tile-avatar-circle');
            if (avatarCircle) avatarCircle.textContent = getInitial(p.name);
            if (fallback) {
                fallback.classList.toggle('hidden', showVideo);
                if (!showVideo && p.isLocal && virtualBgMode !== 'none') {
                    fallback.style.background = 'rgba(20,22,26,0.45)';
                } else {
                    fallback.style.background = '';
                }
            }
            if (videoEl) videoEl.classList.toggle('hidden', !showVideo);

            const handBadge = tile.querySelector('.tile-hand-badge');
            if (handBadge) handBadge.classList.toggle('hidden', !p.handRaised);

            const nameLabel = tile.querySelector('.tile-name-label');
            if (nameLabel) {
                const suffix = p.isLocal ? ' (You)' : '';
                const presenting = p.screenSharing ? ' • 正在投屏' : '';
                nameLabel.textContent = `${p.name}${suffix}${presenting}`;
            }

            const micBadge = tile.querySelector('.tile-mic-badge');
            if (micBadge) {
                micBadge.classList.toggle('muted', !p.micOn);
                micBadge.textContent = p.micOn ? '🎙️' : '🔇';
            }
        }

        // 抽屉与添加人进来
        function openDrawer(name) {
            if (activeDrawer === name) {
                closeDrawers();
                return;
            }
            activeDrawer = name;
            sideDrawer?.classList.remove('hidden');
            drawerInfo?.classList.toggle('hidden', name !== 'info');
            drawerPeople?.classList.toggle('hidden', name !== 'people');
            drawerChat?.classList.toggle('hidden', name !== 'chat');
            if (name === 'chat') {
                unreadChatCount = 0;
                updateUnreadBadge();
            }
        }

        function closeDrawers() {
            activeDrawer = null;
            sideDrawer?.classList.add('hidden');
        }

        toggleInfoDrawerBtn?.addEventListener('click', () => openDrawer('info'));
        togglePeopleDrawerBtn?.addEventListener('click', () => openDrawer('people'));
        toggleChatDrawerBtn?.addEventListener('click', () => openDrawer('chat'));
        document.querySelectorAll('.close-drawer-btn').forEach((btn) => btn.addEventListener('click', closeDrawers));

        drawerCopyLinkBtn?.addEventListener('click', () => copyToClipboard(meetingUrl));
        peopleAddOthersBtn?.addEventListener('click', openInviteModal);
        topAddPeopleBtn?.addEventListener('click', openInviteModal);

        function renderParticipantsList() {
            const count = participantMap.size || 1;
            if (barPeopleCount) barPeopleCount.textContent = String(count);
            if (drawerPeopleCountBadge) drawerPeopleCountBadge.textContent = String(count);
            if (!participantsList) return;
            const filter = (peopleSearchInput?.value || '').trim().toLowerCase();
            participantsList.innerHTML = '';

            for (const p of participantMap.values()) {
                if (filter && !p.name.toLowerCase().includes(filter)) continue;
                const li = document.createElement('li');
                li.className = 'participant-row';
                li.innerHTML = `
                    <div class="participant-info">
                        <div class="participant-avatar">${escapeHtml(getInitial(p.name))}</div>
                        <span class="participant-name">${escapeHtml(p.name)}${p.peerId === peerId ? ' (You)' : ''}</span>
                    </div>
                    <div class="participant-status-icons">
                        ${p.handRaised ? '<span title="举手">✋</span>' : ''}
                        <span>${p.micOn ? '🎙️' : '🔇'}</span>
                    </div>
                `;
                participantsList.appendChild(li);
            }
        }

        peopleSearchInput?.addEventListener('input', renderParticipantsList);

        // 聊天
        function appendChatMessage({ senderName, text, isLocal, timestamp }) {
            if (!chatMessagesList) return;
            chatEmptyState?.classList.add('hidden');
            const timeStr = new Date((timestamp || Date.now() / 1000) * 1000).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit'
            });
            const msgEl = document.createElement('div');
            msgEl.className = `chat-msg ${isLocal ? 'local' : 'remote'}`;
            msgEl.innerHTML = `
                <div class="chat-msg-meta">${escapeHtml(isLocal ? 'You' : senderName)} • ${escapeHtml(timeStr)}</div>
                <div class="chat-msg-bubble">${escapeHtml(text)}</div>
            `;
            chatMessagesList.appendChild(msgEl);
            chatMessagesList.scrollTop = chatMessagesList.scrollHeight;

            if (!isLocal && activeDrawer !== 'chat') {
                unreadChatCount++;
                updateUnreadBadge();
            }
        }

        function updateUnreadBadge() {
            if (!chatUnreadBadge) return;
            chatUnreadBadge.textContent = String(unreadChatCount);
            chatUnreadBadge.classList.toggle('hidden', unreadChatCount === 0);
        }

        chatForm?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const text = (chatMessageInput?.value || '').trim();
            if (!text) return;
            chatMessageInput.value = '';
            appendChatMessage({ senderName: displayName, text, isLocal: true, timestamp: Date.now() / 1000 });
            await signaling.sendChat(text).catch(() => {});
        });

        chatQuickEmojis?.addEventListener('click', (e) => {
            const btn = e.target.closest('.quick-emoji-btn');
            if (!btn || !chatMessageInput) return;
            chatMessageInput.value += btn.dataset.emoji || '';
            chatMessageInput.focus();
        });

        function handleIncomingRoomEvent(ev) {
            if (!ev || !ev.type) return;
            const isSelf = ev.senderId === peerId;
            switch (ev.type) {
                case 'user_joined':
                    if (!isSelf) showToast(`${ev.senderName} 加入了会议`);
                    break;
                case 'user_left':
                    if (!isSelf) showToast(`${ev.senderName} 离开了会议`);
                    break;
                case 'chat':
                    if (!isSelf && ev.payload?.text) {
                        appendChatMessage({
                            senderName: ev.senderName,
                            text: ev.payload.text,
                            isLocal: false,
                            timestamp: ev.timestamp
                        });
                    }
                    break;
                case 'reaction':
                    if (!isSelf && ev.payload?.emoji) {
                        spawnFloatingReaction(ev.payload.emoji, ev.senderName);
                    }
                    break;
                case 'caption':
                    if (!isSelf && captionsEnabled && ev.payload?.text) {
                        addCaptionLine(ev.senderName, ev.payload.text);
                    }
                    break;
                case 'hand_raise':
                    if (!isSelf && ev.payload?.handRaised) {
                        showToast(`${ev.senderName} 举起了手 ✋`);
                    }
                    break;
                case 'screen_share':
                    if (!isSelf && ev.payload?.screenSharing) {
                        showToast(`${ev.senderName} 正在投屏`);
                    }
                    break;
            }
        }

        document.addEventListener('keydown', (e) => {
            if (!inMeeting) return;
            const tag = (e.target?.tagName || '').toLowerCase();
            if (tag === 'input' || tag === 'textarea') return;
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
                e.preventDefault();
                toggleRoomMic();
            } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
                e.preventDefault();
                toggleRoomCam();
            } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'c') {
                e.preventDefault();
                toggleCaptions();
            }
        });

        async function leaveMeeting() {
            inMeeting = false;
            if (mediaRecorder && mediaRecorder.state === 'recording') stopRecording();
            stopSpeechRecognition();
            closeDrawers();
            await signaling.leave();
            webrtc.cleanup();

            conferenceView?.classList.add('hidden');
            lobbyView?.classList.add('hidden');
            exitView?.classList.remove('hidden');

            let remaining = 60;
            if (exitCountdownSec) exitCountdownSec.textContent = String(remaining);
            exitCountdownTimer = setInterval(() => {
                remaining--;
                if (exitCountdownSec) exitCountdownSec.textContent = String(Math.max(0, remaining));
                if (remaining <= 0) {
                    clearInterval(exitCountdownTimer);
                    window.location.href = 'index.php';
                }
            }, 1000);
        }

        roomLeaveBtn?.addEventListener('click', leaveMeeting);
        rejoinMeetingBtn?.addEventListener('click', () => window.location.reload());
        exitStarRating?.addEventListener('click', (e) => {
            const btn = e.target.closest('.star-btn');
            if (!btn) return;
            const rating = Number(btn.dataset.rating || 0);
            exitStarRating.querySelectorAll('.star-btn').forEach((star) => {
                star.classList.toggle('selected', Number(star.dataset.rating || 0) <= rating);
            });
            feedbackThanksMsg?.classList.remove('hidden');
        });

        initLobbyPreview();
    }

    if (document.body.classList.contains('page-home')) {
        initHomePage();
    } else if (document.body.classList.contains('page-room')) {
        initRoomPage();
    }
})();
