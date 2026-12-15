<?php
$code = strtolower(trim($_GET['code'] ?? ''));
if (!preg_match('/^[a-z0-9]{3}-[a-z0-9]{4}-[a-z0-9]{3}$/', $code)) { header('Location: index.php'); exit; }
$dir = __DIR__ . '/data/rooms';
if (!is_dir($dir)) @mkdir($dir, 0775, true);
$f = "$dir/$code.json";
if (!file_exists($f)) @file_put_contents($f, json_encode(['code' => $code, 'created' => time(), 'participants' => new stdClass, 'signals' => new stdClass, 'events' => [], 'seq' => 0]), LOCK_EX);
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
$base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/');
$url = ($https ? 'https' : 'http') . '://' . $_SERVER['HTTP_HOST'] . $base . '/room.php?code=' . $code;
$I = [
 'mic' => 'M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z',
 'micoff' => 'M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z',
 'cam' => 'M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z',
 'camoff' => 'M21 6.5l-4 4V7c0-.55-.45-1-1-1H9.82L21 17.18V6.5zM3.27 2L2 3.27 4.73 6H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.21 0 .39-.08.55-.18L19.73 21 21 19.73 3.27 2z',
 'end' => 'M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08a.956.956 0 0 1-.29-.7c0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28a11.27 11.27 0 0 0-2.67-1.85.996.996 0 0 1-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z',
];
function ic($k, $cls = '') { global $I; return '<svg class="' . $cls . '" viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="' . $I[$k] . '"/></svg>'; }
function toggleIcons($kind) { return ic($kind, "icon-$kind-on") . ic($kind . 'off', "icon-$kind-off hidden"); }
$e = fn($s) => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
?><!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Meet - <?= $e($code) ?></title><link rel="stylesheet" href="assets/css/style.css"></head>
<body class="page-room" data-meeting-code="<?= $e($code) ?>" data-meeting-url="<?= $e($url) ?>">

<!-- LOBBY -->
<main id="lobbyView" class="lobby">
  <div>
    <div class="video-box" id="lobbyVideoBox">
      <video id="lobbyVideoPreview" autoplay muted playsinline></video>
      <div id="lobbyCameraOffState" class="camera-off hidden"><div class="avatar big" id="lobbyAvatarInitial">G</div><p id="lobbyCameraStatusText"></p><button class="btn" id="retryCameraBtn">重试摄像头</button></div>
      <span class="name-tag" id="lobbyPreviewNameTag"></span><span class="mic-state" id="lobbyMicStateBadge"></span>
      <div class="lobby-controls">
        <button class="round-btn" id="lobbyMicToggleBtn"><?= toggleIcons('mic') ?></button>
        <button class="round-btn" id="lobbyCamToggleBtn"><?= toggleIcons('cam') ?></button>
        <button class="round-btn" id="lobbySettingsBtn">⚙️</button></div>
    </div>
    <div class="bg-presets" id="lobbyBgPresets"><span class="mu">背景:</span>
      <button class="bg-preset-btn active" data-bg="none">无</button><button class="bg-preset-btn" data-bg="blur">模糊</button><button class="bg-preset-btn" data-bg="office">办公室</button><button class="bg-preset-btn" data-bg="sunset">日落</button><button class="bg-preset-btn" data-bg="library">图书馆</button></div>
  </div>
  <div class="lobby-side"><h2>Ready to join?</h2><p class="mu">Meeting code: <?= $e($code) ?></p>
    <input id="lobbyDisplayNameInput" maxlength="50" placeholder="Your name">
    <div class="row"><button class="btn btn-primary" id="lobbyJoinNowBtn">Join now</button><button class="btn" id="lobbyPresentNowBtn">🖥️ Present</button></div>
    <div class="row"><button class="btn btn-text" id="lobbyCopyInviteBtn">👥 Invite</button><button class="btn btn-text" id="lobbyCopyLinkBtn">🔗 Copy link</button></div></div>
</main>

