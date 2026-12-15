<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function out($a) { echo json_encode($a); exit; }
function fail($m, $c = 400) { http_response_code($c); out(['success' => false, 'error' => $m]); }
function ev(&$R, $type, $from, $name, $payload = []) {
    $R['seq']++;
    $R['events'][] = ['n' => $R['seq'], 'type' => $type, 'senderId' => $from, 'senderName' => $name, 'payload' => (object)$payload, 'timestamp' => microtime(true)];
    if (count($R['events']) > 100) $R['events'] = array_slice($R['events'], -100);
}
function clean($s, $n) { return mb_substr(trim(strip_tags((string)$s)), 0, $n); }

$in = json_decode(file_get_contents('php://input'), true);
if (!is_array($in)) $in = $_POST;
$act = $in['action'] ?? '';
$room = strtolower(trim($in['code'] ?? ''));
$id = preg_replace('/[^a-zA-Z0-9_-]/', '', $in['peerId'] ?? '');
if (!preg_match('/^[a-z0-9]{3}-[a-z0-9]{4}-[a-z0-9]{3}$/', $room)) fail('Invalid room');
if ($id === '' || strlen($id) > 60) fail('Invalid peer id');
$dir = __DIR__ . '/../data/rooms';
if (!is_dir($dir)) @mkdir($dir, 0775, true);
$fp = @fopen("$dir/$room.json", 'c+');
if (!$fp) fail('Storage error', 500);
flock($fp, LOCK_EX);
$R = json_decode(stream_get_contents($fp), true);
if (!is_array($R)) $R = ['code' => $room, 'created' => time()];
foreach (['participants', 'signals', 'events'] as $k) if (!isset($R[$k]) || !is_array($R[$k])) $R[$k] = [];
if (!isset($R['seq'])) $R['seq'] = 0;
$now = time();

// stale participant cleanup (> 15 s without heartbeat)
foreach ($R['participants'] as $pid => $p) {
    if ($now - $p['lastSeen'] > 15) {
        unset($R['participants'][$pid], $R['signals'][$pid]);
        ev($R, 'user_left', $pid, $p['name']);
    }
}
$st = is_array($in['state'] ?? null) ? $in['state'] : [];
$apply = function ($p) use ($st) {
    foreach (['micOn', 'camOn', 'screenSharing', 'handRaised'] as $k) if (array_key_exists($k, $st)) $p[$k] = (bool)$st[$k];
    return $p;
};
$fresh = fn($name) => ['name' => clean($name, 50) ?: 'Guest', 'micOn' => true, 'camOn' => true, 'screenSharing' => false, 'handRaised' => false, 'lastSeen' => $now];
$resp = ['success' => true];

switch ($act) {
    case 'join':
        $R['participants'][$id] = $apply($fresh($in['name'] ?? ''));
        $R['signals'][$id] = [];
        ev($R, 'user_joined', $id, $R['participants'][$id]['name']);
        $resp['since'] = $R['seq'];
        break;
    case 'heartbeat':
        if (!isset($R['participants'][$id])) {
            $R['participants'][$id] = $fresh($in['name'] ?? '');
            $R['signals'][$id] = [];
            ev($R, 'user_joined', $id, $R['participants'][$id]['name']);
        }
        $p = $apply($R['participants'][$id]);
        $p['lastSeen'] = $now;
        $R['participants'][$id] = $p;
        $since = (int)($in['since'] ?? 0);
        $resp['signals'] = $R['signals'][$id] ?? [];
        $R['signals'][$id] = [];
        $resp['events'] = array_values(array_filter($R['events'], fn($e) => $e['n'] > $since));
        $resp['since'] = $R['seq'];
        break;
    case 'update':
        if (isset($R['participants'][$id])) $R['participants'][$id] = $apply($R['participants'][$id]);
        break;
    case 'signal':
        $to = preg_replace('/[^a-zA-Z0-9_-]/', '', $in['to'] ?? '');
        if (!isset($R['participants'][$to])) { $resp['delivered'] = false; break; }
        $R['signals'][$to][] = ['from' => $id, 'data' => $in['data'] ?? null];
        if (count($R['signals'][$to]) > 300) $R['signals'][$to] = array_slice($R['signals'][$to], -300);
        $resp['delivered'] = true;
        break;
    case 'event':
        $type = $in['type'] ?? '';
        if (!in_array($type, ['chat', 'reaction', 'caption', 'hand_raise', 'screen_share'], true) || !isset($R['participants'][$id])) fail('Bad event');
        $d = is_array($in['payload'] ?? null) ? $in['payload'] : [];
        $pl = [];
        if ($type === 'chat') $pl['text'] = clean($d['text'] ?? '', 500);
        if ($type === 'caption') { $pl['text'] = clean($d['text'] ?? '', 300); $pl['final'] = !empty($d['final']); }
        if ($type === 'reaction') { $pl['emoji'] = mb_substr((string)($d['emoji'] ?? ''), 0, 8); $pl['label'] = clean($d['label'] ?? '', 30); }
        if ($type === 'hand_raise') { $pl['handRaised'] = !empty($d['handRaised']); $R['participants'][$id]['handRaised'] = $pl['handRaised']; }
        if ($type === 'screen_share') { $pl['screenSharing'] = !empty($d['screenSharing']); $R['participants'][$id]['screenSharing'] = $pl['screenSharing']; }
        if (($type === 'chat' || $type === 'caption') && $pl['text'] === '') fail('Empty');
        ev($R, $type, $id, $R['participants'][$id]['name'], $pl);
        break;
    case 'leave':
        if (isset($R['participants'][$id])) {
            $nm = $R['participants'][$id]['name'];
            unset($R['participants'][$id], $R['signals'][$id]);
            ev($R, 'user_left', $id, $nm);
        }
        break;
    default:
        flock($fp, LOCK_UN); fclose($fp); fail('Unknown action');
}
$resp['participants'] = [];
foreach ($R['participants'] as $pid => $p) {
    $resp['participants'][] = ['peerId' => $pid, 'name' => $p['name'], 'micOn' => $p['micOn'], 'camOn' => $p['camOn'], 'screenSharing' => $p['screenSharing'], 'handRaised' => $p['handRaised']];
}
if (empty($R['participants'])) $R['participants'] = new stdClass;
if (empty($R['signals'])) $R['signals'] = new stdClass;
ftruncate($fp, 0); rewind($fp);
fwrite($fp, json_encode($R));
fflush($fp); flock($fp, LOCK_UN); fclose($fp);
out($resp);
