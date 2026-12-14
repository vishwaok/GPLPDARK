<?php
/* ==========================================================
   Green Powers — form backend settings
   Edit this file only. Keep it private (blocked by .htaccess).
   ========================================================== */
return [
    // Where enquiries are delivered
    'to_email'      => 'sales@greenpowers.in',
    'to_name'       => 'Green Powers Sales',

    // "From" address — must be a mailbox on YOUR domain or mail will be marked as spam
    'from_email'    => 'no-reply@greenpowers.in',
    'from_name'     => 'Green Powers Website',

    // Send the customer an automatic "we received your message" email
    'auto_reply'    => true,

    // ---- Delivery method ----
    // 'mail' = PHP mail() (works on most cPanel / Hostinger hosting)
    // 'smtp' = authenticated SMTP (recommended: Gmail/Workspace, Zoho, Hostinger mail)
    'transport'     => 'mail',
    'smtp' => [
        'host'   => 'smtp.hostinger.com',
        'port'   => 465,            // 465 = SSL, 587 = STARTTLS
        'secure' => 'ssl',          // 'ssl' or 'tls'
        'user'   => 'no-reply@greenpowers.in',
        'pass'   => 'CHANGE_ME',
    ],

    // Every submission is also saved here as CSV (backup if email fails)
    'data_dir'      => __DIR__ . '/../data',

    // Anti-spam
    'rate_limit'    => 5,     // max submissions per IP …
    'rate_window'   => 600,   // … per this many seconds (10 min)
    'min_seconds'   => 3,     // forms filled faster than this are treated as bots

    // Allowed sites that may post to the API (leave empty to allow same-site only)
    'allowed_origins' => ['https://www.greenpowers.in', 'https://greenpowers.in', 'https://www.greenpowers.tech', 'https://greenpowers.tech'],

    // Page to send no-JavaScript visitors back to
    'redirect_ok'   => '../contact.html?sent=1',
];
