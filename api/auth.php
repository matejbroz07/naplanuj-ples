<?php
/* ============================================
   NAPLANUJ PLES — účty
   GET  ?action=me
   POST ?action=register | login | logout | update | password
   ============================================ */
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

$action = $_GET['action'] ?? 'me';

function me_payload(): array
{
    $u = current_user();
    if (!$u) return ['user' => null];
    $out = ['id' => (int) $u['id'], 'role' => $u['role'], 'name' => $u['name'], 'email' => $u['email']];
    if ($u['role'] === 'supplier') {
        $s = supplier_of((int) $u['id']);
        $out['supplier'] = $s ? ['slug' => $s['slug'], 'name' => $s['name']] : null;
    }
    return ['user' => $out];
}

function log_in(int $userId, bool $remember): void
{
    session_regenerate_id(true);
    $_SESSION['uid'] = $userId;
    if ($remember) {
        $p = session_get_cookie_params();
        setcookie(session_name(), session_id(), [
            'expires' => time() + REMEMBER_SECONDS,
            'path' => $p['path'], 'httponly' => true, 'samesite' => 'Lax', 'secure' => $p['secure'],
        ]);
    }
}

switch ($action) {
    case 'me':
        json_out(me_payload());

    case 'register':
        $in = input();
        $role = $in['role'] ?? '';
        $name = str($in, 'name', 120);
        $email = mb_strtolower(str($in, 'email', 190));
        $password = (string) ($in['password'] ?? '');

        if (!in_array($role, ['student', 'supplier'], true)) fail('Vyberte, jestli jste student, nebo dodavatel.');
        if ($name === '') fail('Vyplňte celé jméno.');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Zadejte platný e-mail.');
        if (mb_strlen($password) < 8) fail('Heslo musí mít alespoň 8 znaků.');
        if (mb_strlen($password) > 200) fail('Heslo je příliš dlouhé.');

        if ($role === 'student') {
            $school = str($in, 'school', 160);
            $className = str($in, 'class_name', 40);
            if ($school === '' || $className === '') fail('Vyplňte název školy a třídu.');
        } else {
            $company = str($in, 'company', 120);
            $category = $in['category'] ?? '';
            if ($company === '') fail('Vyplňte název firmy nebo kapely.');
            if (!isset(CATEGORIES[$category])) fail('Vyberte kategorii.');
        }

        $exists = db()->prepare('SELECT 1 FROM users WHERE email = ?');
        $exists->execute([$email]);
        if ($exists->fetch()) fail('Tento e-mail už je registrovaný. Zkuste se přihlásit.', 409);

        $pdo = db();
        $pdo->beginTransaction();
        $pdo->prepare('INSERT INTO users (role, name, email, password_hash) VALUES (?,?,?,?)')
            ->execute([$role, $name, $email, password_hash($password, PASSWORD_DEFAULT)]);
        $uid = (int) $pdo->lastInsertId();

        if ($role === 'student') {
            $pdo->prepare('INSERT INTO classes (user_id, school, class_name) VALUES (?,?,?)')
                ->execute([$uid, $school, $className]);
        } else {
            [$typeLabel, $photo] = CATEGORIES[$category];
            $base = slugify($company);
            $slug = $base;
            $check = $pdo->prepare('SELECT 1 FROM suppliers WHERE slug = ?');
            for ($i = 2; ; $i++) {
                $check->execute([$slug]);
                if (!$check->fetch()) break;
                $slug = "$base-$i";
            }
            $pdo->prepare('INSERT INTO suppliers (user_id, slug, name, type, category, photo, packages, testimonials) VALUES (?,?,?,?,?,?,?,?)')
                ->execute([$uid, $slug, $company, $typeLabel, $category, $photo, '[]', '[]']);
        }
        $pdo->commit();

        log_in($uid, true);
        json_out(me_payload(), 201);

    case 'login':
        $in = input();
        $email = mb_strtolower(str($in, 'email', 190));
        $password = (string) ($in['password'] ?? '');
        $st = db()->prepare('SELECT id, password_hash FROM users WHERE email = ?');
        $st->execute([$email]);
        $row = $st->fetch();
        if (!$row || !$row['password_hash'] || !password_verify($password, $row['password_hash'])) {
            usleep(300000); // zpomalí hádání hesel
            fail('Nesprávný e-mail nebo heslo.', 401);
        }
        if (password_needs_rehash($row['password_hash'], PASSWORD_DEFAULT)) {
            db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')
                ->execute([password_hash($password, PASSWORD_DEFAULT), $row['id']]);
        }
        log_in((int) $row['id'], !empty($in['remember']));
        json_out(me_payload());

    case 'logout':
        input();
        $_SESSION = [];
        $p = session_get_cookie_params();
        setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => $p['path'], 'httponly' => true, 'samesite' => 'Lax']);
        session_destroy();
        json_out(['user' => null]);

    case 'update':
        $u = require_user();
        $in = input();
        $name = str($in, 'name', 120);
        if ($name === '') fail('Jméno nesmí být prázdné.');
        db()->prepare('UPDATE users SET name = ? WHERE id = ?')->execute([$name, $u['id']]);
        json_out(['ok' => true]);

    case 'password':
        $u = require_user();
        $in = input();
        $st = db()->prepare('SELECT password_hash FROM users WHERE id = ?');
        $st->execute([$u['id']]);
        if (!password_verify((string) ($in['current'] ?? ''), (string) $st->fetchColumn())) fail('Současné heslo nesouhlasí.');
        $new = (string) ($in['new'] ?? '');
        if (mb_strlen($new) < 8) fail('Nové heslo musí mít alespoň 8 znaků.');
        db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([password_hash($new, PASSWORD_DEFAULT), $u['id']]);
        session_regenerate_id(true);
        json_out(['ok' => true]);

    default:
        fail('Neznámá akce.', 404);
}
