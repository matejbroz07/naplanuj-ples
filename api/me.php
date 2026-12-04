<?php
/* ============================================
   NAPLANUJ PLES — data přihlášené třídy (student)
   GET                      profil plesu, uložení dodavatelé, checklist
   GET  ?action=checklist   jen checklist (funguje i pro nepřihlášené: null)
   POST ?action=profile     uložit údaje o plese
   POST ?action=favorite    {slug, on}
   POST ?action=checklist   {items: [...]}
   ============================================ */
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

$action = $_GET['action'] ?? '';

if ($action === 'checklist' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $u = current_user();
    if (!$u || $u['role'] !== 'student') json_out(['items' => null]);
    $st = db()->prepare('SELECT item FROM checklist WHERE user_id = ?');
    $st->execute([$u['id']]);
    json_out(['items' => $st->fetchAll(PDO::FETCH_COLUMN)]);
}

$u = require_user('student');
$uid = (int) $u['id'];

switch ($action) {
    case '':
        $c = db()->prepare('SELECT school, class_name, ball_date, venue, guests, budget FROM classes WHERE user_id = ?');
        $c->execute([$uid]);
        $class = $c->fetch() ?: ['school' => '', 'class_name' => '', 'ball_date' => null, 'venue' => '', 'guests' => null, 'budget' => null];

        $f = db()->prepare('SELECT s.* FROM favorites f JOIN suppliers s ON s.id = f.supplier_id WHERE f.user_id = ? ORDER BY f.created_at');
        $f->execute([$uid]);

        $ch = db()->prepare('SELECT item FROM checklist WHERE user_id = ?');
        $ch->execute([$uid]);

        json_out([
            'class' => $class,
            'favorites' => array_map('supplier_public', $f->fetchAll()),
            'checklist' => $ch->fetchAll(PDO::FETCH_COLUMN),
        ]);

    case 'profile':
        $in = input();
        $date = str($in, 'ball_date', 10);
        if ($date !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) fail('Neplatné datum.');
        $num = fn($k) => ($in[$k] ?? '') === '' ? null : max(0, min(100000000, (int) $in[$k]));
        db()->prepare(<<<SQL
            INSERT INTO classes (user_id, school, class_name, ball_date, venue, guests, budget) VALUES (?,?,?,?,?,?,?)
            ON DUPLICATE KEY UPDATE school = VALUES(school), class_name = VALUES(class_name), ball_date = VALUES(ball_date),
                                    venue = VALUES(venue), guests = VALUES(guests), budget = VALUES(budget)
        SQL)->execute([$uid, str($in, 'school', 160), str($in, 'class_name', 40), $date ?: null, str($in, 'venue', 160), $num('guests'), $num('budget')]);
        json_out(['ok' => true]);

    case 'favorite':
        $in = input();
        $st = db()->prepare('SELECT id FROM suppliers WHERE slug = ?');
        $st->execute([str($in, 'slug', 80)]);
        $sid = $st->fetchColumn();
        if (!$sid) fail('Dodavatel nebyl nalezen.', 404);
        if (!empty($in['on'])) {
            db()->prepare('INSERT IGNORE INTO favorites (user_id, supplier_id) VALUES (?,?)')->execute([$uid, $sid]);
        } else {
            db()->prepare('DELETE FROM favorites WHERE user_id = ? AND supplier_id = ?')->execute([$uid, $sid]);
        }
        json_out(['ok' => true, 'on' => !empty($in['on'])]);

    case 'checklist':
        $in = input();
        $items = array_values(array_intersect(CHECKLIST_ITEMS, (array) ($in['items'] ?? [])));
        $pdo = db();
        $pdo->beginTransaction();
        $pdo->prepare('DELETE FROM checklist WHERE user_id = ?')->execute([$uid]);
        $ins = $pdo->prepare('INSERT INTO checklist (user_id, item) VALUES (?,?)');
        foreach ($items as $it) $ins->execute([$uid, $it]);
        $pdo->commit();
        json_out(['items' => $items]);

    default:
        fail('Neznámá akce.', 404);
}
