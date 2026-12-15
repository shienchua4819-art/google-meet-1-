<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Google Meet</title><link rel="stylesheet" href="assets/css/style.css"></head>
<body class="page-home">
<header class="top-nav">
  <a class="brand" href="index.php"><span class="brand-ic">🎥</span><span><b>Google</b> Meet</span></a>
  <span id="navDateTime" class="nav-clock"></span>
  <div class="dropdown-wrapper"><button class="icon-btn" id="helpMenuBtn" title="Help">❔</button>
    <div class="dropdown-menu" id="helpDropdown"><button class="menu-item" id="openShortcutsHelpBtn">⌨️ Keyboard shortcuts</button><button class="menu-item" id="openFeedbackHelpBtn">💬 Report feedback</button></div></div>
  <button class="icon-btn" id="homeSettingsBtn" title="Settings">⚙️</button>
  <div class="dropdown-wrapper"><button class="avatar" id="profileMenuBtn" title="Profile"><span id="navAvatarInitial">G</span></button>
    <div class="dropdown-menu profile-menu" id="profileDropdown"><div class="avatar big" id="profileLargeInitial">G</div><div id="profileDisplayNameLabel" class="pname"></div>
      <input id="profileNameInput" maxlength="50" placeholder="Display name"><button class="btn btn-primary" id="saveProfileNameBtn">Save Name</button></div></div>
</header>
<main class="hero">
  <section>
    <h1>Video calls and meetings for everyone</h1>
    <p class="hero-sub">Connect, collaborate and celebrate from anywhere with Google Meet.</p>
    <div class="hero-actions">
      <div class="new-meeting-wrapper"><button class="btn btn-primary" id="newMeetingBtn">🎥 New meeting</button>
        <div class="dropdown-menu left" id="newMeetingMenu"><button class="menu-item" id="createMeetingLaterBtn">🔗 Create a meeting for later</button><button class="menu-item" id="startInstantMeetingBtn">⚡ Start an instant meeting</button></div></div>
      <div class="code-field">⌨️<input id="meetingCodeInput" placeholder="Enter a code or link" autocomplete="off"></div>
      <button class="btn btn-text" id="joinMeetingBtn" disabled>Join</button>
    </div>
    <p id="homeJoinError" class="err"></p>
  </section>
  <section class="carousel" id="homeCarousel">
    <div class="carousel-slide active"><div class="big">🎥</div><h3>Get a link you can share</h3><p>Click New meeting to get a link you can send to people you want to meet with.</p></div>
    <div class="carousel-slide"><div class="big">👥</div><h3>See everyone together</h3><p>Meet with many people at once in a flexible video grid.</p></div>
    <div class="carousel-slide"><div class="big">🖥️</div><h3>Present your screen</h3><p>Share your whole screen, a window or a tab with everyone in the call.</p></div>
    <div class="carousel-slide"><div class="big">🔒</div><h3>Your meeting is safe</h3><p>Only people with the meeting code or link can join.</p></div>
    <div class="carousel-ctl"><button class="icon-btn" id="carouselPrevBtn">‹</button>
      <span class="carousel-dots"><i class="carousel-dot active" data-slide="0"></i><i class="carousel-dot" data-slide="1"></i><i class="carousel-dot" data-slide="2"></i><i class="carousel-dot" data-slide="3"></i></span>
      <button class="icon-btn" id="carouselNextBtn">›</button></div>
  </section>
</main>

<div class="modal-overlay" id="shortcutsModal"><div class="modal-box"><div class="modal-head"><h3>Keyboard shortcuts</h3><button class="icon-btn" id="closeShortcutsModalBtn">✕</button></div>
  <table class="kt"><tr><td><kbd>Ctrl + D</kbd></td><td>Turn microphone on/off</td></tr><tr><td><kbd>Ctrl + E</kbd></td><td>Turn camera on/off</td></tr><tr><td><kbd>C</kbd></td><td>Turn captions on/off</td></tr></table></div></div>
<div class="modal-overlay" id="feedbackModal"><div class="modal-box"><div class="modal-head"><h3>Report feedback</h3><button class="icon-btn" id="closeFeedbackModalBtn">✕</button></div>
  <textarea id="feedbackTextarea" placeholder="Describe your feedback"></textarea><div class="row"><button class="btn btn-primary" id="submitFeedbackBtn">Send</button><button class="btn" id="cancelFeedbackBtn">Cancel</button></div></div></div>
<div class="modal-overlay" id="laterMeetingModal"><div class="modal-box"><div class="modal-head"><h3>Here's your joining info</h3><button class="icon-btn" id="closeLaterModalBtn">✕</button></div>
  <p class="mu">Send this to people you want to meet with. Meeting code: <b id="laterMeetingCodeText"></b></p>
  <div class="row"><input id="laterMeetingUrlInput" readonly><button class="btn btn-primary" id="copyLaterLinkBtn">📋 Copy</button></div></div></div>
<div id="toastContainer"></div>
<script src="assets/js/settings.js"></script><script src="assets/js/signaling.js"></script><script src="assets/js/webrtc.js"></script><script src="assets/js/app.js"></script>
</body></html>
