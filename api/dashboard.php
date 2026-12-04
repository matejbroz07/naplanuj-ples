<?php
/* ============================================
   NAPLANUJ PLES — přehled dodavatele
   GET  statistiky + poslední poptávky
   ============================================ */
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

$u = require_user('supplier');
$s = supplier_of((int) $u['id']);
if (!$s) fail('Profil dodavatele nebyl nalezen.', 404);
$sid = (int) $s['id'];
$uid = (int) $u['id'];

$q = fn(string $sql, array $p) => (function () use ($sql, $p) { $st = db()->prepare($sql); $st->execute($p); return $st; })();

$inquiries = (int) $q('SELECT COUNT(*) FROM conversations WHERE supplier_id = ?', [$sid])->fetchColumn();
$unread = (int) $q('SELECT COUNT(*) FROM messages m JOIN conversations c ON c.id = m.conversation_id
                    WHERE c.supplier_id = ? AND m.sender_id <> ? AND m.read_at IS NULL', [$sid, $uid])->fetchColumn();
$saved = (int) $q('SELECT COUNT(*) FROM favorites WHERE supplier_id = ?', [$sid])->fetchColumn();
$week = (int) $q('SELECT COUNT(*) FROM conversations WHERE supplier_id = ? AND created_at >= NOW() - INTERVAL 7 DAY', [$sid])->fetchColumn();

$latest = $q(<<<SQL
  SELECT c.id, cl.school, cl.class_name, cl.ball_date, cl.venue, cl.guests, u.name AS contact,
         lm.body AS last_body, lm.created_at AS last_at,
         (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.sender_id <> ? AND m.read_at IS NULL) AS unread
  FROM conversations c
  JOIN users u ON u.id = c.student_id
  LEFT JOIN classes cl ON cl.user_id = c.student_id
  LEFT JOIN messages lm ON lm.id = (SELECT MAX(id) FROM messages WHERE conversation_id = c.id)
  WHERE c.supplier_id = ?
  ORDER BY COALESCE(lm.created_at, c.created_at) DESC
  LIMIT 6
SQL, [$uid, $sid])->fetchAll();

// Úplnost profilu — co ještě doplnit
$missing = [];
if (!$s['city']) $missing[] = 'město';
if (!$s['price']) $missing[] = 'cenu';
if (!$s['about']) $missing[] = 'popis';
if (json_decode($s['packages'] ?: '[]', true) === []) $missing[] = 'nabídku';

json_out([
    'supplier' => supplier_public($s),
    'stats' => ['inquiries' => $inquiries, 'unread' => $unread, 'saved' => $saved, 'week' => $week],
    'missing' => $missing,
    'inquiries' => array_map(fn($r) => [
        'id' => (int) $r['id'],
        'name' => trim(($r['class_name'] ? $r['class_name'] . ', ' : '') . ($r['school'] ?: '')) ?: 'Maturitní třída',
        'contact' => $r['contact'],
        'ball_date' => $r['ball_date'],
        'venue' => $r['venue'],
        'guests' => $r['guests'] !== null ? (int) $r['guests'] : null,
        'last' => $r['last_body'],
        'last_at' => $r['last_at'] ? date(DATE_ATOM, strtotime($r['last_at'])) : null,
        'unread' => (int) $r['unread'],
    ], $latest),
]);