<!-- CONFERENCE -->
<main id="conferenceView" class="conference hidden">
  <div class="conf-top"><span id="roomClock" class="mu"></span><span id="recIndicator" class="rec hidden">● REC <span id="recTimer">00:00</span></span>
    <div id="localScreenShareBanner" class="share-banner hidden">你正在投屏 <button class="btn" id="stopShareBannerBtn">停止</button></div>
    <button class="btn btn-primary" id="topAddPeopleBtn">👤＋ 添加人进来</button></div>
  <div class="stage"><div id="videoGrid" class="video-grid" data-count="1"></div>
    <aside id="sideDrawer" class="drawer hidden">
      <section id="drawerInfo" class="hidden"><div class="drawer-head"><h3>Meeting details</h3><button class="icon-btn close-drawer-btn">✕</button></div>
        <p class="mu">Joining info</p><p class="url"><?= $e($url) ?></p><button class="btn" id="drawerCopyLinkBtn">📋 Copy joining link</button>
        <p class="mu">Meeting code</p><p class="code"><?= $e($code) ?></p><p class="mu">Share this meeting code or link with people you want in the meeting.</p></section>
      <section id="drawerPeople" class="hidden"><div class="drawer-head"><h3>People</h3><button class="icon-btn close-drawer-btn">✕</button></div>
        <button class="btn" id="peopleAddOthersBtn">🔗 Add others (Copy link)</button><input id="peopleSearchInput" placeholder="Search for people">
        <p class="mu">In Call <span class="badge" id="drawerPeopleCountBadge">1</span></p><ul id="participantsList"></ul></section>
      <section id="drawerChat" class="hidden chat"><div class="drawer-head"><h3>In-call messages</h3><button class="icon-btn close-drawer-btn">✕</button></div>
        <div id="chatMessagesList" class="chat-list"><p id="chatEmptyState" class="mu">No messages yet. Messages can only be seen by people in the call and are deleted when the call ends.</p></div>
        <div id="chatQuickEmojis" class="quick"><button class="quick-emoji-btn" data-emoji="👍">👍</button><button class="quick-emoji-btn" data-emoji="👏">👏</button><button class="quick-emoji-btn" data-emoji="❤️">❤️</button><button class="quick-emoji-btn" data-emoji="🎉">🎉</button><button class="quick-emoji-btn" data-emoji="😂">😂</button><button class="quick-emoji-btn" data-emoji="👋">👋</button></div>
        <form id="chatForm" class="row"><input id="chatMessageInput" maxlength="500" placeholder="Send a message" autocomplete="off"><button class="icon-btn" type="submit">➤</button></form></section>
    </aside></div>
  <div id="reactionsLayer" class="reactions-layer"></div>
  <div id="captionsOverlay" class="captions hidden"><div id="captionsContent"></div></div>

  <div id="reactionPicker" class="popup hidden">
    <button class="reaction-choice" data-reaction="❤️" data-label="Love">❤️</button><button class="reaction-choice" data-reaction="👍" data-label="Thumbs up">👍</button><button class="reaction-choice" data-reaction="🎉" data-label="Celebrate">🎉</button><button class="reaction-choice" data-reaction="👏" data-label="Applause">👏</button><button class="reaction-choice" data-reaction="😂" data-label="Laugh">😂</button><button class="reaction-choice" data-reaction="😮" data-label="Surprised">😮</button><button class="reaction-choice" data-reaction="😢" data-label="Sad">😢</button><button class="reaction-choice" data-reaction="🤔" data-label="Thinking">🤔</button><button class="reaction-choice" data-reaction="👎" data-label="Thumbs down">👎</button></div>
  <div id="roomBgPicker" class="popup bgpop hidden"><div id="roomBgPresets">
    <button class="bg-preset-btn active" data-bg="none">无</button><button class="bg-preset-btn" data-bg="blur">模糊</button><button class="bg-preset-btn" data-bg="office">办公室</button><button class="bg-preset-btn" data-bg="sunset">日落</button><button class="bg-preset-btn" data-bg="library">图书馆</button></div></div>

  <footer class="bar">
    <div class="bar-main">
      <button class="round-btn" id="roomMicBtn" title="Microphone (Ctrl+D)"><?= toggleIcons('mic') ?></button>
      <button class="round-btn" id="roomCamBtn" title="Camera (Ctrl+E)"><?= toggleIcons('cam') ?></button>
      <button class="pill-btn" id="roomBgToggleBtn">🖼️ 背景</button>
      <button class="pill-btn" id="roomScreenShareBtn">🖥️ 投屏</button>
      <button class="pill-btn" id="roomRaiseHandBtn">✋ 举手</button>
      <button class="round-btn" id="roomReactionsBtn" title="Reactions">😊</button>
      <button class="round-btn" id="roomCaptionsBtn" title="Captions (C)">CC</button>
      <button class="round-btn" id="roomRecordBtn" title="Record">⏺</button>
      <button class="round-btn" id="roomSettingsBtn" title="Settings">⚙️</button>
      <button class="round-btn end" id="roomLeaveBtn" title="Leave"><?= ic('end') ?></button></div>
    <div class="bar-sub">
      <button class="icon-btn" id="toggleInfoDrawerBtn" title="Meeting details">ℹ️</button>
      <button class="icon-btn rel" id="togglePeopleDrawerBtn" title="People">👥<span class="badge-dot" id="barPeopleCount">1</span></button>
      <button class="icon-btn rel" id="toggleChatDrawerBtn" title="Chat">💬<span class="badge-dot hidden" id="chatUnreadBadge">0</span></button></div>
  </footer>
</main>

<div class="modal-overlay" id="inviteModal"><div class="modal-box"><div class="modal-head"><h3>Add others</h3><button class="icon-btn" id="closeInviteModalBtn">✕</button></div>
  <p class="mu">Share this link with people you want in the meeting.</p>
  <div class="row"><input id="inviteModalUrlInput" readonly value="<?= $e($url) ?>"><button class="btn btn-primary" id="inviteModalCopyBtn">📋 Copy</button></div></div></div>

<!-- EXIT -->
<main id="exitView" class="exit hidden"><h1>You left the meeting</h1>
  <div class="row"><button class="btn" id="rejoinMeetingBtn">Rejoin</button><a class="btn btn-primary" href="index.php">Return to home screen</a></div>
  <div class="fb"><p>How was the audio and video quality?</p>
    <div id="exitStarRating" class="stars"><button class="star-btn" data-rating="1" title="Very Poor">★</button><button class="star-btn" data-rating="2" title="Poor">★</button><button class="star-btn" data-rating="3" title="Average">★</button><button class="star-btn" data-rating="4" title="Good">★</button><button class="star-btn" data-rating="5" title="Excellent">★</button></div>
    <p id="feedbackThanksMsg" class="mu hidden">Thank you for your feedback!</p></div>
  <p class="mu">Returning to the home screen in <b id="exitCountdownSec">60</b>s</p></main>

<div id="toastContainer"></div>
<script src="assets/js/settings.js"></script><script src="assets/js/signaling.js"></script><script src="assets/js/webrtc.js"></script><script src="assets/js/app.js"></script>
</body></html>
