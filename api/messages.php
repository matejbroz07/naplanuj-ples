<?php
/* ============================================
   NAPLANUJ PLES — zprávy mezi třídou a dodavatelem
   GET                     seznam konverzací přihlášeného
   GET  ?id=…[&after=…]    zprávy konverzace (označí přečtené)
   POST ?action=start      {slug}  → konverzace se zadaným dodavatelem (student)
   POST ?action=send       {conversation_id, body}
   ============================================ */
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

$u = require_user();
$uid = (int) $u['id'];
$isStudent = $u['role'] === 'student';
$mySupplier = $isStudent ? null : supplier_of($uid);
$action = $_GET['action'] ?? '';

/** Konverzace, ke které má přihlášený přístup. */
function conversation_for(int $id, int $uid, bool $isStudent, ?array $mySupplier): array
{
    $st = db()->prepare('SELECT * FROM conversations WHERE id = ?');
    $st->execute([$id]);
    $c = $st->fetch();
    $ok = $c && ($isStudent ? (int) $c['student_id'] === $uid : ($mySupplier && (int) $c['supplier_id'] === (int) $mySupplier['id']));
    if (!$ok) fail('Konverzace nebyla nalezena.', 404);
    return $c;
}

function message_out(array $m, int $uid): array
{
    return [
        'id' => (int) $m['id'],
        'me' => (int) $m['sender_id'] === $uid,
        'body' => $m['body'],
        'at' => date(DATE_ATOM, strtotime($m['created_at'])),
        'read' => $m['read_at'] !== null,
    ];
}

if ($action === 'start') {
    if (!$isStudent) fail('Konverzaci zakládá třída.', 403);
    $in = input();
    $st = db()->prepare('SELECT id FROM suppliers WHERE slug = ?');
    $st->execute([str($in, 'slug', 80)]);
    $sid = $st->fetchColumn();
    if (!$sid) fail('Dodavatel nebyl nalezen.', 404);
    db()->prepare('INSERT IGNORE INTO conversations (student_id, supplier_id) VALUES (?,?)')->execute([$uid, $sid]);
    $c = db()->prepare('SELECT id FROM conversations WHERE student_id = ? AND supplier_id = ?');
    $c->execute([$uid, $sid]);
    json_out(['id' => (int) $c->fetchColumn()]);
}

if ($action === 'send') {
    $in = input();
    $c = conversation_for((int) ($in['conversation_id'] ?? 0), $uid, $isStudent, $mySupplier);
    $body = trim((string) ($in['body'] ?? ''));
    if ($body === '') fail('Zpráva je prázdná.');
    if (mb_strlen($body) > 4000) fail('Zpráva je příliš dlouhá (max. 4000 znaků).');
    db()->prepare('INSERT INTO messages (conversation_id, sender_id, body) VALUES (?,?,?)')->execute([$c['id'], $uid, $body]);
    $id = (int) db()->lastInsertId();
    $m = db()->prepare('SELECT * FROM messages WHERE id = ?');
    $m->execute([$id]);
    json_out(['message' => message_out($m->fetch(), $uid)], 201);
}

if (isset($_GET['id'])) {
    $c = conversation_for((int) $_GET['id'], $uid, $isStudent, $mySupplier);
    db()->prepare('UPDATE messages SET read_at = NOW() WHERE conversation_id = ? AND sender_id <> ? AND read_at IS NULL')
        ->execute([$c['id'], $uid]);
    $after = (int) ($_GET['after'] ?? 0);
    $st = db()->prepare('SELECT * FROM messages WHERE conversation_id = ? AND id > ? ORDER BY id');
    $st->execute([$c['id'], $after]);
    $msgs = array_map(fn($m) => message_out($m, $uid), $st->fetchAll());
    // stav přečtení mých zpráv (pro „Zobrazeno“)
    $seen = db()->prepare('SELECT MAX(id) FROM messages WHERE conversation_id = ? AND sender_id = ? AND read_at IS NOT NULL');
    $seen->execute([$c['id'], $uid]);
    json_out(['messages' => $msgs, 'seen_up_to' => (int) $seen->fetchColumn()]);
}

// Seznam konverzací
if ($isStudent) {
    $sql = <<<SQL
      SELECT c.id, s.slug, s.name, s.type, s.city, s.photo,
             lm.body AS last_body, lm.created_at AS last_at, lm.sender_id AS last_sender,
             (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.sender_id <> ? AND m.read_at IS NULL) AS unread
      FROM conversations c
      JOIN suppliers s ON s.id = c.supplier_id
      LEFT JOIN messages lm ON lm.id = (SELECT MAX(id) FROM messages WHERE conversation_id = c.id)
      WHERE c.student_id = ?
      ORDER BY COALESCE(lm.created_at, c.created_at) DESC
    SQL;
    $st = db()->prepare($sql);
    $st->execute([$uid, $uid]);
} else {
    if (!$mySupplier) json_out(['conversations' => []]);
    $sql = <<<SQL
      SELECT c.id, NULL AS slug,
             CONCAT_WS(' · ', NULLIF(cl.class_name, ''), NULLIF(cl.school, '')) AS name,
             'Maturitní třída' AS type, u.name AS city, 'hero' AS photo,
             lm.body AS last_body, lm.created_at AS last_at, lm.sender_id AS last_sender,
             (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.sender_id <> ? AND m.read_at IS NULL) AS unread
      FROM conversations c
      JOIN users u ON u.id = c.student_id
      LEFT JOIN classes cl ON cl.user_id = c.student_id
      LEFT JOIN messages lm ON lm.id = (SELECT MAX(id) FROM messages WHERE conversation_id = c.id)
      WHERE c.supplier_id = ?
      ORDER BY COALESCE(lm.created_at, c.created_at) DESC
    SQL;
    $st = db()->prepare($sql);
    $st->execute([$uid, $mySupplier['id']]);
}

json_out(['role' => $u['role'], 'conversations' => array_map(fn($r) => [
    'id' => (int) $r['id'],
    'slug' => $r['slug'],
    'name' => $r['name'] ?: 'Maturitní třída',
    'meta' => trim($r['type'] . ($r['city'] ? ' · ' . $r['city'] : '')),
    'photo' => $r['photo'],
    'last' => $r['last_body'],
    'last_me' => $r['last_sender'] !== null && (int) $r['last_sender'] === $uid,
    'last_at' => $r['last_at'] ? date(DATE_ATOM, strtotime($r['last_at'])) : null,
    'unread' => (int) $r['unread'],
], $st->fetchAll())]);
