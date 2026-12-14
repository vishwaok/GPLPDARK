<?php
/* Green Powers — shared helpers for the form endpoints */
declare(strict_types=1);

date_default_timezone_set('Asia/Kolkata');
$CFG = require __DIR__ . '/config.php';

function wants_json(): bool {
    return (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') === 'fetch')
        || str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json');
}

function respond(bool $ok, string $message, array $errors = [], int $code = 200): never {
    global $CFG;
    if (!wants_json()) {                     // plain HTML form post (no JS)
        if ($ok) { header('Location: ' . $CFG['redirect_ok'], true, 303); exit; }
        http_response_code($code);
        header('Content-Type: text/html; charset=utf-8');
        echo '<!doctype html><meta charset="utf-8"><title>Form error</title><body style="font-family:sans-serif;background:#060705;color:#eee;padding:40px">'
           . '<h2>' . htmlspecialchars($message) . '</h2><ul>';
        foreach ($errors as $e) echo '<li>' . htmlspecialchars($e) . '</li>';
        echo '</ul><p><a style="color:#8FBE00" href="javascript:history.back()">← Go back</a></p></body>';
        exit;
    }
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode(['ok' => $ok, 'message' => $message, 'errors' => (object)$errors], JSON_UNESCAPED_UNICODE);
    exit;
}

function guard_request(): void {
    global $CFG;
    header('X-Content-Type-Options: nosniff');
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') respond(false, 'Method not allowed.', [], 405);

    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '') {
        $host = $_SERVER['HTTP_HOST'] ?? '';
        $same = parse_url($origin, PHP_URL_HOST) === explode(':', $host)[0];
        if (!$same && !in_array($origin, $CFG['allowed_origins'], true)) respond(false, 'Origin not allowed.', [], 403);
    }
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 64 * 1024) respond(false, 'Submission too large.', [], 413);
}

/** Bots: honeypot filled, or form submitted inhumanly fast. Pretend success. */
function is_bot(): bool {
    global $CFG;
    if (trim((string)($_POST['website'] ?? '')) !== '') return true;
    $ts = (int)($_POST['_ts'] ?? 0);
    if ($ts > 0 && (time() - $ts) < $CFG['min_seconds']) return true;
    return false;
}

