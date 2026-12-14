<?php
/* POST /api/contact.php — enquiry form */
declare(strict_types=1);
require __DIR__ . '/lib.php';

guard_request();
if (is_bot()) respond(true, 'Thank you! Your submission has been received!');
if (rate_limited('contact')) respond(false, 'Too many submissions from your network. Please try again in a few minutes, or call +91 73059 80855.', [], 429);

$d = [
    'first_name' => one_line(field('first_name', 60)),
    'last_name'  => one_line(field('last_name', 60)),
    'email'      => one_line(field('email', 120)),
    'phone'      => one_line(field('phone', 25)),
    'subject'    => one_line(field('subject', 150)),
    'message'    => field('message', 4000),
];

$err = [];
if ($d['first_name'] === '') $err['first_name'] = 'Please enter your first name.';
if ($d['last_name']  === '') $err['last_name']  = 'Please enter your last name.';
if (!filter_var($d['email'], FILTER_VALIDATE_EMAIL)) $err['email'] = 'Enter a valid email address.';
if (!preg_match('/^[+\d][\d\s\-()]{7,17}$/', $d['phone'])) $err['phone'] = 'Enter a valid phone number.';
if ($d['subject'] === '') $err['subject'] = 'Please add a subject.';
if (mb_strlen($d['message']) < 10) $err['message'] = 'Please tell us a little more (at least 10 characters).';
if (preg_match_all('#https?://#i', $d['message']) > 3) $err['message'] = 'Please remove some of the links from your message.';
if ($err) respond(false, 'Please fix the highlighted fields.', $err, 422);

$name = $d['first_name'] . ' ' . $d['last_name'];
$ref  = 'GP-' . date('ymd') . '-' . strtoupper(bin2hex(random_bytes(2)));

$saved = save_csv('enquiries', [
    'reference' => $ref, 'received' => date('Y-m-d H:i:s'),
    'first_name' => $d['first_name'], 'last_name' => $d['last_name'],
    'email' => $d['email'], 'phone' => $d['phone'], 'subject' => $d['subject'],
    'message' => $d['message'], 'page' => one_line(field('_page', 120)), 'ip' => client_ip(),
]);

/* ---- email to sales team ---- */
$h = fn($s) => nl2br(htmlspecialchars($s, ENT_QUOTES, 'UTF-8'));
$rows = '';
foreach (['Name' => $name, 'Email' => $d['email'], 'Phone' => $d['phone'], 'Subject' => $d['subject'], 'Reference' => $ref] as $k => $v) {
    $rows .= '<tr><td style="padding:8px 0;color:#777;font-size:12px;text-transform:uppercase;width:120px">' . $k . '</td><td style="padding:8px 0;font-size:15px">' . $h($v) . '</td></tr>';
}
$inner = '<h2 style="margin:0 0 16px;font-weight:400">New website enquiry</h2><table width="100%">' . $rows . '</table>'
       . '<div style="margin-top:18px;padding:16px;background:#f3f4ef;border-left:3px solid #7A9A01;font-size:15px;line-height:1.6">' . $h($d['message']) . '</div>'
       . '<p style="margin-top:20px"><a href="mailto:' . $h($d['email']) . '" style="background:#8FBE00;color:#0a0d04;padding:10px 16px;text-decoration:none;font-weight:bold">Reply to ' . $h($d['first_name']) . '</a> &nbsp; '
       . '<a href="https://wa.me/' . preg_replace('/\D/', '', $d['phone']) . '" style="color:#7A9A01">WhatsApp</a></p>';
$text = "New website enquiry ($ref)\n\nName: $name\nEmail: {$d['email']}\nPhone: {$d['phone']}\nSubject: {$d['subject']}\n\n{$d['message']}\n";
$sent = send_mail($CFG['to_email'], $CFG['to_name'], "Website enquiry: {$d['subject']} — $name", email_shell('New enquiry', $inner), $text, $d['email'], $name);

/* ---- auto-reply to customer ---- */
if ($sent && $CFG['auto_reply']) {
    $ar = '<h2 style="margin:0 0 14px;font-weight:400">Thanks, ' . $h($d['first_name']) . '.</h2>'
        . '<p style="font-size:15px;line-height:1.6">We\'ve received your message about <b>' . $h($d['subject']) . '</b>. A member of our team will get back to you within one business day.</p>'
        . '<p style="font-size:15px;line-height:1.6">Your reference number is <b>' . $ref . '</b>. For anything urgent, call <a href="tel:+917305980855" style="color:#7A9A01">+91 73059 80855</a>.</p>';
    send_mail($d['email'], $name, "We've received your enquiry ($ref) — Green Powers", email_shell('Enquiry received', $ar),
        "Thanks {$d['first_name']},\n\nWe've received your message about \"{$d['subject']}\" and will reply within one business day.\nReference: $ref\nUrgent? Call +91 73059 80855.\n\n— Green Powers");
}

if (!$sent && !$saved) respond(false, 'Oops! Something went wrong while submitting the form. Please call +91 73059 80855 or email sales@greenpowers.in.', [], 500);
if (!$sent) error_log("Green Powers: enquiry $ref saved to CSV but email delivery failed");

respond(true, "Thank you! Your submission has been received! Reference: $ref");
