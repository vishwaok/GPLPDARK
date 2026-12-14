<?php
/* POST /api/subscribe.php — footer newsletter signup */
declare(strict_types=1);
require __DIR__ . '/lib.php';

guard_request();
if (is_bot()) respond(true, 'Thank you! You\'re on the list.');
if (rate_limited('subscribe')) respond(false, 'Too many attempts. Please try again later.', [], 429);

$email = strtolower(one_line(field('email', 120)));
$err = [];
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $err['email'] = 'Enter a valid email address.';
if (empty($_POST['consent'])) $err['consent'] = 'Please agree to receive emails.';
if ($err) respond(false, reset($err), $err, 422);

/* de-duplicate across all months */
foreach (glob($CFG['data_dir'] . '/subscribers-*.csv') ?: [] as $f) {
    if (stripos((string)file_get_contents($f), ',' . $email . ',') !== false) respond(true, 'You\'re already subscribed — thanks!');
}

save_csv('subscribers', ['subscribed' => date('Y-m-d H:i:s'), 'email' => $email, 'consent' => 'yes', 'ip' => client_ip()]);

send_mail($CFG['to_email'], $CFG['to_name'], "New newsletter subscriber: $email",
    email_shell('New subscriber', '<p style="font-size:15px">' . htmlspecialchars($email) . ' subscribed to Green Powers updates.</p>'),
    "$email subscribed to Green Powers updates.");

respond(true, 'Thank you! You\'re on the list.');
