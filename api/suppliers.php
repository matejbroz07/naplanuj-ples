<?php
/* ============================================
   NAPLANUJ PLES — dodavatelé
   GET  (bez parametrů)   seznam
   GET  ?slug=…           detail (+ is_owner, is_favorite)
   POST ?action=update    úprava vlastního profilu (dodavatel)
   ============================================ */
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

$action = $_GET['action'] ?? '';

if ($action === 'update') {
    $u = require_user('supplier');
    $s = supplier_of((int) $u['id']);
    if (!$s) fail('Profil dodavatele nebyl nalezen.', 404);
    $in = input();

    $name = str($in, 'name', 120);
    if ($name === '') fail('Název nesmí být prázdný.');
    $packages = [];
    foreach (array_slice((array) ($in['packages'] ?? []), 0, 8) as $p) {
        $pn = mb_substr(trim((string) ($p['name'] ?? '')), 0, 80);
        if ($pn === '') continue;
        $packages[] = [
            'name' => $pn,
            'detail' => mb_substr(trim((string) ($p['detail'] ?? '')), 0, 240),
            'price' => mb_substr(trim((string) ($p['price'] ?? '')), 0, 60) ?: 'na dotaz',
        ];
    }
    db()->prepare('UPDATE suppliers SET name = ?, city = ?, price = ?, unit = ?, about = ?, packages = ? WHERE id = ?')
        ->execute([
            $name, str($in, 'city', 80), str($in, 'price', 60), str($in, 'unit', 40),
            str($in, 'about', 2000), json_encode($packages, JSON_UNESCAPED_UNICODE), $s['id'],
        ]);
    json_out(['ok' => true]);
}

if (isset($_GET['slug'])) {
    $st = db()->prepare('SELECT * FROM suppliers WHERE slug = ?');
    $st->execute([(string) $_GET['slug']]);
    $s = $st->fetch();
    if (!$s) fail('Dodavatel nebyl nalezen.', 404);

    $out = supplier_public($s);
    $u = current_user();
    $out['is_owner'] = $u && (int) $s['user_id'] === (int) $u['id'];
    $out['is_favorite'] = false;
    if ($u && $u['role'] === 'student') {
        $f = db()->prepare('SELECT 1 FROM favorites WHERE user_id = ? AND supplier_id = ?');
        $f->execute([$u['id'], $s['id']]);
        $out['is_favorite'] = (bool) $f->fetch();
    }
    json_out(['supplier' => $out]);
}

$rows = db()->query('SELECT * FROM suppliers ORDER BY verified DESC, reviews DESC, name')->fetchAll();
json_out(['suppliers' => array_map('supplier_public', $rows)]);