function client_ip(): string {
    return substr((string)($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'), 0, 45);
}

function rate_limited(string $bucket): bool {
    global $CFG;
    $dir = $CFG['data_dir'];
    if (!is_dir($dir)) @mkdir($dir, 0750, true);
    $file = $dir . '/.rate_' . $bucket . '.json';
    $fp = @fopen($file, 'c+');
    if (!$fp) return false;
    flock($fp, LOCK_EX);
    $data = json_decode((string)stream_get_contents($fp), true) ?: [];
    $now = time(); $ip = client_ip();
    foreach ($data as $k => $list) {                     // drop expired
        $data[$k] = array_values(array_filter($list, fn($t) => $t > $now - $CFG['rate_window']));
        if (!$data[$k]) unset($data[$k]);
    }
    $hits = $data[$ip] ?? [];
    $limited = count($hits) >= $CFG['rate_limit'];
    if (!$limited) { $hits[] = $now; $data[$ip] = $hits; }
    ftruncate($fp, 0); rewind($fp); fwrite($fp, json_encode($data));
    flock($fp, LOCK_UN); fclose($fp);
    return $limited;
}

function field(string $k, int $max = 200): string {
    $v = (string)($_POST[$k] ?? '');
    $v = str_replace(["\r\n", "\r"], "\n", $v);
    $v = preg_replace('/[^\P{C}\n\t]/u', '', $v) ?? '';   // strip control chars
    return mb_substr(trim($v), 0, $max);
}

function one_line(string $v): string { return trim(preg_replace('/[\r\n]+/', ' ', $v) ?? ''); }

function save_csv(string $name, array $row): bool {
    global $CFG;
    $dir = $CFG['data_dir'];
    if (!is_dir($dir)) @mkdir($dir, 0750, true);
    $file = "$dir/$name-" . date('Y-m') . '.csv';
    $new = !file_exists($file);
    $fp = @fopen($file, 'a');
    if (!$fp) return false;
    flock($fp, LOCK_EX);
    if ($new) { fwrite($fp, "\xEF\xBB\xBF"); fputcsv($fp, array_keys($row)); }   // BOM → opens cleanly in Excel
    // neutralise spreadsheet formula injection
    $safe = array_map(fn($v) => preg_match('/^[=+\-@\t]/', (string)$v) ? "'" . $v : $v, array_values($row));
    fputcsv($fp, $safe);
    flock($fp, LOCK_UN); fclose($fp);
    return true;
}

/* ---------------- email ---------------- */
function enc_header(string $s): string { return '=?UTF-8?B?' . base64_encode($s) . '?='; }

function send_mail(string $toEmail, string $toName, string $subject, string $html, string $text, ?string $replyTo = null, ?string $replyName = null): bool {
    global $CFG;
    $boundary = 'gp_' . bin2hex(random_bytes(8));
    $from = enc_header($CFG['from_name']) . " <{$CFG['from_email']}>";
    $headers = [
        'From: ' . $from,
        'MIME-Version: 1.0',
        'Content-Type: multipart/alternative; boundary="' . $boundary . '"',
        'X-Mailer: GreenPowers-Web',
        'Date: ' . date('r'),
        'Message-ID: <' . bin2hex(random_bytes(10)) . '@' . substr(strrchr($CFG['from_email'], '@'), 1) . '>',
    ];
    if ($replyTo) $headers[] = 'Reply-To: ' . ($replyName ? enc_header($replyName) . ' ' : '') . "<$replyTo>";
    $body = "--$boundary\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
          . chunk_split(base64_encode($text))
          . "--$boundary\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
          . chunk_split(base64_encode($html))
          . "--$boundary--\r\n";

    if (($CFG['transport'] ?? 'mail') === 'smtp') {
        return smtp_send($toEmail, $toName, $subject, $headers, $body);
    }
    return @mail("$toName <$toEmail>", enc_header($subject), $body, implode("\r\n", $headers), '-f' . $CFG['from_email']);
}

function smtp_send(string $to, string $toName, string $subject, array $headers, string $body): bool {
    global $CFG; $s = $CFG['smtp'];
    $host = ($s['secure'] === 'ssl' ? 'ssl://' : '') . $s['host'];
    $fp = @stream_socket_client("$host:{$s['port']}", $errno, $errstr, 15);
    if (!$fp) { error_log("SMTP connect failed: $errstr"); return false; }
    stream_set_timeout($fp, 15);
    $read = function () use ($fp) { $d = ''; while (($l = fgets($fp, 515)) !== false) { $d .= $l; if (isset($l[3]) && $l[3] === ' ') break; } return $d; };
    $cmd  = function (string $c, array $ok) use ($fp, $read) { if ($c !== '') fwrite($fp, $c . "\r\n"); $r = $read(); if (!in_array((int)substr($r, 0, 3), $ok, true)) throw new RuntimeException(trim($r)); return $r; };
    try {
        $cmd('', [220]);
        $ehlo = 'EHLO ' . ($_SERVER['SERVER_NAME'] ?? 'localhost');
        $cmd($ehlo, [250]);
        if ($s['secure'] === 'tls') {
            $cmd('STARTTLS', [220]);
            if (!stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) throw new RuntimeException('TLS failed');
            $cmd($ehlo, [250]);
        }
        $cmd('AUTH LOGIN', [334]);
        $cmd(base64_encode($s['user']), [334]);
        $cmd(base64_encode($s['pass']), [235]);
        $cmd("MAIL FROM:<{$CFG['from_email']}>", [250]);
        $cmd("RCPT TO:<$to>", [250, 251]);
        $cmd('DATA', [354]);
        $msg = implode("\r\n", array_merge(['To: ' . enc_header($toName) . " <$to>", 'Subject: ' . enc_header($subject)], $headers)) . "\r\n\r\n" . $body;
        $msg = preg_replace('/^\./m', '..', $msg);
        $cmd($msg . "\r\n.", [250]);
        $cmd('QUIT', [221]);
        fclose($fp);
        return true;
    } catch (Throwable $e) {
        error_log('SMTP error: ' . $e->getMessage());
        @fclose($fp);
        return false;
    }
}

function email_shell(string $title, string $inner): string {
    return '<!doctype html><html><body style="margin:0;background:#f3f4ef;font-family:Arial,sans-serif;color:#10140d">'
        . '<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 12px">'
        . '<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #e2e4dc">'
        . '<tr><td style="background:#060705;padding:20px 26px;color:#8FBE00;font-family:monospace;font-size:12px;letter-spacing:2px;text-transform:uppercase">Green Powers &mdash; ' . htmlspecialchars($title) . '</td></tr>'
        . '<tr><td style="padding:26px">' . $inner . '</td></tr>'
        . '<tr><td style="padding:16px 26px;border-top:1px solid #e2e4dc;font-size:12px;color:#777">73, Women Industrial Park, SIDCO Kappalur, Madurai 625008 &middot; +91 73059 80855 &middot; sales@greenpowers.in</td></tr>'
        . '</table></td></tr></table></body></html>';
}
