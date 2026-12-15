<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function out($a, $c = 200) { http_response_code($c); echo json_encode($a); exit; }
$action = $_GET['action'] ?? '';
$dir = __DIR__ . '/../data/rooms';
if (!is_dir($dir)) @mkdir($dir, 0775, true);
if (!is_dir($dir) || !is_writable($dir)) out(['success' => false, 'error' => 'data/rooms is not writable'], 500);

function roomUrl($code) {
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    $base = rtrim(str_replace('\\', '/', dirname(dirname($_SERVER['SCRIPT_NAME']))), '/');
    return ($https ? 'https' : 'http') . '://' . $_SERVER['HTTP_HOST'] . $base . '/room.php?code=' . $code;
}
function newRoomFile($file, $code) {
    file_put_contents($file, json_encode(['code' => $code, 'created' => time(), 'participants' => new stdClass, 'signals' => new stdClass, 'events' => [], 'seq' => 0]), LOCK_EX);
}
function genCode() {
    $c = 'abcdefghijklmnopqrstuvwxyz0123456789';
    $p = function ($n) use ($c) { $s = ''; for ($i = 0; $i < $n; $i++) $s .= $c[random_int(0, 35)]; return $s; };
    return $p(3) . '-' . $p(4) . '-' . $p(3);
}
function normalizeCode($v) {
    $v = strtolower(trim((string)$v));
    if (preg_match('/([a-z0-9]{3}-[a-z0-9]{4}-[a-z0-9]{3})/', $v, $m)) return $m[1];
    if (!preg_match('/[\/.:?=]/', $v)) {
        $s = preg_replace('/[^a-z0-9]/', '', $v);
        if (strlen($s) === 10) return substr($s, 0, 3) . '-' . substr($s, 3, 4) . '-' . substr($s, 7);
    }
    return '';
}

if ($action === 'create') {
    for ($i = 0; $i < 20; $i++) {
        $code = genCode();
        $file = "$dir/$code.json";
        if (!file_exists($file)) { newRoomFile($file, $code); out(['success' => true, 'code' => $code, 'roomUrl' => roomUrl($code)]); }
    }
    out(['success' => false, 'error' => 'Could not create room'], 500);
}
if ($action === 'validate') {
    $code = normalizeCode($_GET['code'] ?? '');
    if ($code === '') out(['success' => false, 'valid' => false, 'error' => '无效的会议号或链接 (格式: xxx-xxxx-xxx)'], 400);
    $file = "$dir/$code.json";
    if (!file_exists($file)) newRoomFile($file, $code);
    out(['success' => true, 'valid' => true, 'code' => $code, 'roomUrl' => roomUrl($code)]);
}
out(['success' => false, 'error' => 'Unknown action'], 400);
