<?php
/* ============================================
   NAPLANUJ PLES — API základ
   PDO (MySQL), session, JSON odpovědi, ochrana CSRF.
   ============================================ */
declare(strict_types=1);

const CATEGORIES = [
    'kapela'   => ['Kapela', 'band'],
    'dj'       => ['DJ', 'dj'],
    'fotograf' => ['Fotograf & kameraman', 'photographer'],
    'catering' => ['Catering', 'catering'],
    'dekorace' => ['Dekorace & výzdoba', 'decoration'],
    'prostor'  => ['Pronájem prostor', 'venue'],
    'jine'     => ['Jiné služby', 'hero'],
];
const CHECKLIST_ITEMS = ['sal', 'hudba', 'foto', 'vyzdoba', 'catering', 'vstupenky', 'serpy', 'pulnocni'];

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

$configFile = __DIR__ . '/config.local.php';
if (!is_file($configFile)) {
    http_response_code(500);
    echo json_encode(['error' => 'Databáze není nainstalovaná. Spusťte: php api/install.php']);
    exit;
}
$CONFIG = require $configFile;

function db(): PDO
{
    static $pdo = null;
    global $CONFIG;
    if ($pdo === null) {
        $pdo = new PDO(
            "mysql:host={$CONFIG['host']};dbname={$CONFIG['name']};charset=utf8mb4",
            $CONFIG['user'],
            $CONFIG['pass'],
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]
        );
    }
    return $pdo;
}

// ---------- Session ----------
const REMEMBER_SECONDS = 60 * 60 * 24 * 30;
ini_set('session.gc_maxlifetime', (string) REMEMBER_SECONDS);
ini_set('session.use_strict_mode', '1');
session_name('naplanujples');
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'httponly' => true,
    'samesite' => 'Lax',
    'secure' => !empty($_SERVER['HTTPS']),
]);
session_start();

// ---------- Odpovědi ----------
function json_out(array $data, int $code = 200): never
{
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function fail(string $message, int $code = 400): never
{
    json_out(['error' => $message], $code);
}

set_exception_handler(function (Throwable $e) {
    error_log('[naplanujples] ' . $e->getMessage());
    fail('Na serveru se něco pokazilo. Zkuste to prosím znovu.', 500);
});

/** Tělo POST požadavku (JSON). Zároveň kontroluje CSRF hlavičku. */
function input(): array
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        fail('Metoda není povolena.', 405);
    }
    // Vlastní hlavičku nelze poslat z cizí stránky bez CORS (které nepovolujeme).
    if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'naplanujples') {
        fail('Neplatný požadavek.', 403);
    }
    $data = json_decode(file_get_contents('php://input') ?: '{}', true);
    return is_array($data) ? $data : [];
}

function str(array $in, string $key, int $max = 255): string
{
    $v = trim((string) ($in[$key] ?? ''));
    return mb_substr($v, 0, $max);
}

// ---------- Uživatel ----------
function current_user(): ?array
{
    static $user = false;
    if ($user !== false) return $user;
    $user = null;
    if (!empty($_SESSION['uid'])) {
        $st = db()->prepare('SELECT id, role, name, email FROM users WHERE id = ?');
        $st->execute([$_SESSION['uid']]);
        $user = $st->fetch() ?: null;
    }
    return $user;
}

function require_user(?string $role = null): array
{
    $u = current_user();
    if (!$u) fail('Pro tuto akci se přihlaste.', 401);
    if ($role && $u['role'] !== $role) fail('Tato akce není pro váš typ účtu.', 403);
    return $u;
}

function supplier_of(int $userId): ?array
{
    $st = db()->prepare('SELECT * FROM suppliers WHERE user_id = ?');
    $st->execute([$userId]);
    return $st->fetch() ?: null;
}

/** Veřejná podoba dodavatele pro frontend. */
function supplier_public(array $s): array
{
    return [
        'slug' => $s['slug'],
        'name' => $s['name'],
        'type' => $s['type'],
        'category' => $s['category'],
        'city' => $s['city'],
        'photo' => $s['photo'],
        'verified' => (bool) $s['verified'],
        'price' => $s['price'],
        'unit' => $s['unit'],
        'rating' => $s['rating'] !== null ? (string) $s['rating'] : null,
        'reviews' => (int) $s['reviews'],
        'about' => $s['about'],
        'packages' => json_decode($s['packages'] ?: '[]', true),
        'testimonials' => json_decode($s['testimonials'] ?: '[]', true),
    ];
}

function slugify(string $text): string
{
    $map = ['á'=>'a','č'=>'c','ď'=>'d','é'=>'e','ě'=>'e','í'=>'i','ň'=>'n','ó'=>'o','ř'=>'r','š'=>'s','ť'=>'t','ú'=>'u','ů'=>'u','ý'=>'y','ž'=>'z',
            'ä'=>'a','ö'=>'o','ü'=>'u','ľ'=>'l','ĺ'=>'l','ŕ'=>'r','ô'=>'o'];
    $t = strtr(mb_strtolower($text), $map);
    $t = preg_replace('/[^a-z0-9]+/', '-', $t);
    return trim($t, '-') ?: 'dodavatel';
}
