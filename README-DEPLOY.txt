GREEN POWERS WEBSITE v4  —  deployment notes
============================================

Hosting needs: any host with PHP 8.0+ (Hostinger, cPanel etc.). Upload everything as-is.

FORMS (contact + newsletter)
  - Edit api/config.php:
      to_email      where enquiries arrive (default sales@greenpowers.in)
      from_email    MUST be a mailbox on your own domain (e.g. no-reply@greenpowers.in)
      transport     'mail' works on most hosts; switch to 'smtp' + fill smtp user/pass
                    if emails land in spam or don't arrive.
  - Every submission is ALSO saved as a CSV in /data (enquiries-YYYY-MM.csv,
    subscribers-YYYY-MM.csv) — opens in Excel. /data is blocked from public access.
  - Customer gets an automatic confirmation email with a reference number (GP-YYMMDD-XXXX).
  - Spam protection: hidden honeypot field, 3-second time trap, 5 submissions / 10 min per IP.
  - Works without JavaScript too (redirects to contact.html?sent=1).
  - On nginx hosts (no .htaccess), block /data and /api/config.php + /api/lib.php in the server config.

ANIMATIONS
  GSAP 3.13 (ScrollTrigger, SplitText, ScrambleText, DrawSVG, CustomEase) and Lenis are bundled
  in assets/vendor — no CDN dependency. Respects "reduce motion" settings.
